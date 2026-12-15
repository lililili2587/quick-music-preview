const DEFAULT_SETTINGS = {
  showFloatingTrigger: true,
  autoPlay: true,
  region: 'auto',
  volume: 0.8,
  auddToken: ''
};

const optTrigger = document.getElementById('opt-trigger');
const optAutoplay = document.getElementById('opt-autoplay');
const optRegion = document.getElementById('opt-region');
const optAuddToken = document.getElementById('opt-audd-token');
const auddLink = document.getElementById('audd-link');
const recognizeBtn = document.getElementById('recognize-btn');
const recognizeLabel = document.getElementById('recognize-label');
const searchForm = document.getElementById('popup-search-form');
const searchInput = document.getElementById('popup-search-input');
const previewBox = document.getElementById('preview-box');

const tabLiked = document.getElementById('tab-liked');
const tabSettings = document.getElementById('tab-settings');
const panelLiked = document.getElementById('panel-liked');
const panelSettings = document.getElementById('panel-settings');
const likedCountEl = document.getElementById('liked-count');
const likedListEl = document.getElementById('liked-list');
const copyAllBtn = document.getElementById('copy-all-btn');
const clearAllBtn = document.getElementById('clear-all-btn');

let currentTrack = null;
let currentQuery = '';
let playingTrackId = null;
let isPaused = true;
let likedTracks = [];
let resolvedLinksByTrack = {};

