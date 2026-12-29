const DEFAULT_SETTINGS = {
  showFloatingTrigger: true,
  autoPlay: true,
  region: 'auto',
  volume: 0.8,
  language: 'zh',
  enabledPlatforms: ['bandcamp', 'spotify', 'soundcloud', 'netease']
};

const OFFSCREEN_URL = 'offscreen.html';
let creatingOffscreen = null;
let activeAudioTabId = null;
let lastActiveHttpTabId = null;
const lastActiveHttpTabByWindow = new Map();
const platformLinkCache = new Map();
const analysisCache = new Map();

function isScannableHttpUrl(url) {
  return /^https?:\/\//i.test(String(url || ''));
}

function isOwnExtensionUrl(url) {
  const prefix = chrome.runtime.getURL('');
  return Boolean(url && String(url).startsWith(prefix));
}

chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
  chrome.tabs.get(tabId)
    .then((tab) => {
      if (tab?.id && isScannableHttpUrl(tab.url) && !isOwnExtensionUrl(tab.url)) {
        lastActiveHttpTabId = tab.id;
        lastActiveHttpTabByWindow.set(windowId, tab.id);
      }
    })
    .catch(() => {});
});

function setupContextMenu() {
  chrome.contextMenus.removeAll(() => {
    void chrome.runtime.lastError;
    chrome.contextMenus.create({
      id: 'qmp-preview-selection',
      title: '♪ 试听选中歌曲 "%s"',
      contexts: ['selection']
    }, () => {
      void chrome.runtime.lastError;
    });
  });
}

// Initialize context menu and default settings
chrome.runtime.onInstalled.addListener(async () => {
  try {
    const existing = await chrome.storage.sync.get(DEFAULT_SETTINGS);
    await chrome.storage.sync.set({ ...DEFAULT_SETTINGS, ...existing });
  } catch {
    // Ignore storage init error
  }
  setupContextMenu();
});

chrome.runtime.onStartup.addListener(() => {
  setupContextMenu();
});

async function sendToTabOrInject(tabId, message, fallbackQuery = '') {
  try {
    await chrome.tabs.sendMessage(tabId, message, { frameId: 0 });
    return true;
  } catch {
    // Content script may not be loaded yet on an already-open tab; inject dynamically
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['i18n.js', 'waveform-ui.js', 'dj-platforms.js', 'dj-harmony.js', 'tracklist-scanner.js', 'content.js']
      });
      await chrome.tabs.sendMessage(tabId, message, { frameId: 0 });
      return true;
    } catch {
      // Restricted page (e.g., Chrome Web Store, PDF viewer, chrome://): open standalone mini popup
      if (fallbackQuery) {
        const url = chrome.runtime.getURL(`popup.html?q=${encodeURIComponent(fallbackQuery)}`);
        chrome.windows.create({
          url,
          type: 'popup',
          width: 360,
          height: 440
        }).catch(() => {});
      }
      return false;
    }
  }
}

// Handle right-click context menu
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'qmp-preview-selection' && tab?.id && info.selectionText) {
    const query = info.selectionText.trim();
    if (!query) return;
    sendToTabOrInject(tab.id, {
      type: 'OPEN_PREVIEW_FROM_BG',
      query
    }, query);
  }
});

// Handle keyboard shortcut (Alt+Q / Option+Q)
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'preview-selection') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    sendToTabOrInject(tab.id, {
      type: 'TRIGGER_SHORTCUT_PREVIEW'
    });
  }
});

// Ensure offscreen document exists for CSP-proof audio playback
async function ensureOffscreenDocument() {
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
  });
  if (existingContexts.length > 0) return;

  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }

  creatingOffscreen = chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: ['AUDIO_PLAYBACK'],
    justification: 'Play 30-second music previews reliably across all webpages regardless of CSP.'
  });

  try {
    await creatingOffscreen;
  } catch (err) {
    if (!String(err?.message || '').includes('single offscreen')) {
      throw err;
    }
  } finally {
    creatingOffscreen = null;
  }
}

