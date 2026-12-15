const DEFAULT_SETTINGS = {
  showFloatingTrigger: true,
  autoPlay: true,
  region: 'auto',
  volume: 0.8
};

const OFFSCREEN_URL = 'offscreen.html';
let creatingOffscreen = null;
let activeAudioTabId = null;
const platformLinkCache = new Map();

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
  const existing = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  await chrome.storage.sync.set({ ...DEFAULT_SETTINGS, ...existing });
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
        files: ['content.js']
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

// Relay messages between content script / popup and offscreen player
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Audio state updates coming from offscreen document
  if (message.target === 'background' && (message.type === 'AUDIO_STATE' || message.type === 'AUDIO_ERROR')) {
    if (activeAudioTabId !== null) {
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

  if (message.type === 'AUDIO_CONTROL') {
    if (sender.tab?.id) {
      activeAudioTabId = sender.tab.id;
    } else if (message.fromPopup) {
      activeAudioTabId = null;
    }

    (async () => {
      await ensureOffscreenDocument();
      const res = await chrome.runtime.sendMessage({
        target: 'offscreen',
        type: message.action,
        payload: message.payload || {}
      });
      sendResponse(res || { ok: true });
    })().catch((err) => {
      sendResponse({ ok: false, error: err?.message || 'Audio control failed' });
    });
    return true;
  }

  if (message.type === 'OPEN_PLATFORM_URL') {
    if (message.url) {
      chrome.tabs.create({ url: message.url });
    }
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