function isDirectSongUrl(url) {
  const s = String(url || '').trim();
  if (!/^https:\/\//i.test(s)) return false;
  if (/\/search(\b|[/?#])/i.test(s)) return false;
  return true;
}

function getDirectLinksFor(track) {
  if (!track) return {};
  return {
    ...(track.directLinks || {}),
    ...(resolvedLinksByTrack[track.id] || {})
  };
}

async function resolveLinksForTrack(track) {
  if (!track || !track.id) return;
  if (resolvedLinksByTrack[track.id]) return;
  try {
    const res = await chrome.runtime.sendMessage({ type: 'RESOLVE_PLATFORM_LINKS', track });
    if (res?.ok && res.directLinks) {
      resolvedLinksByTrack[track.id] = res.directLinks;
      if (isTrackLiked(track.id)) {
        likedTracks = likedTracks.map((t) =>
          t.id === track.id ? { ...t, directLinks: { ...(t.directLinks || {}), ...res.directLinks } } : t
        );
        chrome.storage.local.set({ likedTracks });
      }
      if (currentTrack?.id === track.id) renderPreview();
      renderLikedList();
    }
  } catch {
    // Ignore background errors
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isTrackLiked(trackId) {
  return likedTracks.some((t) => t.id === trackId);
}

async function copyUrlOnly(url) {
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(cleanUrl);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = cleanUrl;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function getSourceInfo(track) {
  const rawSource = String(track?.source || '').trim();
  const url = String(track?.listenUrl || track?.externalUrl || track?.previewUrl || '').toLowerCase();

  if (rawSource.toLowerCase().includes('apple') || url.includes('apple.com')) {
    return { short: 'Apple Music', full: rawSource || 'Apple Music', cls: 'apple' };
  }
  if (rawSource.toLowerCase().includes('deezer') || url.includes('deezer.com')) {
    return { short: 'Deezer', full: rawSource || 'Deezer', cls: 'deezer' };
  }
  if (url.includes('bandcamp.com')) {
    return { short: 'Bandcamp', full: 'Bandcamp', cls: '' };
  }
  if (url.includes('spotify.com')) {
    return { short: 'Spotify', full: 'Spotify', cls: '' };
  }
  if (url.includes('soundcloud.com')) {
    return { short: 'SoundCloud', full: 'SoundCloud', cls: '' };
  }
  if (url.includes('music.163.com')) {
    return { short: '网易云', full: '网易云音乐', cls: '' };
  }
  return { short: rawSource || '试听源', full: rawSource || '试听源', cls: '' };
}

async function toggleLikeTrack(track) {
  if (!track) return;
  const exists = isTrackLiked(track.id);
  let next;
  if (exists) {
    next = likedTracks.filter((t) => t.id !== track.id);
  } else {
    const listenUrl = isDirectSongUrl(track.externalUrl) ? track.externalUrl : '';
    const entry = {
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: track.album || '',
      artwork: track.artwork || '',
      previewUrl: track.previewUrl || '',
      externalUrl: track.externalUrl || '',
      listenUrl,
      directLinks: getDirectLinksFor(track),
      source: track.source || '',
      query: currentQuery || `${track.title} ${track.artist}`,
      savedAt: Date.now()
    };
    next = [entry, ...likedTracks.filter((t) => t.id !== track.id)];
    if (listenUrl) {
      await copyUrlOnly(listenUrl);
    }
  }
  likedTracks = next;
  chrome.storage.local.set({ likedTracks: next });
  renderPreview();
  renderLikedList();
}

async function playOrToggleTrack(track) {
  if (!track?.previewUrl) return;
  if (playingTrackId === track.id) {
    chrome.runtime.sendMessage({
      type: 'AUDIO_CONTROL',
      action: 'TOGGLE',
      fromPopup: true
    }).catch(() => {});
    return;
  }
  playingTrackId = track.id;
  isPaused = false;
  renderPreview();
  renderLikedList();
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'PLAY',
    fromPopup: true,
    payload: {
      url: track.previewUrl,
      trackId: track.id,
      volume: stored.volume ?? 0.8
    }
  }).catch(() => {});
}

// Tabs
tabLiked.addEventListener('click', () => {
  tabLiked.classList.add('active');
  tabSettings.classList.remove('active');
  panelLiked.classList.add('active');
  panelSettings.classList.remove('active');
});
tabSettings.addEventListener('click', () => {
  tabSettings.classList.add('active');
  tabLiked.classList.remove('active');
  panelSettings.classList.add('active');
  panelLiked.classList.remove('active');
});

// Load saved settings & liked tracks
chrome.storage.sync.get(DEFAULT_SETTINGS, (s) => {
  optTrigger.checked = Boolean(s.showFloatingTrigger);
  optAutoplay.checked = Boolean(s.autoPlay);
  optRegion.value = s.region || 'auto';
  if (optAuddToken) optAuddToken.value = s.auddToken || '';
});

chrome.storage.local.get({ likedTracks: [] }, (stored) => {
  likedTracks = Array.isArray(stored.likedTracks) ? stored.likedTracks : [];
  renderLikedList();
  // Resolve direct links in background for any liked tracks missing them
  likedTracks.forEach((t) => {
    if (!t.directLinks || Object.keys(t.directLinks).length === 0) {
      resolveLinksForTrack(t);
    }
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.likedTracks) {
    likedTracks = Array.isArray(changes.likedTracks.newValue) ? changes.likedTracks.newValue : [];
    renderLikedList();
    if (currentTrack) renderPreview();
  }
});

optTrigger.addEventListener('change', () => {
  chrome.storage.sync.set({ showFloatingTrigger: optTrigger.checked });
});
optAutoplay.addEventListener('change', () => {
  chrome.storage.sync.set({ autoPlay: optAutoplay.checked });
});
optRegion.addEventListener('change', () => {
  chrome.storage.sync.set({ region: optRegion.value });
});
if (optAuddToken) {
  optAuddToken.addEventListener('change', () => {
    chrome.storage.sync.set({ auddToken: optAuddToken.value.trim() });
  });
}
if (auddLink) {
  auddLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://dashboard.audd.io/' });
  });
}

// ==========================================
// 听音识曲 (Tab Audio Capture + AudD API)
// ==========================================
let isRecognizing = false;
let activeRecorder = null;
let activeCaptureStream = null;
let activeAudioCtx = null;
let countdownTimer = null;

function cleanupCapture() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  if (activeRecorder && activeRecorder.state !== 'inactive') {
    try { activeRecorder.stop(); } catch { /* ignore */ }
  }
  activeRecorder = null;
  if (activeCaptureStream) {
    activeCaptureStream.getTracks().forEach((t) => t.stop());
    activeCaptureStream = null;
  }
  if (activeAudioCtx) {
    activeAudioCtx.close().catch(() => {});
    activeAudioCtx = null;
  }
}

function resetRecognizeBtn() {
  isRecognizing = false;
  if (recognizeBtn) recognizeBtn.classList.remove('listening');
  if (recognizeLabel) recognizeLabel.textContent = '听音识曲（识别当前标签页音频）';
}

async function identifyAudioBlob(blob) {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const token = (stored.auddToken || '').trim() || 'test';

  const formData = new FormData();
  formData.append('api_token', token);
  formData.append('file', blob, 'snippet.webm');
  formData.append('return', 'apple_music,spotify,deezer');

  const res = await fetch('https://api.audd.io/', {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

async function startAudioRecognition() {
  if (isRecognizing) {
    cleanupCapture();
    resetRecognizeBtn();
    previewBox.classList.add('visible');
    previewBox.innerHTML = `<div class="status-msg">已取消听音识曲</div>`;
    return;
  }

  isRecognizing = true;
  recognizeBtn.classList.add('listening');
  previewBox.classList.add('visible');
  previewBox.innerHTML = `<div class="status-msg">正在采集当前标签页音频，请保持音乐播放…</div>`;

  // Pause our own preview audio so it doesn't interfere
  chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'STOP', fromPopup: true }).catch(() => {});

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:\/\//i.test(tab.url || '')) {
      throw new Error('请在正在播放音乐或视频的网页标签页中使用听音识曲');
    }

    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        mandatory: {
          chromeMediaSource: 'tab',
          chromeMediaSourceId: streamId
        }
      },
      video: false
    });
    activeCaptureStream = stream;

    // Route captured tab audio back to speakers so the user keeps hearing it
    const audioCtx = new AudioContext();
    activeAudioCtx = audioCtx;
    const sourceNode = audioCtx.createMediaStreamSource(stream);
    sourceNode.connect(audioCtx.destination);

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    activeRecorder = recorder;

    const chunks = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    let secondsLeft = 6;
    recognizeLabel.textContent = `正在聆听… ${secondsLeft}s（点击取消）`;
    countdownTimer = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft > 0) {
        recognizeLabel.textContent = `正在聆听… ${secondsLeft}s（点击取消）`;
      }
    }, 1000);

    const blob = await new Promise((resolve, reject) => {
      let finished = false;
      recorder.onstop = () => {
        if (finished) return;
        finished = true;
        resolve(new Blob(chunks, { type: mimeType }));
      };
      recorder.onerror = (ev) => {
        if (finished) return;
        finished = true;
        reject(new Error(ev?.error?.message || '录音失败'));
      };
      recorder.start();
      setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
      }, 6000);
    });

    cleanupCapture();

    if (!isRecognizing) return; // User cancelled

    recognizeLabel.textContent = '正在识别曲目…';
    previewBox.innerHTML = `<div class="status-msg">音频采集完成，正在识别歌曲…</div>`;

    const data = await identifyAudioBlob(blob);

    if (data?.status === 'error') {
      const code = data?.error?.error_code;
      if (code === 900 || code === 901) {
        throw new Error('试用 Token 今日额度已用完，请在「⚙ 偏好设置」填入免费的 AudD Token');
      }
      throw new Error(data?.error?.error_message || '识曲服务返回错误');
    }

    const r = data?.result;
    if (!r || !r.title) {
      previewBox.innerHTML = `<div class="status-msg">未识别到歌曲，请确保当前标签页正在播放清晰人声或旋律后重试</div>`;
      resetRecognizeBtn();
      return;
    }

    const directLinks = {};
    if (isDirectSongUrl(r.spotify?.external_urls?.spotify)) {
      directLinks.spotify = r.spotify.external_urls.spotify;
    }
    if (isDirectSongUrl(r.apple_music?.url)) {
      directLinks.appleMusic = r.apple_music.url;
    }
    if (isDirectSongUrl(r.deezer?.link)) {
      directLinks.deezer = r.deezer.link;
    }

    const primaryUrl = directLinks.appleMusic || directLinks.deezer || directLinks.spotify || (isDirectSongUrl(r.song_link) ? r.song_link : '');
    const primarySource = directLinks.appleMusic
      ? 'Apple Music'
      : directLinks.deezer
        ? 'Deezer'
        : directLinks.spotify
          ? 'Spotify'
          : 'AudD 识曲';

    const previewUrl =
      r.apple_music?.previews?.[0]?.url ||
      r.deezer?.preview ||
      r.spotify?.preview_url ||
      '';
    const artwork =
      r.apple_music?.artwork?.url?.replace('{w}', '200').replace('{h}', '200') ||
      r.spotify?.album?.images?.[0]?.url ||
      r.deezer?.album?.cover_medium ||
      '';

    const trackId = `audd-${r.title}-${r.artist}`.toLowerCase().replace(/\s+/g, '-');
    currentQuery = `${r.artist} - ${r.title}`;
    searchInput.value = currentQuery;
    currentTrack = {
      id: trackId,
      title: r.title,
      artist: r.artist || 'Unknown Artist',
      album: r.album || '',
      artwork,
      previewUrl,
      externalUrl: primaryUrl,
      source: primarySource
    };
    resolvedLinksByTrack[trackId] = directLinks;

    renderPreview();
    // Resolve remaining platform links (Bandcamp, SoundCloud, 网易云) in background
    resolveLinksForTrack(currentTrack);
    resetRecognizeBtn();
  } catch (err) {
    cleanupCapture();
    resetRecognizeBtn();
    previewBox.classList.add('visible');
    previewBox.innerHTML = `<div class="status-msg">${escapeHtml(err?.message || '听音识曲失败，请重试')}</div>`;
  }
}