async function sendToOffscreenWithRetry(action, payload = {}, retries = 3) {
  let lastErr = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      await ensureOffscreenDocument();
      const res = await chrome.runtime.sendMessage({
        target: 'offscreen',
        type: action,
        payload
      });
      if (res) return res;
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
  }
  if (lastErr) throw lastErr;
  return { ok: true };
}

// Clean selected text for better music search accuracy
function stripTrackNumber(str) {
  return String(str || '')
    .replace(/^\s*(?:\[\s*\d+\s*\]|[A-Za-z]?\d{1,2}\s*[.):\-–—])\s+/, '')
    .trim();
}

function stripBracketedContent(str) {
  return String(str || '')
    .replace(/\([^)]*\)|（[^）]*）|\[[^\]]*\]|【[^】]*】|\{[^}]*\}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripNoiseTerms(str) {
  return String(str || '')
    .replace(/\b(feat\.?|ft\.?|featuring|official\s*(music\s*)?(video|audio|mv)|lyric\s*video|lyrics|free\s*download|premiere|exclusive|original\s*mix|extended\s*mix|club\s*mix|radio\s*edit|remastered|hq|hd|4k)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanQuery(raw) {
  return stripTrackNumber(raw)
    .replace(/[《》「」『』【】\[\]()（）"'“”‘’]/g, ' ')
    .replace(/\s*[-–—/|·•]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildQueryCandidates(rawQuery) {
  const base = stripTrackNumber(rawQuery);
  const candidates = [];
  const seen = new Set();

  const push = (q, fuzzy = false) => {
    const normalized = String(q || '').replace(/\s+/g, ' ').trim();
    const key = normalized.toLowerCase();
    if (normalized.length >= 2 && !seen.has(key)) {
      seen.add(key);
      candidates.push({ query: normalized, fuzzy });
    }
  };

  // 1. Full cleaned query (keeps remix/version words in case exact version exists)
  push(cleanQuery(base), false);

  // 2. Strip content inside (), （）, [], 【】, {} — e.g. "(Mono Voice)", "(Original Mix)"
  const noBracketsRaw = stripBracketedContent(base);
  const noBracketsClean = cleanQuery(noBracketsRaw);
  push(noBracketsClean, true);

  // 3. Also strip common noise words (feat., Official Video, Original Mix, etc.)
  const noNoise = cleanQuery(stripNoiseTerms(noBracketsRaw));
  push(noNoise, true);

  // 4. If formatted as "Artist - Track" (or "Track - Artist"), try each side individually
  const parts = noBracketsRaw
    .split(/\s+[-–—|]\s+/)
    .map((p) => cleanQuery(stripNoiseTerms(p)))
    .filter((p) => p.length >= 2);
  if (parts.length >= 2) {
    // Usually "Artist - Track": try track side first, then artist side
    push(parts[1], true);
    push(parts[0], true);
  }

  // 5. Last resort: trim trailing words for long noisy titles
  const words = (noNoise || noBracketsClean).split(' ').filter(Boolean);
  if (words.length >= 4) {
    push(words.slice(0, words.length - 1).join(' '), true);
  }
  if (words.length >= 5) {
    push(words.slice(0, 3).join(' '), true);
  }

  return candidates;
}

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 || /[\u4e00-\u9fff\u3040-\u30ff]/.test(w));
}

function scoreTrack(track, rawQuery) {
  const queryTokens = tokenize(cleanQuery(rawQuery));
  const noBracketTokens = tokenize(cleanQuery(stripBracketedContent(rawQuery)));
  const haystack = `${track.title} ${track.artist} ${track.album || ''}`.toLowerCase();
  const titleArtist = `${track.title} ${track.artist}`.toLowerCase();

  let score = 0;
  for (const tok of noBracketTokens) {
    if (titleArtist.includes(tok)) score += 3;
    else if (haystack.includes(tok)) score += 1.5;
  }
  for (const tok of queryTokens) {
    if (titleArtist.includes(tok)) score += 1;
  }
  // Bonus if artist matches any query token
  const artistLower = (track.artist || '').toLowerCase();
  if (noBracketTokens.some((tok) => artistLower.includes(tok))) {
    score += 2;
  }
  return score;
}

function detectItunesCountry(query, regionSetting) {
  if (regionSetting && regionSetting !== 'auto') {
    return regionSetting;
  }
  if (/[\u3040-\u30ff]/.test(query)) return 'JP';
  if (/[\u4e00-\u9fff]/.test(query)) return 'CN';
  return 'US';
}

async function fetchWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function searchItunes(query, country) {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'song',
    limit: '6',
    country
  });
  const data = await fetchWithTimeout(`https://itunes.apple.com/search?${params.toString()}`);
  const results = Array.isArray(data?.results) ? data.results : [];
  return results
    .filter((item) => item.previewUrl)
    .map((item) => ({
      id: `itunes-${item.trackId}`,
      title: item.trackName || 'Unknown Track',
      artist: item.artistName || 'Unknown Artist',
      album: item.collectionName || '',
      genre: item.primaryGenreName || '',
      artwork: (item.artworkUrl100 || item.artworkUrl60 || '').replace('100x100bb', '200x200bb'),
      previewUrl: item.previewUrl,
      source: `Apple Music (${country})`,
      externalUrl: item.trackViewUrl || ''
    }));
}

async function searchDeezer(query) {
  const params = new URLSearchParams({
    q: query,
    limit: '6'
  });
  const data = await fetchWithTimeout(`https://api.deezer.com/search?${params.toString()}`);
  const results = Array.isArray(data?.data) ? data.data : [];
  return results
    .filter((item) => item.preview)
    .map((item) => ({
      id: `deezer-${item.id}`,
      title: item.title || 'Unknown Track',
      artist: item.artist?.name || 'Unknown Artist',
      album: item.album?.title || '',
      artwork: item.album?.cover_medium || item.album?.cover_small || '',
      previewUrl: item.preview,
      source: 'Deezer',
      externalUrl: item.link || ''
    }));
}

function deduplicateTracks(tracks) {
  const seen = new Set();
  const out = [];
  for (const t of tracks) {
    const key = `${t.title.toLowerCase().trim()}::${t.artist.toLowerCase().trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(t);
    }
    if (out.length >= 6) break;
  }
  return out;
}

async function querySources(query, country) {
  const [itunesRes, deezerRes] = await Promise.allSettled([
    searchItunes(query, country),
    searchDeezer(query)
  ]);

  let itunesTracks = itunesRes.status === 'fulfilled' ? itunesRes.value : [];
  const deezerTracks = deezerRes.status === 'fulfilled' ? deezerRes.value : [];

  // Fallback to US store if CN/JP returned nothing
  if (itunesTracks.length === 0 && country !== 'US') {
    try {
      itunesTracks = await searchItunes(query, 'US');
    } catch {
      // Ignore fallback error
    }
  }

  return /[\u4e00-\u9fff]/.test(query)
    ? [...itunesTracks, ...deezerTracks]
    : [...itunesTracks.slice(0, 3), ...deezerTracks.slice(0, 3), ...itunesTracks.slice(3)];
}

async function searchTracks(rawQuery) {
  const candidates = buildQueryCandidates(rawQuery);
  if (candidates.length === 0) {
    return { query: rawQuery, cleanedQuery: '', matchedQuery: '', isFuzzyMatch: false, tracks: [] };
  }

  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const country = detectItunesCountry(candidates[0].query, settings.region);

  for (const cand of candidates) {
    const combined = await querySources(cand.query, country);
    if (combined.length > 0) {
      const deduped = deduplicateTracks(combined);
      deduped.sort((a, b) => scoreTrack(b, rawQuery) - scoreTrack(a, rawQuery));
      return {
        query: rawQuery,
        cleanedQuery: candidates[0].query,
        matchedQuery: cand.query,
        isFuzzyMatch: cand.fuzzy,
        tracks: deduped
      };
    }
  }

  return {
    query: rawQuery,
    cleanedQuery: candidates[0].query,
    matchedQuery: '',
    isFuzzyMatch: false,
    tracks: []
  };
}

function isDirectSongUrl(url) {
  const s = String(url || '').trim();
  if (!/^https:\/\//i.test(s)) return false;
  if (/\/search(\b|[/?#])/i.test(s)) return false;
  if (/\/results\?[^#]*\bsearch_query=/i.test(s)) return false;
  return true;
}

async function resolveViaSonglink(sourceUrl) {
  if (!isDirectSongUrl(sourceUrl)) return {};
  const apiUrl = `https://api.song.link/v1-alpha.1/links?url=${encodeURIComponent(sourceUrl)}`;
  const data = await fetchWithTimeout(apiUrl, 7000);
  const links = data?.linksByPlatform || {};
  const out = {};
  if (isDirectSongUrl(links.bandcamp?.url)) out.bandcamp = links.bandcamp.url;
  if (isDirectSongUrl(links.spotify?.url)) out.spotify = links.spotify.url;
  if (isDirectSongUrl(links.soundcloud?.url)) out.soundcloud = links.soundcloud.url;
  if (isDirectSongUrl(links.appleMusic?.url)) out.appleMusic = links.appleMusic.url;
  if (isDirectSongUrl(links.deezer?.url)) out.deezer = links.deezer.url;
  if (isDirectSongUrl(links.youtube?.url)) out.youtube = links.youtube.url;
  return out;
}

async function resolveNeteaseTrack(title, artist) {
  const query = cleanQuery(`${title} ${artist}`);
  if (!query) return '';
  const url = `https://music.163.com/api/search/get/web?s=${encodeURIComponent(query)}&type=1&limit=5`;
  const data = await fetchWithTimeout(url, 5000);
  const songs = Array.isArray(data?.result?.songs) ? data.result.songs : [];
  if (songs.length === 0) return '';

  const titleTokens = tokenize(cleanQuery(stripBracketedContent(title)));
  const artistTokens = tokenize(cleanQuery(artist));

  let bestSong = null;
  let bestScore = 0;

  for (const s of songs) {
    const sName = String(s.name || '').toLowerCase();
    const sArtists = (s.artists || []).map((a) => String(a.name || '').toLowerCase()).join(' ');
    let titleHit = 0;
    for (const tok of titleTokens) {
      if (sName.includes(tok)) titleHit += 1;
    }
    let artistHit = 0;
    for (const tok of artistTokens) {
      if (sArtists.includes(tok)) artistHit += 1;
    }
    // Require at least one title token match AND (artist match or strong title match)
    const titleRatio = titleTokens.length > 0 ? titleHit / titleTokens.length : 0;
    const artistRatio = artistTokens.length > 0 ? artistHit / artistTokens.length : 0;
    if (titleRatio >= 0.5 && (artistRatio > 0 || titleRatio === 1)) {
      const score = titleRatio * 3 + artistRatio * 2;
      if (score > bestScore) {
        bestScore = score;
        bestSong = s;
      }
    }
  }

  return bestSong?.id ? `https://music.163.com/#/song?id=${bestSong.id}` : '';
}

async function resolvePlatformLinks(track) {
  if (!track) return {};
  const cacheKey = track.id || `${track.title}::${track.artist}`;
  if (platformLinkCache.has(cacheKey)) {
    return platformLinkCache.get(cacheKey);
  }

  const directLinks = {};
  if (isDirectSongUrl(track.externalUrl)) {
    if (track.externalUrl.includes('apple.com')) directLinks.appleMusic = track.externalUrl;
    if (track.externalUrl.includes('deezer.com')) directLinks.deezer = track.externalUrl;
  }

  const [songlinkRes, neteaseRes] = await Promise.allSettled([
    resolveViaSonglink(track.externalUrl),
    resolveNeteaseTrack(track.title, track.artist)
  ]);

  if (songlinkRes.status === 'fulfilled' && songlinkRes.value) {
    Object.assign(directLinks, songlinkRes.value);
  }
  if (neteaseRes.status === 'fulfilled' && isDirectSongUrl(neteaseRes.value)) {
    directLinks.netease = neteaseRes.value;
  }

  platformLinkCache.set(cacheKey, directLinks);
  return directLinks;
}

async function findTargetTabForScan(senderTab, preferredTabId = null) {
  if (preferredTabId) {
    try {
      const explicitTab = await chrome.tabs.get(preferredTabId);
      if (explicitTab?.id && isScannableHttpUrl(explicitTab.url) && !isOwnExtensionUrl(explicitTab.url)) {
        return explicitTab;
      }
    } catch {
      // Fall through to automatic tab selection
    }
  }

  const [activeCurrent] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (activeCurrent?.id && isScannableHttpUrl(activeCurrent.url) && !isOwnExtensionUrl(activeCurrent.url)) {
    return activeCurrent;
  }

  const preferredWindowId = senderTab?.windowId ?? activeCurrent?.windowId;
  const allTabs = await chrome.tabs.query({});
  const httpTabs = allTabs.filter(
    (t) => t?.id && isScannableHttpUrl(t.url) && !isOwnExtensionUrl(t.url)
  );
  if (httpTabs.length === 0) return null;

  const sortRecent = (a, b) => {
    const timeDiff = (b.lastAccessed || 0) - (a.lastAccessed || 0);
    if (timeDiff !== 0) return timeDiff;
    if (a.active !== b.active) return a.active ? -1 : 1;
    return (b.id || 0) - (a.id || 0);
  };

  if (preferredWindowId !== undefined) {
    const trackedInWin = lastActiveHttpTabByWindow.get(preferredWindowId);
    if (trackedInWin) {
      const found = httpTabs.find((t) => t.id === trackedInWin && t.windowId === preferredWindowId);
      if (found) return found;
    }
    const sameWindow = httpTabs.filter((t) => t.windowId === preferredWindowId).sort(sortRecent);
    if (sameWindow.length > 0) return sameWindow[0];
  }

  if (lastActiveHttpTabId) {
    const found = httpTabs.find((t) => t.id === lastActiveHttpTabId);
    if (found) return found;
  }

  httpTabs.sort(sortRecent);
  return httpTabs[0];
}

async function scanActiveTabTracklist(senderTab, options = {}) {
  const targetTab = await findTargetTabForScan(senderTab, options.tabId || null);
  if (!targetTab || !targetTab.id) {
    return { ok: false, error: '未找到可扫描的网页标签页（请先打开一个 http/https 网页）' };
  }

  const scanMsg = options.maxItems
    ? { type: 'SCAN_PAGE_TRACKLIST', maxItems: options.maxItems }
    : { type: 'SCAN_PAGE_TRACKLIST' };

  let res = null;
  try {
    res = await chrome.tabs.sendMessage(targetTab.id, scanMsg, { frameId: 0 });
  } catch {
    res = null;
  }

  if (!res || (!res.ok && String(res.error || '').includes('Scanner not loaded'))) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: targetTab.id },
        files: ['i18n.js', 'waveform-ui.js', 'dj-platforms.js', 'dj-harmony.js', 'tracklist-scanner.js', 'content.js']
      });
      res = await chrome.tabs.sendMessage(targetTab.id, scanMsg, { frameId: 0 });
    } catch (err) {
      return {
        ok: false,
        error: err?.message || '无法在此页面注入曲目扫描脚本'
      };
    }
  }

  if (res && res.ok) {
    return {
      ok: true,
      pageTitle: res.pageTitle || targetTab.title || '',
      pageUrl: res.pageUrl || targetTab.url || '',
      items: Array.isArray(res.items) ? res.items : []
    };
  }

  return {
    ok: false,
    error: res?.error || '页面曲目扫描失败'
  };
}