if (recognizeBtn) {
  recognizeBtn.addEventListener('click', startAudioRecognition);
}

const COPY_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const CHECK_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

function getPlatformLinks(query, directLinks = {}) {
  const clean = (query || '').trim();
  const q = encodeURIComponent(clean);
  return [
    {
      name: 'Bandcamp',
      short: 'BC',
      directUrl: isDirectSongUrl(directLinks.bandcamp) ? directLinks.bandcamp : '',
      openUrl: isDirectSongUrl(directLinks.bandcamp) ? directLinks.bandcamp : (clean ? `https://bandcamp.com/search?q=${q}` : '')
    },
    {
      name: 'Spotify',
      short: 'Spotify',
      directUrl: isDirectSongUrl(directLinks.spotify) ? directLinks.spotify : '',
      openUrl: isDirectSongUrl(directLinks.spotify) ? directLinks.spotify : (clean ? `https://open.spotify.com/search/${q}` : '')
    },
    {
      name: 'SoundCloud',
      short: 'SC',
      directUrl: isDirectSongUrl(directLinks.soundcloud) ? directLinks.soundcloud : '',
      openUrl: isDirectSongUrl(directLinks.soundcloud) ? directLinks.soundcloud : (clean ? `https://soundcloud.com/search?q=${q}` : '')
    },
    {
      name: '网易云',
      short: '网易云',
      directUrl: isDirectSongUrl(directLinks.netease) ? directLinks.netease : '',
      openUrl: isDirectSongUrl(directLinks.netease) ? directLinks.netease : (clean ? `https://music.163.com/#/search/m/?s=${q}` : '')
    }
  ];
}

function renderPlatformButtons(query, directLinks = {}) {
  const plats = getPlatformLinks(query, directLinks);
  return `
    <div class="platforms">
      ${plats.map((p) => {
        const hasOpen = Boolean(p.openUrl);
        const hasDirect = Boolean(p.directUrl);
        return `
          <div class="plat-group">
            <button class="plat-btn" data-url="${escapeHtml(p.openUrl)}" ${hasOpen ? '' : 'disabled'} title="${hasDirect ? `直达 ${p.name} 歌曲页面` : (hasOpen ? `前往 ${p.name} 搜索` : '暂无链接')}">${p.name}</button>
            <button class="copy-icon-btn" data-copy-url="${escapeHtml(p.directUrl)}" ${hasDirect ? '' : 'disabled'} title="${hasDirect ? `复制 ${p.name} 歌曲链接` : '未找到具体歌曲链接（搜索链接不可复制）'}">${COPY_SVG}</button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function bindCopyButtons(rootEl) {
  rootEl.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      const url = btn.getAttribute('data-copy-url');
      if (!url) return;
      const ok = await copyUrlOnly(url);
      if (ok) {
        btn.classList.add('copied');
        btn.innerHTML = CHECK_SVG;
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.innerHTML = COPY_SVG;
        }, 1200);
      }
    });
  });
}