// Relay messages between content script / popup and offscreen player
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Audio state updates coming from offscreen document
  if (
    message.target === 'background' &&
    (message.type === 'AUDIO_STATE' || message.type === 'AUDIO_ERROR' || message.type === 'AUTOMIX_STATE')
  ) {
    if (activeAudioTabId !== null && message.type !== 'AUTOMIX_STATE') {
      chrome.tabs.sendMessage(activeAudioTabId, {
        type: message.type,
        payload: message.payload
      }).catch(() => {});
    }
    // Only notify popup if a popup/extension window is actually open
    chrome.runtime.getContexts({ contextTypes: ['POPUP', 'TAB'] })
      .then((contexts) => {
        const hasPopup = contexts.some((c) => (c.documentUrl || '').includes('popup.html'));
        if (hasPopup) {
          chrome.runtime.sendMessage({
            target: 'popup',
            type: message.type,
            payload: message.payload
          }).catch(() => {});
        }
      })
      .catch(() => {});
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === 'SEARCH_TRACKS') {
    searchTracks(message.query)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || '搜索失败' }));
    return true;
  }

  if (message.type === 'RESOLVE_PLATFORM_LINKS') {
    resolvePlatformLinks(message.track)
      .then((directLinks) => sendResponse({ ok: true, directLinks }))
      .catch(() => sendResponse({ ok: true, directLinks: {} }));
    return true;
  }

  if (message.type === 'ANALYZE_TRACK') {
    const track = message.track;
    if (!track || !track.previewUrl) {
      sendResponse({ ok: false, error: 'No previewUrl to analyze' });
      return false;
    }
    const cacheKey = track.id || track.previewUrl;
    if (analysisCache.has(cacheKey)) {
      const cached = analysisCache.get(cacheKey);
      if (cached && Array.isArray(cached.waveform) && cached.waveform.length > 0) {
        sendResponse({ ok: true, analysis: cached });
        return false;
      }
    }

    (async () => {
      const res = await sendToOffscreenWithRetry('ANALYZE_URL', {
        url: track.previewUrl,
        meta: {
          title: track.title || '',
          artist: track.artist || '',
          album: track.album || '',
          genre: track.genre || '',
          genres: Array.isArray(track.genres) ? track.genres : []
        }
      });
      if (res?.ok && res.analysis) {
        analysisCache.set(cacheKey, res.analysis);
        sendResponse({ ok: true, analysis: res.analysis });
      } else {
        sendResponse({ ok: false, error: res?.error || 'Analysis failed' });
      }
    })().catch((err) => {
      sendResponse({ ok: false, error: err?.message || 'Analysis failed' });
    });
    return true;
  }

  if (message.type === 'AUDIO_CONTROL') {
    if (message.action === 'GET_STATE') {
      (async () => {
        const existingContexts = await chrome.runtime.getContexts({
          contextTypes: ['OFFSCREEN_DOCUMENT'],
          documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
        });
        if (existingContexts.length === 0) {
          sendResponse({ ok: true, state: null });
          return;
        }
        const res = await chrome.runtime.sendMessage({
          target: 'offscreen',
          type: 'GET_STATE'
        });
        sendResponse(res || { ok: true, state: null });
      })().catch(() => sendResponse({ ok: true, state: null }));
      return true;
    }

    if (sender.tab?.id) {
      activeAudioTabId = sender.tab.id;
    } else if (message.fromPopup) {
      activeAudioTabId = null;
    }

    (async () => {
      const res = await sendToOffscreenWithRetry(message.action, message.payload || {});
      sendResponse(res || { ok: true });
    })().catch((err) => {
      sendResponse({ ok: false, error: err?.message || 'Audio control failed' });
    });
    return true;
  }

  if (message.type === 'SCAN_ACTIVE_TAB_TRACKLIST') {
    scanActiveTabTracklist(sender.tab, {
      tabId: message.tabId || null,
      maxItems: message.maxItems || null
    })
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ ok: false, error: err?.message || '页面曲目扫描失败' }));
    return true;
  }

  if (message.type === 'OPEN_PLATFORM_URL') {
    if (message.url) {
      chrome.tabs.create({ url: message.url }).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