function renderPreview() {
  if (!currentQuery && !currentTrack) return;
  previewBox.classList.add('visible');
  if (!currentTrack) {
    previewBox.innerHTML = `
      <div class="status-msg">未找到 30 秒试听，可直接前往平台搜索：</div>
      ${renderPlatformButtons(currentQuery)}
    `;
  } else {
    const q = `${currentTrack.title} ${currentTrack.artist}`;
    const liked = isTrackLiked(currentTrack.id);
    const isPlayingThis = playingTrackId === currentTrack.id && !isPaused;
    previewBox.innerHTML = `
      <div class="track-row">
        ${currentTrack.artwork ? `<img class="track-cover" src="${escapeHtml(currentTrack.artwork)}" alt="" />` : ''}
        <div class="track-info">
          <div class="track-title" title="${escapeHtml(currentTrack.title)}">${escapeHtml(currentTrack.title)}</div>
          <div class="track-artist" title="${escapeHtml(currentTrack.artist)}">${escapeHtml(currentTrack.artist)} · ${escapeHtml(currentTrack.source)}</div>
        </div>
        <button class="icon-btn ${liked ? 'liked' : ''}" id="popup-like-btn" title="${liked ? '已点赞保存试听链接（点击取消）' : '点赞保存试听链接'}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>
        </button>
        <button class="mini-play" id="popup-play-btn">${isPlayingThis ? '❚❚' : '▶'}</button>
      </div>
      ${renderPlatformButtons(q, getDirectLinksFor(currentTrack))}
    `;
    const playBtn = document.getElementById('popup-play-btn');
    if (playBtn) {
      playBtn.addEventListener('click', () => playOrToggleTrack(currentTrack));
    }
    const likeBtn = document.getElementById('popup-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', () => toggleLikeTrack(currentTrack));
    }
  }

  previewBox.querySelectorAll('.plat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.getAttribute('data-url');
      if (url) chrome.tabs.create({ url });
    });
  });
  bindCopyButtons(previewBox);
}

function renderLikedList() {
  likedCountEl.textContent = String(likedTracks.length);
  if (likedTracks.length === 0) {
    likedListEl.innerHTML = `
      <div class="empty-liked">
        还没有点赞的歌曲<br/>
        试听时点击 <strong>👍</strong> 按钮，即可把歌曲和试听链接收藏到这里
      </div>
    `;
    return;
  }

  likedListEl.innerHTML = likedTracks.map((t, idx) => {
    const isPlayingThis = playingTrackId === t.id && !isPaused;
    const listenUrl = isDirectSongUrl(t.externalUrl || t.listenUrl) ? (t.externalUrl || t.listenUrl).trim() : '';
    const hasListenUrl = Boolean(listenUrl);
    const src = getSourceInfo(t);
    const plats = getPlatformLinks(`${t.title} ${t.artist}`, getDirectLinksFor(t));
    return `
      <div class="liked-card ${isPlayingThis ? 'playing' : ''}">
        <div class="liked-top">
          ${t.artwork ? `<img class="liked-cover" src="${escapeHtml(t.artwork)}" alt="" />` : ''}
          <div class="track-info">
            <div class="track-title" title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</div>
            <div class="track-artist" title="${escapeHtml(t.artist)}">
              ${escapeHtml(t.artist)}<span class="source-tag ${src.cls}">${escapeHtml(src.full)}</span>
            </div>
          </div>
          ${t.previewUrl ? `<button class="mini-play liked-play-btn" data-idx="${idx}" title="试听 30 秒">${isPlayingThis ? '❚❚' : '▶'}</button>` : ''}
          <button class="remove-btn" data-remove-id="${escapeHtml(t.id)}" title="移出列表">×</button>
        </div>
        <div class="liked-actions">
          <div class="liked-links">
            <div class="link-pill primary ${hasListenUrl ? '' : 'disabled'}">
              <button class="mini-link open-url-btn" data-url="${escapeHtml(listenUrl)}" ${hasListenUrl ? '' : 'disabled'} title="${hasListenUrl ? `直达 ${escapeHtml(src.full)} 歌曲页面` : '未找到具体歌曲链接'}">${escapeHtml(src.short)}</button>
              <button class="mini-copy-btn" data-copy-url="${escapeHtml(listenUrl)}" ${hasListenUrl ? '' : 'disabled'} title="${hasListenUrl ? `复制 ${escapeHtml(src.full)} 歌曲链接` : '未找到具体歌曲链接'}">${COPY_SVG}</button>
            </div>
            ${plats.map((p) => {
              const hasOpen = Boolean(p.openUrl);
              const hasDirect = Boolean(p.directUrl);
              return `
                <div class="link-pill ${hasOpen ? '' : 'disabled'}">
                  <button class="mini-link open-url-btn" data-url="${escapeHtml(p.openUrl)}" ${hasOpen ? '' : 'disabled'} title="${hasDirect ? `直达 ${p.name} 歌曲页面` : (hasOpen ? `前往 ${p.name} 搜索` : '暂无链接')}">${p.short}</button>
                  <button class="mini-copy-btn" data-copy-url="${escapeHtml(p.directUrl)}" ${hasDirect ? '' : 'disabled'} title="${hasDirect ? `复制 ${p.name} 歌曲链接` : '未找到具体歌曲链接（搜索链接不可复制）'}">${COPY_SVG}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');

  likedListEl.querySelectorAll('.liked-play-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = likedTracks[Number(btn.getAttribute('data-idx'))];
      if (t) playOrToggleTrack(t);
    });
  });

  likedListEl.querySelectorAll('.open-url-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const url = btn.getAttribute('data-url');
      if (url) chrome.tabs.create({ url });
    });
  });

  bindCopyButtons(likedListEl);

  likedListEl.querySelectorAll('.remove-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-remove-id');
      likedTracks = likedTracks.filter((t) => t.id !== id);
      chrome.storage.local.set({ likedTracks });
      renderLikedList();
      if (currentTrack && currentTrack.id === id) renderPreview();
    });
  });
}

copyAllBtn.addEventListener('click', async () => {
  if (likedTracks.length === 0) return;
  const urls = likedTracks
    .map((t) => (t.externalUrl || t.listenUrl || '').trim())
    .filter((u) => isDirectSongUrl(u));
  if (urls.length === 0) return;
  const ok = await copyUrlOnly(urls.join('\n'));
  copyAllBtn.textContent = ok ? '已复制!' : '复制失败';
  setTimeout(() => { copyAllBtn.textContent = '复制全部'; }, 1400);
});

clearAllBtn.addEventListener('click', () => {
  if (likedTracks.length === 0) return;
  likedTracks = [];
  chrome.storage.local.set({ likedTracks: [] });
  renderLikedList();
  if (currentTrack) renderPreview();
});

async function runPopupSearch(q) {
  currentQuery = q;
  currentTrack = null;
  previewBox.classList.add('visible');
  previewBox.innerHTML = `<div class="status-msg">正在搜索「${escapeHtml(q)}」…</div>`;

  let res = null;
  try {
    res = await chrome.runtime.sendMessage({ type: 'SEARCH_TRACKS', query: q });
  } catch {
    res = null;
  }
  if (res?.ok && res.tracks?.length > 0) {
    currentTrack = res.tracks[0];
    renderPreview();
    resolveLinksForTrack(currentTrack);
    playOrToggleTrack(currentTrack);
  } else {
    renderPreview();
  }
}

searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = searchInput.value.trim();
  if (!q) return;
  runPopupSearch(q);
});

// Auto-search when opened as a standalone fallback window (?q=...)
const initialQuery = new URLSearchParams(window.location.search).get('q');
if (initialQuery && initialQuery.trim()) {
  searchInput.value = initialQuery.trim();
  runPopupSearch(initialQuery.trim());
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.target === 'popup' && message.type === 'AUDIO_STATE') {
    playingTrackId = message.payload.trackId;
    isPaused = message.payload.paused || message.payload.ended;
    if (currentTrack) renderPreview();
    renderLikedList();
  }
});
