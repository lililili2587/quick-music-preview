(() => {
  if (window.__qmpCleanup) {
    try { window.__qmpCleanup(); } catch { /* ignore */ }
  }
  const existingHost = document.getElementById('qmp-extension-root');
  if (existingHost) existingHost.remove();

  const DEFAULT_SETTINGS = {
    showFloatingTrigger: true,
    autoPlay: true,
    region: 'auto',
    volume: 0.8,
    language: 'zh',
    enabledPlatforms: ['bandcamp', 'spotify', 'soundcloud', 'netease']
  };

  let settings = { ...DEFAULT_SETTINGS };
  let hostEl = null;
  let shadowRoot = null;
  let triggerBtn = null;
  let cardEl = null;

  let currentSelectionText = '';
  let lastRect = null;
  let currentQuery = '';
  let tracks = [];
  let activeTrack = null;
  let resolvedLinksByTrack = {};
  let analysisByTrack = {};
  let analyzingTrackIds = new Set();
  let showCrateMatches = false;
  let audioState = {
    trackId: null,
    paused: true,
    ended: false,
    currentTime: 0,
    duration: 30,
    volume: 0.8,
    playbackRate: 1.0,
    preservesPitch: true,
    transpose: 0
  };
  let targetBpmInputValue = '';
  let isLoading = false;
  let errorMsg = '';
  let matchedQuery = '';
  let isFuzzyMatch = false;
  let toastMsg = '';
  let toastTimer = null;
  let likedTracks = [];

  function isRuntimeValid() {
    return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
  }

  function safeStorageSet(area, patch) {
    if (!isRuntimeValid()) return;
    try {
      const maybe = chrome.storage?.[area]?.set(patch);
      if (maybe && typeof maybe.catch === 'function') {
        maybe.catch(() => {});
      }
    } catch {
      // Ignore context invalidated errors
    }
  }

  async function safeSendMessage(msg, retries = 2) {
    if (!isRuntimeValid()) return null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await chrome.runtime.sendMessage(msg);
        if (res !== undefined) return res;
      } catch {
        if (!isRuntimeValid()) return null;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
      }
    }
    return null;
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

  function getCurrentLang() {
    if (window.QmpI18n && typeof window.QmpI18n.getLang === 'function') {
      return window.QmpI18n.getLang();
    }
    return settings.language === 'en' ? 'en' : 'zh';
  }

  function tr(key, zhFallback, enFallback, vars = {}) {
    const lang = getCurrentLang();
    if (key && window.QmpI18n && typeof window.QmpI18n.t === 'function') {
      const translated = window.QmpI18n.t(key, vars, lang);
      if (translated && translated !== key && !/\{[a-zA-Z0-9_]+\}/.test(translated)) {
        return translated;
      }
    }
    const tpl = lang === 'en' ? enFallback : zhFallback;
    return String(tpl).replace(/\{(\w+)\}/g, (_m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''));
  }

  function getLocalizedPlatformName(plat) {
    if (!plat) return '';
    if (plat.id === 'netease' && getCurrentLang() === 'en') return 'NetEase';
    return plat.name || '';
  }

  function formatKeyRelationShort(keyMatch) {
    if (!keyMatch) return '';
    if (window.QmpI18n && typeof window.QmpI18n.formatKeyRelation === 'function') {
      const formatted = window.QmpI18n.formatKeyRelation(keyMatch, getCurrentLang());
      if (formatted && formatted.shortLabel) return formatted.shortLabel;
    }
    return keyMatch.shortLabel || keyMatch.label || '';
  }

  function updateTriggerLabel() {
    if (!triggerBtn) return;
    triggerBtn.innerHTML = `<span class="qmp-note">♪</span><span>${escapeHtml(tr('previewBtn', '试听', 'Preview'))}</span>`;
  }

  function syncLanguage(lang) {
    const normalized = lang === 'en' ? 'en' : 'zh';
    settings.language = normalized;
    if (window.QmpI18n && typeof window.QmpI18n.setLang === 'function') {
      window.QmpI18n.setLang(normalized);
    }
    updateTriggerLabel();
  }

  // Load settings
  if (isRuntimeValid()) {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      if (chrome.runtime.lastError) return;
      settings = { ...DEFAULT_SETTINGS, ...stored };
      audioState.volume = settings.volume;
      syncLanguage(settings.language);
      if (cardEl && cardEl.style.display !== 'none') {
        renderCard();
      }
    });

    chrome.storage.local.get({ likedTracks: [] }, (stored) => {
      if (chrome.runtime.lastError) return;
      likedTracks = Array.isArray(stored.likedTracks) ? stored.likedTracks : [];
    });
  }

  const onStorageChanged = (changes, area) => {
    if (area === 'sync') {
      for (const key of Object.keys(changes)) {
        settings[key] = changes[key].newValue;
      }
      if (changes.volume) {
        audioState.volume = changes.volume.newValue;
      }
      if (changes.language) {
        syncLanguage(changes.language.newValue);
        if (cardEl && cardEl.style.display !== 'none') {
          renderCard();
        }
      }
      if (changes.enabledPlatforms && cardEl && cardEl.style.display !== 'none') {
        renderCard();
      }
    } else if (area === 'local' && changes.likedTracks) {
      likedTracks = Array.isArray(changes.likedTracks.newValue) ? changes.likedTracks.newValue : [];
      if (cardEl && cardEl.style.display !== 'none') {
        renderCard();
      }
    }
  };
  if (isRuntimeValid() && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }

  function isTrackLiked(trackId) {
    return likedTracks.some((t) => t.id === trackId);
  }

  function showToast(msg) {
    toastMsg = msg;
    if (toastTimer) clearTimeout(toastTimer);
    renderCard();
    toastTimer = setTimeout(() => {
      toastMsg = '';
      if (cardEl && cardEl.style.display !== 'none') {
        renderCard();
      }
    }, 2000);
  }

  function getDirectLinksFor(track) {
    if (!track) return {};
    return resolvedLinksByTrack[track.id] || {};
  }

  async function resolveLinksForTrack(track) {
    if (!track || !track.id) return;
    if (resolvedLinksByTrack[track.id]) return;
    const res = await safeSendMessage({ type: 'RESOLVE_PLATFORM_LINKS', track });
    if (res?.ok && res.directLinks) {
      resolvedLinksByTrack[track.id] = res.directLinks;
      // Also update saved liked track if already liked
      if (isTrackLiked(track.id)) {
        likedTracks = likedTracks.map((t) =>
          t.id === track.id ? { ...t, directLinks: { ...(t.directLinks || {}), ...res.directLinks } } : t
        );
        safeStorageSet('local', { likedTracks });
      }
      if (cardEl && cardEl.style.display !== 'none' && activeTrack?.id === track.id) {
        renderCard();
      }
    }
  }

  function getCrateMatchesFor(track) {
    const harmony = window.QmpDjHarmony;
    const refAnalysis = getAnalysisFor(track);
    if (!harmony || !refAnalysis || (!refAnalysis.camelot && !refAnalysis.bpm)) return [];
    const matches = [];
    for (const t of likedTracks) {
      if (track && t.id === track.id) continue;
      if (!t.analysis) continue;
      const ev = harmony.evaluateMatch(refAnalysis, t.analysis);
      if (ev.compatible) {
        matches.push({ track: t, eval: ev });
      }
    }
    matches.sort((a, b) => b.eval.totalScore - a.eval.totalScore);
    return matches;
  }

  function getAnalysisFor(track) {
    if (!track) return null;
    return analysisByTrack[track.id] || track.analysis || null;
  }

  async function analyzeTrackAudio(track) {
    if (!track || !track.id || !track.previewUrl) return;
    if (analysisByTrack[track.id] || analyzingTrackIds.has(track.id)) return;
    analyzingTrackIds.add(track.id);
    if (cardEl && cardEl.style.display !== 'none' && activeTrack?.id === track.id) {
      renderCard();
    }
    try {
      const res = await safeSendMessage({ type: 'ANALYZE_TRACK', track }, 1);
      if (res?.ok && res.analysis) {
        analysisByTrack[track.id] = res.analysis;
        if (isTrackLiked(track.id)) {
          likedTracks = likedTracks.map((t) => {
            if (t.id !== track.id) return t;
            const nextEnergy = (!t.energyManual && !(Number(t.energy) > 0) && res.analysis.energy)
              ? res.analysis.energy
              : t.energy;
            const nextTags = (!t.tagsManual && (!Array.isArray(t.tags) || t.tags.length === 0) && Array.isArray(res.analysis.suggestedTags))
              ? [...res.analysis.suggestedTags]
              : t.tags;
            return { ...t, analysis: res.analysis, energy: nextEnergy, tags: nextTags };
          });
          safeStorageSet('local', { likedTracks });
        }
      }
    } finally {
      analyzingTrackIds.delete(track.id);
      if (cardEl && cardEl.style.display !== 'none' && activeTrack?.id === track.id) {
        renderCard();
      }
    }
  }

  async function toggleLikeTrack(track) {
    if (!track) return;
    const exists = isTrackLiked(track.id);
    let next;
    if (exists) {
      next = likedTracks.filter((t) => t.id !== track.id);
      likedTracks = next;
      safeStorageSet('local', { likedTracks: next });
      showToast(tr('unlikedToast', '已取消点赞', 'Removed from Liked'));
      return;
    }

    const listenUrl = track.externalUrl || '';
    const analysis = getAnalysisFor(track);
    const entry = {
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: track.album || '',
      genre: track.genre || '',
      artwork: track.artwork || '',
      previewUrl: track.previewUrl || '',
      externalUrl: track.externalUrl || '',
      listenUrl,
      directLinks: getDirectLinksFor(track),
      analysis,
      source: track.source || '',
      query: currentQuery,
      pageUrl: window.location.href,
      savedAt: Date.now(),
      crateIds: ['default'],
      energy: analysis?.energy || 0,
      tags: Array.isArray(analysis?.suggestedTags) ? [...analysis.suggestedTags] : [],
      note: ''
    };
    next = [entry, ...likedTracks.filter((t) => t.id !== track.id)];
    likedTracks = next;
    safeStorageSet('local', { likedTracks: next });

    const copied = listenUrl ? await copyUrlOnly(listenUrl) : false;
    const srcLabel = track.source || tr('previewBtn', '试听', 'Preview');
    const savedBase = tr('likedToast', '已收藏到歌单库', 'Saved to Crate');
    showToast(
      copied
        ? `👍 ${savedBase} · ${tr('copied', '已复制', 'Copied')} ${srcLabel}`
        : `👍 ${savedBase}`
    );
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? '0' : ''}${rem}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const COPY_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  const CHECK_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  function getPlatformUrls(query, directLinks = {}) {
    if (window.QmpPlatforms && typeof window.QmpPlatforms.getPlatformLinks === 'function') {
      return window.QmpPlatforms.getPlatformLinks(query, directLinks, settings.enabledPlatforms);
    }
    const clean = (query || '').trim();
    const q = encodeURIComponent(clean);
    return [
      {
        id: 'bandcamp',
        name: 'Bandcamp',
        short: 'BC',
        color: '#1da0c3',
        directUrl: directLinks.bandcamp || '',
        openUrl: directLinks.bandcamp || (clean ? `https://bandcamp.com/search?q=${q}` : ''),
        icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M0 18.75l7.437-13.5H24l-7.438 13.5H0z"/></svg>`
      },
      {
        id: 'spotify',
        name: 'Spotify',
        short: 'Spotify',
        color: '#1db954',
        directUrl: directLinks.spotify || '',
        openUrl: directLinks.spotify || (clean ? `https://open.spotify.com/search/${q}` : ''),
        icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.434-5.305-1.76-8.786-.963-.335.077-.67-.133-.746-.469-.077-.335.132-.67.469-.746 3.809-.87 7.076-.496 9.713 1.115.293.18.386.563.207.856zm1.223-2.723c-.226.367-.706.482-1.072.257-2.687-1.652-6.785-2.131-9.965-1.166-.413.127-.848-.106-.973-.517-.125-.413.108-.848.52-.973 3.632-1.102 8.147-.568 11.234 1.328.366.226.48.707.256 1.071zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71c-.493.15-1.016-.128-1.166-.62-.149-.493.129-1.016.621-1.166 3.532-1.073 9.404-.865 13.115 1.338.445.264.59.838.327 1.282-.264.443-.839.59-1.28.322z"/></svg>`
      },
      {
        id: 'soundcloud',
        name: 'SoundCloud',
        short: 'SC',
        color: '#ff5500',
        directUrl: directLinks.soundcloud || '',
        openUrl: directLinks.soundcloud || (clean ? `https://soundcloud.com/search?q=${q}` : ''),
        icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M11.56 8.87V17h8.76c1.48 0 2.68-1.2 2.68-2.68 0-1.39-1.06-2.54-2.42-2.67-.19-2.29-2.11-4.08-4.45-4.08-1.71 0-3.2.96-3.95 2.37-.21-.05-.41-.07-.62-.07zm-1.45.88v7.25H8.87V9.75h1.24zm-2.48 1.24V17H6.39v-6.01h1.24zm-2.48 1.66V17H3.91v-4.35h1.24zm-2.48 1.45V17H1.43v-2.9h1.24z"/></svg>`
      },
      {
        id: 'netease',
        name: getCurrentLang() === 'en' ? 'NetEase' : '网易云',
        short: getCurrentLang() === 'en' ? 'NetEase' : '网易云',
        color: '#e60026',
        directUrl: directLinks.netease || '',
        openUrl: directLinks.netease || (clean ? `https://music.163.com/#/search/m/?s=${q}` : ''),
        icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.45 14.37c-.95.92-2.36 1.38-3.85 1.15-1.95-.3-3.5-1.78-3.78-3.73-.3-2.12.9-4.14 2.86-4.78.32-.1.65-.17.98-.2-.18-.65-.24-1.36-.12-2.06.27-1.57 1.49-2.82 3.04-3.13.48-.1.94.21 1.04.69.1.48-.21.94-.69 1.04-.85.17-1.51.85-1.66 1.71-.08.48-.02.98.15 1.43.82.06 1.63.36 2.3.9 1.24 1 1.78 2.66 1.38 4.2-.22.84-.66 1.6-1.26 2.2-.13.13-.26.26-.39.38zm-2.93-5.68c-.17.56-.02 1.18.37 1.61.5.54 1.33.63 1.94.2.58-.41.78-1.19.48-1.83-.3-.65-1.01-1-1.71-.87-.52.1-.93.45-1.08.89z"/></svg>`
      }
    ];
  }

  function formatPitchPct(rate) {
    const pct = ((Number(rate) || 1.0) - 1) * 100;
    if (Math.abs(pct) < 0.05) return '+0.0%';
    return `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
  }

  function formatEffectiveBpm(bpm, rate) {
    const n = Number(bpm);
    if (!Number.isFinite(n) || n <= 0) return '';
    return `→ ${(n * (Number(rate) || 1.0)).toFixed(1)} BPM`;
  }

  function clampTranspose(semitones) {
    const num = Math.round(Number(semitones));
    if (!Number.isFinite(num)) return 0;
    return Math.max(-6, Math.min(6, num));
  }

  function formatTransposeReadout(semitones, analysis) {
    const semi = clampTranspose(semitones);
    if (semi === 0) return tr('originalKey', '原调', 'Orig');
    const unit = tr('semitoneUnit', '半音', 'st');
    const prefix = `${semi > 0 ? '+' : ''}${semi} ${unit}`;
    const camelot = analysis?.camelot;
    if (camelot && window.QmpDjHarmony && typeof window.QmpDjHarmony.transposeCamelot === 'function') {
      const shifted = window.QmpDjHarmony.transposeCamelot(camelot, semi);
      if (shifted && shifted.camelot) {
        const keyPart = shifted.key ? ` · ${shifted.key}` : '';
        return `${prefix} → ${shifted.camelot}${keyPart}`;
      }
    }
    return prefix;
  }

  async function applyTranspose(semitones) {
    const next = clampTranspose(semitones);
    const prev = clampTranspose(audioState.transpose);
    audioState.transpose = next;
    updatePitchUiOnly();
    const res = await safeSendMessage({
      type: 'AUDIO_CONTROL',
      action: 'SET_TRANSPOSE',
      payload: { semitones: next }
    });
    if (res && typeof res.transpose === 'number' && Number.isFinite(res.transpose)) {
      audioState.transpose = clampTranspose(res.transpose);
      updatePitchUiOnly();
    } else if (res && res.ok === false) {
      audioState.transpose = prev;
      updatePitchUiOnly();
      if (res.error) {
        showToast(tr('', '转调失败：{error}', 'Transpose failed: {error}', { error: res.error }));
      }
    }
  }

  function applyPlaybackRate(rate, preservesPitch = audioState.preservesPitch) {
    const clampedRate = Math.max(0.85, Math.min(1.15, Number(rate) || 1.0));
    const nextPreserves = typeof preservesPitch === 'boolean' ? preservesPitch : audioState.preservesPitch;
    audioState.playbackRate = clampedRate;
    audioState.preservesPitch = nextPreserves;
    updatePitchUiOnly();
    safeSendMessage({
      type: 'AUDIO_CONTROL',
      action: 'SET_PLAYBACK_RATE',
      payload: {
        rate: clampedRate,
        preservesPitch: nextPreserves
      }
    });
  }

  function ensureHost() {
    if (hostEl && document.documentElement.contains(hostEl)) return;

    hostEl = document.createElement('div');
    hostEl.id = 'qmp-extension-root';
    hostEl.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
    document.documentElement.appendChild(hostEl);

    shadowRoot = hostEl.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      * {
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      }

      .qmp-trigger {
        position: fixed;
        pointer-events: auto;
        display: none;
        align-items: center;
        gap: 5px;
        height: 30px;
        padding: 0 11px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 999px;
        background: rgba(20, 22, 28, 0.92);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        color: #f8fafc;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.01em;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.32), 0 1px 2px rgba(0, 0, 0, 0.2);
        transition: transform 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
        user-select: none;
      }
      .qmp-trigger:hover {
        transform: translateY(-1px) scale(1.03);
        background: rgba(30, 34, 44, 0.98);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
      }
      .qmp-trigger .qmp-note {
        color: #38bdf8;
        font-size: 13px;
      }

      .qmp-card {
        position: fixed;
        pointer-events: auto;
        display: none;
        flex-direction: column;
        width: 368px;
        max-width: calc(100vw - 24px);
        border-radius: 16px;
        border: 1px solid rgba(255, 255, 255, 0.13);
        background: rgba(18, 20, 26, 0.95);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        color: #f1f5f9;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
        overflow: hidden;
        animation: qmpFadeIn 0.16s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes qmpFadeIn {
        from { opacity: 0; transform: translateY(6px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .qmp-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.02);
      }
      .qmp-search-form {
        display: flex;
        align-items: center;
        flex: 1;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 9px;
        padding: 0 8px;
        height: 30px;
        transition: border-color 0.15s ease;
      }
      .qmp-search-form:focus-within {
        border-color: rgba(56, 189, 248, 0.6);
      }
      .qmp-search-input {
        flex: 1;
        min-width: 0;
        border: none;
        outline: none;
        background: transparent;
        color: #f8fafc;
        font-size: 12.5px;
      }
      .qmp-search-input::placeholder {
        color: #64748b;
      }
      .qmp-search-submit {
        border: none;
        background: transparent;
        color: #94a3b8;
        cursor: pointer;
        padding: 2px 4px;
        display: flex;
        align-items: center;
        border-radius: 4px;
      }
      .qmp-search-submit:hover {
        color: #f8fafc;
      }
      .qmp-close {
        width: 26px;
        height: 26px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: #94a3b8;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .qmp-close:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #fff;
      }

      .qmp-body {
        padding: 12px 14px;
      }

      .qmp-loading {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 20px 0;
        color: #94a3b8;
        font-size: 13px;
      }
      .qmp-bars {
        display: flex;
        align-items: flex-end;
        gap: 3px;
        height: 16px;
      }
      .qmp-bars span {
        width: 3px;
        border-radius: 2px;
        background: #38bdf8;
        animation: qmpBounce 0.8s infinite ease-in-out;
      }
      .qmp-bars span:nth-child(2) { animation-delay: 0.15s; }
      .qmp-bars span:nth-child(3) { animation-delay: 0.3s; }
      @keyframes qmpBounce {
        0%, 100% { height: 5px; opacity: 0.5; }
        50% { height: 16px; opacity: 1; }
      }

      .qmp-empty {
        padding: 14px 4px 6px;
        text-align: center;
        color: #94a3b8;
        font-size: 12.5px;
        line-height: 1.5;
      }
      .qmp-empty-tip {
        margin-top: 8px;
        padding-top: 7px;
        border-top: 1px dashed rgba(255, 255, 255, 0.08);
        font-size: 11.5px;
        color: #94a3b8;
      }
      .qmp-reload-btn {
        border: none;
        background: rgba(56, 189, 248, 0.16);
        color: #7dd3fc;
        border-radius: 5px;
        padding: 2px 7px;
        margin: 0 3px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .qmp-reload-btn:hover {
        background: rgba(56, 189, 248, 0.28);
        color: #fff;
      }

      .qmp-hero {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .qmp-cover {
        width: 58px;
        height: 58px;
        border-radius: 10px;
        object-fit: cover;
        background: rgba(255, 255, 255, 0.08);
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #64748b;
        overflow: hidden;
      }
      .qmp-cover img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .qmp-meta {
        flex: 1;
        min-width: 0;
      }
      .qmp-title {
        font-size: 14px;
        font-weight: 600;
        color: #f8fafc;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .qmp-artist {
        margin-top: 2px;
        font-size: 12px;
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .qmp-source-row {
        display: flex;
        align-items: center;
        gap: 4px;
        margin-top: 5px;
        flex-wrap: wrap;
      }
      .qmp-source-pill {
        display: inline-flex;
        align-items: stretch;
        border-radius: 5px;
        background: rgba(56, 189, 248, 0.14);
        border: 1px solid rgba(56, 189, 248, 0.25);
        overflow: hidden;
      }
      .qmp-source-pill.disabled {
        opacity: 0.35;
      }
      .qmp-badge {
        border: none;
        background: transparent;
        padding: 2px 6px;
        color: #7dd3fc;
        font-size: 10.5px;
        font-weight: 500;
        cursor: pointer;
      }
      .qmp-badge:hover:not(:disabled) {
        background: rgba(56, 189, 248, 0.2);
      }
      .qmp-badge:disabled {
        cursor: not-allowed;
      }
      .qmp-badge-copy {
        width: 22px;
        border: none;
        border-left: 1px solid rgba(56, 189, 248, 0.22);
        background: transparent;
        color: #7dd3fc;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .qmp-badge-copy:hover:not(:disabled) {
        background: rgba(56, 189, 248, 0.28);
        color: #fff;
      }
      .qmp-badge-copy.copied {
        background: rgba(34, 197, 94, 0.25);
        color: #4ade80;
      }
      .qmp-badge-copy:disabled {
        opacity: 0.3;
        cursor: not-allowed;
        pointer-events: none;
      }
      .qmp-badge-fuzzy {
        display: inline-block;
        padding: 2px 6px;
        border-radius: 4px;
        background: rgba(245, 158, 11, 0.16);
        color: #fcd34d;
        font-size: 10px;
        font-weight: 500;
      }
      .qmp-dj-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 8px;
        flex-wrap: wrap;
      }
      .qmp-dj-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.02em;
      }
      .qmp-dj-pill.bpm {
        background: rgba(129, 140, 248, 0.18);
        border: 1px solid rgba(129, 140, 248, 0.35);
        color: #c7d2fe;
      }
      .qmp-dj-pill.key {
        background: rgba(16, 185, 129, 0.16);
        border: 1px solid rgba(16, 185, 129, 0.35);
        color: #6ee7b7;
      }
      .qmp-dj-pill.energy {
        background: rgba(245, 158, 11, 0.18);
        border: 1px solid rgba(245, 158, 11, 0.38);
        color: #fcd34d;
      }
      .qmp-dj-pill.style-tag {
        background: rgba(168, 85, 247, 0.16);
        border: 1px solid rgba(168, 85, 247, 0.34);
        color: #e9d5ff;
        font-weight: 500;
      }
      .qmp-dj-pill.loading {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #94a3b8;
        font-weight: 500;
      }
      .qmp-dj-pill.crate-btn {
        background: rgba(56, 189, 248, 0.16);
        border: 1px solid rgba(56, 189, 248, 0.42);
        color: #7dd3fc;
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .qmp-dj-pill.crate-btn:hover,
      .qmp-dj-pill.crate-btn.active {
        background: rgba(56, 189, 248, 0.3);
        color: #fff;
      }
      .qmp-crate-box {
        margin-top: 8px;
        padding: 7px 8px;
        border-radius: 9px;
        background: rgba(56, 189, 248, 0.08);
        border: 1px solid rgba(56, 189, 248, 0.25);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .qmp-crate-header {
        font-size: 10.5px;
        color: #bae6fd;
        font-weight: 600;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .qmp-crate-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 4px 6px;
        border-radius: 6px;
        border: none;
        background: rgba(15, 23, 42, 0.45);
        color: #e2e8f0;
        font-size: 11px;
        cursor: pointer;
        text-align: left;
        width: 100%;
        transition: background 0.12s ease;
      }
      .qmp-crate-item:hover {
        background: rgba(56, 189, 248, 0.2);
      }
      .qmp-crate-name {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .qmp-crate-rel {
        flex-shrink: 0;
        font-size: 10px;
        font-weight: 600;
        color: #6ee7b7;
      }
      .qmp-like-btn {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.05);
        color: #94a3b8;
        cursor: pointer;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.12s ease, background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
      }
      .qmp-like-btn:hover {
        transform: scale(1.06);
        background: rgba(255, 255, 255, 0.11);
        color: #f8fafc;
      }
      .qmp-like-btn.liked {
        background: rgba(34, 197, 94, 0.18);
        border-color: rgba(34, 197, 94, 0.55);
        color: #4ade80;
      }
      .qmp-toast {
        margin-top: 8px;
        padding: 5px 9px;
        border-radius: 7px;
        background: rgba(34, 197, 94, 0.14);
        border: 1px solid rgba(34, 197, 94, 0.28);
        color: #86efac;
        font-size: 11.5px;
        text-align: center;
      }

      .qmp-controls {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-top: 12px;
      }
      .qmp-play-btn {
        width: 34px;
        height: 34px;
        border: none;
        border-radius: 50%;
        background: #38bdf8;
        color: #0b1120;
        cursor: pointer;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.12s ease, background 0.15s ease;
      }
      .qmp-play-btn:hover {
        transform: scale(1.06);
        background: #7dd3fc;
      }
      .qmp-progress-wrap {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .qmp-progress-wrap .qmp-wf-wrap {
        width: 100%;
      }
      .qmp-progress-bar {
        position: relative;
        height: 6px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.14);
        cursor: pointer;
        overflow: hidden;
      }
      .qmp-progress-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #38bdf8, #818cf8);
        transition: width 0.12s linear;
      }
      .qmp-time-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 10.5px;
        color: #94a3b8;
        font-variant-numeric: tabular-nums;
      }
      .qmp-vol-wrap {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .qmp-vol {
        width: 52px;
        height: 4px;
        accent-color: #38bdf8;
        cursor: pointer;
      }

      .qmp-pitch-bar {
        margin-top: 9px;
        padding: 7px 8px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.035);
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .qmp-pitch-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .qmp-skip-group,
      .qmp-pitch-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .qmp-mini-btn {
        height: 22px;
        padding: 0 7px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.11);
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
      }
      .qmp-mini-btn:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #f8fafc;
      }
      .qmp-mini-btn.keylock.active {
        background: rgba(16, 185, 129, 0.18);
        border-color: rgba(16, 185, 129, 0.45);
        color: #6ee7b7;
      }
      .qmp-mini-btn.reset.changed {
        background: rgba(56, 189, 248, 0.16);
        border-color: rgba(56, 189, 248, 0.4);
        color: #7dd3fc;
      }
      .qmp-target-bpm {
        width: 68px;
        height: 22px;
        padding: 0 6px;
        border-radius: 6px;
        border: 1px solid rgba(129, 140, 248, 0.32);
        background: rgba(15, 23, 42, 0.55);
        color: #e2e8f0;
        font-size: 10.5px;
        font-weight: 600;
        text-align: center;
        outline: none;
        font-variant-numeric: tabular-nums;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .qmp-target-bpm::placeholder {
        color: #64748b;
        font-weight: 500;
      }
      .qmp-target-bpm:focus {
        border-color: #818cf8;
        background: rgba(15, 23, 42, 0.85);
      }
      .qmp-pitch-bottom {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .qmp-pitch-label {
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: #94a3b8;
        flex-shrink: 0;
      }
      .qmp-pitch-slider {
        flex: 1;
        min-width: 0;
        height: 4px;
        accent-color: #818cf8;
        cursor: pointer;
      }
      .qmp-pitch-readout {
        font-size: 10.5px;
        font-weight: 600;
        color: #e2e8f0;
        white-space: nowrap;
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
      }
      .qmp-pitch-eff-bpm {
        color: #a5b4fc;
        font-weight: 600;
      }
      .qmp-transpose-row {
        display: flex;
        align-items: center;
        gap: 6px;
        padding-top: 5px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .qmp-transpose-controls {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .qmp-transpose-step {
        min-width: 26px;
        padding: 0 6px;
      }
      .qmp-transpose-readout {
        flex: 1;
        min-width: 0;
        height: 22px;
        padding: 0 7px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.09);
        background: rgba(15, 23, 42, 0.48);
        color: #94a3b8;
        font-size: 10.5px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-variant-numeric: tabular-nums;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
      }
      .qmp-transpose-readout.shifted {
        background: rgba(16, 185, 129, 0.15);
        border-color: rgba(16, 185, 129, 0.4);
        color: #6ee7b7;
      }
      .qmp-mini-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .qmp-mini-btn:disabled:hover {
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
      }

      .qmp-error {
        margin-top: 8px;
        padding: 6px 8px;
        border-radius: 7px;
        background: rgba(239, 68, 68, 0.14);
        color: #fca5a5;
        font-size: 11.5px;
      }

      .qmp-list {
        margin-top: 11px;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        max-height: 140px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .qmp-list::-webkit-scrollbar {
        width: 4px;
      }
      .qmp-list::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.18);
        border-radius: 4px;
      }
      .qmp-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 7px;
        border-radius: 8px;
        cursor: pointer;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        width: 100%;
        transition: background 0.12s ease;
      }
      .qmp-item:hover {
        background: rgba(255, 255, 255, 0.07);
      }
      .qmp-item.active {
        background: rgba(56, 189, 248, 0.15);
      }
      .qmp-item-idx {
        width: 16px;
        font-size: 11px;
        color: #64748b;
        text-align: center;
        flex-shrink: 0;
      }
      .qmp-item.active .qmp-item-idx {
        color: #38bdf8;
      }
      .qmp-item-text {
        flex: 1;
        min-width: 0;
      }
      .qmp-item-title {
        font-size: 12px;
        font-weight: 500;
        color: #e2e8f0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .qmp-item-sub {
        font-size: 11px;
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .qmp-footer {
        padding: 10px 12px 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(0, 0, 0, 0.18);
      }
      .qmp-footer-label {
        font-size: 10.5px;
        color: #64748b;
        margin-bottom: 7px;
      }
      .qmp-platforms {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 6px;
      }
      .qmp-plat-group {
        display: flex;
        align-items: stretch;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.04);
        overflow: hidden;
        transition: border-color 0.15s ease;
      }
      .qmp-plat-group:hover:not(.disabled) {
        border-color: var(--plat-color);
      }
      .qmp-plat-group.disabled {
        opacity: 0.3;
      }
      .qmp-plat-btn {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 7px 8px;
        border: none;
        background: transparent;
        color: #e2e8f0;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        text-decoration: none;
        transition: background 0.15s ease;
      }
      .qmp-plat-btn span:last-child {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .qmp-plat-btn:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.09);
      }
      .qmp-plat-btn:disabled {
        cursor: not-allowed;
      }
      .qmp-plat-icon {
        color: var(--plat-color);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .qmp-plat-copy {
        width: 30px;
        border: none;
        border-left: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.02);
        color: #94a3b8;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: background 0.15s ease, color 0.15s ease;
      }
      .qmp-plat-copy:hover:not(:disabled) {
        background: rgba(56, 189, 248, 0.18);
        color: #7dd3fc;
      }
      .qmp-plat-copy.copied {
        background: rgba(34, 197, 94, 0.22);
        color: #4ade80;
      }
      .qmp-plat-copy:disabled {
        opacity: 0.3;
        cursor: not-allowed;
        pointer-events: none;
      }
    `;
    shadowRoot.appendChild(style);

    triggerBtn = document.createElement('button');
    triggerBtn.className = 'qmp-trigger';
    updateTriggerLabel();
    triggerBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    triggerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (currentSelectionText) {
        openPreviewCard(currentSelectionText, lastRect);
      }
    });
    shadowRoot.appendChild(triggerBtn);

    cardEl = document.createElement('div');
    cardEl.className = 'qmp-card';
    cardEl.addEventListener('mousedown', (e) => e.stopPropagation());
    shadowRoot.appendChild(cardEl);
  }

  function clampPosition(left, top, width, height) {
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = Math.max(pad, Math.min(left, vw - width - pad));
    const y = Math.max(pad, Math.min(top, vh - height - pad));
    return { x, y };
  }

  function showTrigger(rect) {
    ensureHost();
    const { x, y } = clampPosition(rect.right - 30, rect.top - 38, 76, 30);
    const finalY = rect.top < 46 ? Math.min(window.innerHeight - 42, rect.bottom + 8) : y;
    triggerBtn.style.left = `${x}px`;
    triggerBtn.style.top = `${finalY}px`;
    triggerBtn.style.display = 'flex';
  }

  function hideTrigger() {
    if (triggerBtn) triggerBtn.style.display = 'none';
  }

  function closeCard() {
    if (cardEl) cardEl.style.display = 'none';
    activeTrack = null;
    audioState.transpose = 0;
    safeSendMessage({ type: 'AUDIO_CONTROL', action: 'STOP' });
  }

  function playTrack(track) {
    if (!track || !track.previewUrl) return;
    activeTrack = track;
    errorMsg = '';
    targetBpmInputValue = '';
    audioState = {
      ...audioState,
      trackId: track.id,
      paused: false,
      ended: false,
      currentTime: 0
    };
    renderCard();
    resolveLinksForTrack(track);
    analyzeTrackAudio(track);

    safeSendMessage({
      type: 'AUDIO_CONTROL',
      action: 'PLAY',
      payload: {
        url: track.previewUrl,
        trackId: track.id,
        volume: audioState.volume,
        playbackRate: audioState.playbackRate,
        preservesPitch: audioState.preservesPitch
      }
    });
  }

  function renderCard() {
    if (!cardEl) return;

    const searchTarget = activeTrack
      ? `${activeTrack.title} ${activeTrack.artist}`
      : currentQuery;
    const platforms = getPlatformUrls(searchTarget, getDirectLinksFor(activeTrack));

    let bodyHtml = '';

    if (isLoading) {
      bodyHtml = `
        <div class="qmp-loading">
          <div class="qmp-bars"><span></span><span></span><span></span></div>
          <span>${escapeHtml(tr('searching', '正在搜索试听片段…', 'Searching previews…'))}</span>
        </div>
      `;
    } else if (tracks.length === 0) {
      const noPreviewMsg = getCurrentLang() === 'en'
        ? `No 30s preview found<br/>Search "${escapeHtml(currentQuery)}" on the platforms below`
        : `暂未匹配到 30 秒试听片段<br/>可直接前往下方平台搜索「${escapeHtml(currentQuery)}」`;
      const reloadBtnHtml = `<button class="qmp-reload-btn" id="qmp-reload-page-btn" type="button">${escapeHtml(tr('refreshPage', '刷新网页', 'Refresh Page'))}</button>`;
      const refreshTipHtml = getCurrentLang() === 'en'
        ? `If search fails or timed out, try ${reloadBtnHtml} and retry`
        : `若搜索不到或长时间未操作，请尝试 ${reloadBtnHtml} 后重试`;
      bodyHtml = `
        <div class="qmp-empty">
          ${errorMsg
            ? `<div class="qmp-error" style="margin-top:0;margin-bottom:8px;">${escapeHtml(errorMsg)}</div>`
            : noPreviewMsg
          }
          <div class="qmp-empty-tip">${refreshTipHtml}</div>
        </div>
      `;
    } else {
      const hero = activeTrack || tracks[0];
      const liked = isTrackLiked(hero.id);
      const heroListenUrl = (hero.externalUrl || '').trim();
      const hasHeroUrl = /^https:\/\//i.test(heroListenUrl) && !/\/search(\b|[/?#])/i.test(heroListenUrl);
      const heroAnalysis = getAnalysisFor(hero);
      const isAnalyzingHero = analyzingTrackIds.has(hero.id);
      const crateMatches = !isAnalyzingHero && heroAnalysis ? getCrateMatchesFor(hero) : [];
      const isPlaying = audioState.trackId === hero.id && !audioState.paused && !audioState.ended;
      const ratio = audioState.trackId === hero.id && audioState.duration > 0
        ? Math.max(0, Math.min(1, audioState.currentTime / audioState.duration))
        : 0;
      const pct = ratio * 100;
      const curTime = audioState.trackId === hero.id ? audioState.currentTime : 0;
      const durTime = audioState.trackId === hero.id ? audioState.duration : 30;
      const hasWaveform = Boolean(
        heroAnalysis &&
        Array.isArray(heroAnalysis.waveform) &&
        heroAnalysis.waveform.length > 0 &&
        window.QmpWaveformUI &&
        typeof window.QmpWaveformUI.renderWaveformHtml === 'function'
      );

      const listHtml = tracks.length > 1
        ? `
          <div class="qmp-list">
            ${tracks.map((t, i) => `
              <button class="qmp-item ${t.id === hero.id ? 'active' : ''}" data-track-idx="${i}">
                <span class="qmp-item-idx">${t.id === hero.id && isPlaying ? '♪' : i + 1}</span>
                <div class="qmp-item-text">
                  <div class="qmp-item-title">${escapeHtml(t.title)}</div>
                  <div class="qmp-item-sub">${escapeHtml(t.artist)}${t.album ? ' · ' + escapeHtml(t.album) : ''}</div>
                </div>
              </button>
            `).join('')}
          </div>
        `
        : '';

      const heroOpenTitle = hasHeroUrl
        ? tr('', '打开 {source}', 'Open {source}', { source: hero.source })
        : tr('noDirectLink', '暂无直达链接', 'No direct link');
      const heroCopyTitle = hasHeroUrl
        ? tr('', '复制 {source} 链接', 'Copy {source} link', { source: hero.source })
        : tr('', '暂无可复制链接', 'No link to copy');
      const fuzzyTitle = tr('', '自动模糊匹配关键词：{query}', 'Auto fuzzy matched: {query}', { query: matchedQuery });
      const likeTitle = liked
        ? tr('likeRemove', '已添加试听链接（点击取消）', 'Saved to Crate (click to remove)')
        : tr('likeAdd', '点赞并添加试听链接', 'Like & save preview link');
      const crateMatchCountLabel = tr('crateMatchesCount', '匹配收藏 {n} 首', 'Crate Matches ({n})', { n: crateMatches.length });
      const crateHeaderCount = getCurrentLang() === 'en'
        ? `${crateMatches.length} ${crateMatches.length === 1 ? 'track' : 'tracks'}`
        : `${crateMatches.length} 首`;

      const progressControlHtml = hasWaveform
        ? window.QmpWaveformUI.renderWaveformHtml(heroAnalysis.waveform, heroAnalysis.waveformLow, ratio, {
            id: 'qmp-waveform',
            height: 32,
            trackId: hero.id,
            interactive: true,
            title: tr('', '点击波形跳转播放进度', 'Click waveform to seek')
          })
        : `
          <div class="qmp-progress-bar" id="qmp-progress-bar">
            <div class="qmp-progress-fill" id="qmp-progress-fill" style="width:${pct.toFixed(1)}%"></div>
          </div>
        `;

      bodyHtml = `
        <div class="qmp-hero">
          <div class="qmp-cover">
            ${hero.artwork
              ? `<img src="${escapeHtml(hero.artwork)}" alt="" referrerpolicy="no-referrer" />`
              : `<span>♪</span>`
            }
          </div>
          <div class="qmp-meta">
            <div class="qmp-title" title="${escapeHtml(hero.title)}">${escapeHtml(hero.title)}</div>
            <div class="qmp-artist" title="${escapeHtml(hero.artist)}">${escapeHtml(hero.artist)}</div>
            <div class="qmp-source-row">
              <div class="qmp-source-pill ${hasHeroUrl ? '' : 'disabled'}">
                <button class="qmp-badge" data-open-url="${escapeHtml(heroListenUrl)}" ${hasHeroUrl ? '' : 'disabled'} title="${escapeHtml(heroOpenTitle)}">${escapeHtml(hero.source)}</button>
                <button class="qmp-badge-copy" data-copy-url="${escapeHtml(heroListenUrl)}" ${hasHeroUrl ? '' : 'disabled'} title="${escapeHtml(heroCopyTitle)}">${COPY_SVG}</button>
              </div>
              ${isFuzzyMatch && matchedQuery ? `<span class="qmp-badge-fuzzy" title="${escapeHtml(fuzzyTitle)}">${escapeHtml(tr('fuzzyMatch', '模糊匹配', 'Fuzzy'))}</span>` : ''}
            </div>
          </div>
          <button class="qmp-like-btn ${liked ? 'liked' : ''}" id="qmp-like-btn" title="${escapeHtml(likeTitle)}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>
          </button>
        </div>

        ${(isAnalyzingHero || heroAnalysis)
          ? `
            <div class="qmp-dj-row">
              ${isAnalyzingHero
                ? `<span class="qmp-dj-pill loading">${escapeHtml(tr('analyzingAudio', '分析 BPM / 调性 / 能量…', 'Analyzing BPM / Key / Energy…'))}</span>`
                : `
                  ${heroAnalysis?.bpm ? `<span class="qmp-dj-pill bpm" title="${escapeHtml(tr('', '本地音频估算速度', 'Locally estimated tempo'))}">⚡ ${heroAnalysis.bpm} BPM</span>` : ''}
                  ${heroAnalysis?.key ? `<span class="qmp-dj-pill key" title="${escapeHtml(tr('', 'Camelot 调性码 {camelot}（适合 DJ 谐波混音）', 'Camelot Key {camelot} (harmonic DJ mixing)', { camelot: heroAnalysis.camelot || '' }))}">🎹 ${escapeHtml(heroAnalysis.camelot || '')} · ${escapeHtml(heroAnalysis.key)}</span>` : ''}
                  ${heroAnalysis?.energy ? `<span class="qmp-dj-pill energy" title="${escapeHtml(tr('', '根据试听音频自动估算能量等级 ({energy}/5)', 'Estimated energy level ({energy}/5)', { energy: heroAnalysis.energy }))}">🔥 E${heroAnalysis.energy}</span>` : ''}
                  ${Array.isArray(heroAnalysis?.suggestedTags) ? heroAnalysis.suggestedTags.map((tg) => `<span class="qmp-dj-pill style-tag" title="${escapeHtml(tr('', '自动识别风格标签', 'Auto-detected style tag'))}">#${escapeHtml(tg)}</span>`).join('') : ''}
                  ${crateMatches.length > 0
                    ? `<button class="qmp-dj-pill crate-btn ${showCrateMatches ? 'active' : ''}" id="qmp-crate-toggle" title="${escapeHtml(tr('', '点击展开收藏中可谐波混音的歌曲', 'Show harmonically compatible tracks in your Crate'))}">🎯 ${escapeHtml(crateMatchCountLabel)}</button>`
                    : ''
                  }
                `
              }
            </div>
            ${showCrateMatches && crateMatches.length > 0
              ? `
                <div class="qmp-crate-box">
                  <div class="qmp-crate-header">
                    <span>${escapeHtml(tr('crateMatchesTitle', '可谐波混音的收藏曲目（点一下试听对比）', 'Harmonic matches in your crates'))}</span>
                    <span>${escapeHtml(crateHeaderCount)}</span>
                  </div>
                  ${crateMatches.slice(0, 4).map((m, idx) => `
                    <button class="qmp-crate-item" data-crate-idx="${idx}" title="${escapeHtml(m.track.title)} - ${escapeHtml(m.track.artist)}">
                      <span class="qmp-crate-name">${audioState.trackId === m.track.id && !audioState.paused ? '♪ ' : ''}${escapeHtml(m.track.title)} · ${escapeHtml(m.track.artist)}</span>
                      <span class="qmp-crate-rel">${escapeHtml(formatKeyRelationShort(m.eval.keyMatch))} ${escapeHtml(m.track.analysis?.camelot || '')}${m.track.analysis?.bpm ? ` · ${m.track.analysis.bpm}` : ''}</span>
                    </button>
                  `).join('')}
                </div>
              `
              : ''
            }
          `
          : ''
        }

        <div class="qmp-controls">
          <button class="qmp-play-btn" id="qmp-play-toggle" title="${escapeHtml(isPlaying ? tr('pause', '暂停', 'Pause') : tr('play', '播放', 'Play'))}">
            ${isPlaying
              ? `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`
              : `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>`
            }
          </button>
          <div class="qmp-progress-wrap">
            ${progressControlHtml}
            <div class="qmp-time-row">
              <span id="qmp-time-text">${formatTime(curTime)} / ${formatTime(durTime)}</span>
              <div class="qmp-vol-wrap">
                <span>🔊</span>
                <input class="qmp-vol" id="qmp-vol-slider" type="range" min="0" max="1" step="0.05" value="${audioState.volume}" />
              </div>
            </div>
          </div>
        </div>

        <div class="qmp-pitch-bar">
          <div class="qmp-pitch-top">
            <div class="qmp-skip-group">
              <button class="qmp-mini-btn" id="qmp-skip-back" type="button" title="${escapeHtml(tr('skipBack', '快退 5 秒', 'Back 5s', { n: 5 }))}">-5s</button>
              <button class="qmp-mini-btn" id="qmp-skip-fwd" type="button" title="${escapeHtml(tr('skipFwd', '快进 5 秒', 'Fwd 5s', { n: 5 }))}">+5s</button>
            </div>
            ${heroAnalysis?.bpm
              ? `<input class="qmp-target-bpm" id="qmp-target-bpm" type="text" inputmode="decimal" value="${escapeHtml(targetBpmInputValue)}" placeholder="${escapeHtml(tr('targetBpm', '目标BPM', 'Target BPM'))}" title="${escapeHtml(tr('', '输入目标 BPM 立即对速 (±12%)', 'Enter target BPM to sync (±12%)'))}" />`
              : ''
            }
            <div class="qmp-pitch-actions">
              <button class="qmp-mini-btn keylock ${audioState.preservesPitch ? 'active' : ''}" id="qmp-keylock-btn" type="button" title="${escapeHtml(tr('', 'Key Lock（变速不变调）', 'Key Lock (preserve pitch)'))}">${escapeHtml(tr('keyLock', 'Key Lock', 'Key Lock'))}</button>
              <button class="qmp-mini-btn reset ${Math.abs(audioState.playbackRate - 1) > 0.0005 ? 'changed' : ''}" id="qmp-pitch-reset" type="button" title="${escapeHtml(tr('', '重置 Pitch 至 0%', 'Reset pitch to 0%'))}">0%</button>
            </div>
          </div>
          <div class="qmp-pitch-bottom">
            <span class="qmp-pitch-label">${escapeHtml(tr('pitch', 'Pitch', 'Pitch'))}</span>
            <input class="qmp-pitch-slider" id="qmp-pitch-slider" type="range" min="-8" max="8" step="0.5" value="${Math.max(-8, Math.min(8, (audioState.playbackRate - 1) * 100)).toFixed(1)}" title="${escapeHtml(tr('', '微调播放速度 (-8% ~ +8%)', 'Adjust playback speed (-8% to +8%)'))}" />
            <span class="qmp-pitch-readout" id="qmp-pitch-readout">${formatPitchPct(audioState.playbackRate)}${heroAnalysis?.bpm ? ` <span class="qmp-pitch-eff-bpm">${formatEffectiveBpm(heroAnalysis.bpm, audioState.playbackRate)}</span>` : ''}</span>
          </div>
          <div class="qmp-transpose-row">
            <span class="qmp-pitch-label">${escapeHtml(tr('transpose', '转调', 'Key'))}</span>
            <div class="qmp-transpose-controls">
              <button class="qmp-mini-btn qmp-transpose-step" id="qmp-transpose-down" type="button" ${clampTranspose(audioState.transpose) <= -6 ? 'disabled' : ''} title="${escapeHtml(tr('', '降 1 个半音 (-1)', 'Transpose down 1 semitone (-1)'))}">-1</button>
              <span class="qmp-transpose-readout ${clampTranspose(audioState.transpose) !== 0 ? 'shifted' : ''}" id="qmp-transpose-readout" title="${escapeHtml(tr('', '实时转调状态（保持原速）', 'Live transposition (tempo preserved)'))}">${escapeHtml(formatTransposeReadout(audioState.transpose, heroAnalysis))}</span>
              <button class="qmp-mini-btn qmp-transpose-step" id="qmp-transpose-up" type="button" ${clampTranspose(audioState.transpose) >= 6 ? 'disabled' : ''} title="${escapeHtml(tr('', '升 1 个半音 (+1)', 'Transpose up 1 semitone (+1)'))}">+1</button>
            </div>
            <button class="qmp-mini-btn reset ${clampTranspose(audioState.transpose) !== 0 ? 'changed' : ''}" id="qmp-transpose-reset" type="button" ${clampTranspose(audioState.transpose) === 0 ? 'disabled' : ''} title="${escapeHtml(tr('', '恢复原调', 'Reset to original key'))}">${escapeHtml(tr('reset', '复位', 'Reset'))}</button>
          </div>
        </div>

        ${toastMsg ? `<div class="qmp-toast">${escapeHtml(toastMsg)}</div>` : ''}
        ${errorMsg ? `<div class="qmp-error">${escapeHtml(errorMsg)}</div>` : ''}
        ${listHtml}
      `;
    }

    cardEl.innerHTML = `
      <div class="qmp-header">
        <form class="qmp-search-form" id="qmp-search-form">
          <input class="qmp-search-input" id="qmp-search-input" type="text" value="${escapeHtml(currentQuery)}" placeholder="${escapeHtml(tr('searchPlaceholder', '输入歌名 + 歌手回车搜索', 'Track + artist, press Enter…'))}" />
          <button class="qmp-search-submit" type="submit" title="${escapeHtml(tr('', '重新搜索', 'Search again'))}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
          </button>
        </form>
        <button class="qmp-close" id="qmp-close-btn" title="${escapeHtml(tr('close', '关闭', 'Close'))} (Esc)">×</button>
      </div>
      <div class="qmp-body">${bodyHtml}</div>
      <div class="qmp-footer">
        <div class="qmp-footer-label">${escapeHtml(tr('listenOnPlatforms', '前往平台搜索完整版', 'Listen to full track on'))}</div>
        <div class="qmp-platforms">
          ${platforms.map((p) => {
            const hasOpen = Boolean(p.openUrl);
            const hasDirect = Boolean(p.directUrl);
            const platName = getLocalizedPlatformName(p);
            const openTitle = hasDirect
              ? `${platName} · ${tr('openDirectLink', '直达单曲页', 'Open direct track page')}`
              : (hasOpen
                ? `${platName} · ${tr('openSearchLink', '去平台搜索该曲目', 'Search track on platform')}`
                : tr('noDirectLink', '暂无直达链接', 'No direct link'));
            const copyTitle = hasDirect
              ? tr('', '复制 {platform} 歌曲链接', 'Copy {platform} track link', { platform: platName })
              : tr('noDirectLink', '未找到具体歌曲链接（搜索链接不可复制）', 'No direct track link found (search links cannot be copied)');
            return `
              <div class="qmp-plat-group ${hasOpen ? '' : 'disabled'}" style="--plat-color:${p.color}">
                <button class="qmp-plat-btn" data-open-url="${escapeHtml(p.openUrl)}" ${hasOpen ? '' : 'disabled'} title="${escapeHtml(openTitle)}">
                  <span class="qmp-plat-icon">${p.icon}</span>
                  <span>${escapeHtml(platName)}</span>
                </button>
                <button class="qmp-plat-copy" data-copy-url="${escapeHtml(p.directUrl)}" ${hasDirect ? '' : 'disabled'} title="${escapeHtml(copyTitle)}">${COPY_SVG}</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    // Bind events
    const closeBtn = cardEl.querySelector('#qmp-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeCard);

    const reloadPageBtn = cardEl.querySelector('#qmp-reload-page-btn');
    if (reloadPageBtn) {
      reloadPageBtn.addEventListener('click', () => {
        window.location.reload();
      });
    }

    const searchForm = cardEl.querySelector('#qmp-search-form');
    const searchInput = cardEl.querySelector('#qmp-search-input');
    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q) runSearch(q);
      });
    }

    const likeBtn = cardEl.querySelector('#qmp-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', () => {
        const hero = activeTrack || tracks[0];
        if (hero) toggleLikeTrack(hero);
      });
    }

    const crateToggle = cardEl.querySelector('#qmp-crate-toggle');
    if (crateToggle) {
      crateToggle.addEventListener('click', () => {
        showCrateMatches = !showCrateMatches;
        renderCard();
      });
    }

    cardEl.querySelectorAll('.qmp-crate-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hero = activeTrack || tracks[0];
        const matches = hero ? getCrateMatchesFor(hero) : [];
        const m = matches[Number(btn.getAttribute('data-crate-idx'))];
        if (m?.track?.previewUrl) {
          audioState = {
            ...audioState,
            trackId: m.track.id,
            paused: false,
            ended: false,
            currentTime: 0
          };
          renderCard();
          safeSendMessage({
            type: 'AUDIO_CONTROL',
            action: 'PLAY',
            payload: {
              url: m.track.previewUrl,
              trackId: m.track.id,
              volume: audioState.volume,
              playbackRate: audioState.playbackRate,
              preservesPitch: audioState.preservesPitch
            }
          });
        }
      });
    });

    const playToggle = cardEl.querySelector('#qmp-play-toggle');
    if (playToggle) {
      playToggle.addEventListener('click', () => {
        const hero = activeTrack || tracks[0];
        if (!hero) return;
        if (audioState.trackId !== hero.id) {
          playTrack(hero);
        } else {
          safeSendMessage({ type: 'AUDIO_CONTROL', action: 'TOGGLE' });
        }
      });
    }

    const wfEl = cardEl.querySelector('#qmp-waveform') || cardEl.querySelector('.qmp-wf-wrap');
    if (wfEl && window.QmpWaveformUI && typeof window.QmpWaveformUI.bindWaveformSeek === 'function') {
      window.QmpWaveformUI.bindWaveformSeek(wfEl, (ratio) => {
        safeSendMessage({
          type: 'AUDIO_CONTROL',
          action: 'SEEK',
          payload: { ratio }
        });
      });
    } else {
      const progressBar = cardEl.querySelector('#qmp-progress-bar');
      if (progressBar) {
        progressBar.addEventListener('click', (e) => {
          const rect = progressBar.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          safeSendMessage({
            type: 'AUDIO_CONTROL',
            action: 'SEEK',
            payload: { ratio }
          });
        });
      }
    }

    const volSlider = cardEl.querySelector('#qmp-vol-slider');
    if (volSlider) {
      volSlider.addEventListener('input', (e) => {
        const vol = parseFloat(e.target.value);
        audioState.volume = vol;
        safeStorageSet('sync', { volume: vol });
        safeSendMessage({
          type: 'AUDIO_CONTROL',
          action: 'SET_VOLUME',
          payload: { volume: vol }
        });
      });
    }

    const skipBackBtn = cardEl.querySelector('#qmp-skip-back');
    if (skipBackBtn) {
      skipBackBtn.addEventListener('click', () => {
        safeSendMessage({
          type: 'AUDIO_CONTROL',
          action: 'SKIP',
          payload: { deltaSec: -5 }
        });
      });
    }

    const skipFwdBtn = cardEl.querySelector('#qmp-skip-fwd');
    if (skipFwdBtn) {
      skipFwdBtn.addEventListener('click', () => {
        safeSendMessage({
          type: 'AUDIO_CONTROL',
          action: 'SKIP',
          payload: { deltaSec: 5 }
        });
      });
    }

    const pitchSlider = cardEl.querySelector('#qmp-pitch-slider');
    if (pitchSlider) {
      pitchSlider.addEventListener('input', (e) => {
        const pct = parseFloat(e.target.value);
        if (!Number.isFinite(pct)) return;
        targetBpmInputValue = '';
        const targetInput = cardEl.querySelector('#qmp-target-bpm');
        if (targetInput) targetInput.value = '';
        applyPlaybackRate(1 + pct / 100);
      });
    }

    const targetBpmInput = cardEl.querySelector('#qmp-target-bpm');
    if (targetBpmInput) {
      const applyTargetBpm = (val, strictRange) => {
        const hero = activeTrack || tracks[0];
        const baseBpm = Number(getAnalysisFor(hero)?.bpm);
        const target = parseFloat(val);
        if (!Number.isFinite(baseBpm) || baseBpm <= 0 || !Number.isFinite(target) || target <= 0) return;
        if (strictRange && (target < 40 || target > 240)) return;
        const rate = Math.max(0.88, Math.min(1.12, target / baseBpm));
        applyPlaybackRate(rate);
      };
      targetBpmInput.addEventListener('input', (e) => {
        targetBpmInputValue = e.target.value;
        applyTargetBpm(e.target.value, true);
      });
      targetBpmInput.addEventListener('change', (e) => {
        targetBpmInputValue = e.target.value;
        applyTargetBpm(e.target.value, false);
      });
      targetBpmInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          targetBpmInputValue = e.target.value;
          applyTargetBpm(e.target.value, false);
        }
      });
    }

    const keylockBtn = cardEl.querySelector('#qmp-keylock-btn');
    if (keylockBtn) {
      keylockBtn.addEventListener('click', () => {
        applyPlaybackRate(audioState.playbackRate, !audioState.preservesPitch);
      });
    }

    const pitchResetBtn = cardEl.querySelector('#qmp-pitch-reset');
    if (pitchResetBtn) {
      pitchResetBtn.addEventListener('click', () => {
        targetBpmInputValue = '';
        const targetInput = cardEl.querySelector('#qmp-target-bpm');
        if (targetInput) targetInput.value = '';
        applyPlaybackRate(1.0);
      });
    }

    const transposeDownBtn = cardEl.querySelector('#qmp-transpose-down');
    if (transposeDownBtn) {
      transposeDownBtn.addEventListener('click', () => {
        applyTranspose(clampTranspose(audioState.transpose) - 1);
      });
    }

    const transposeUpBtn = cardEl.querySelector('#qmp-transpose-up');
    if (transposeUpBtn) {
      transposeUpBtn.addEventListener('click', () => {
        applyTranspose(clampTranspose(audioState.transpose) + 1);
      });
    }

    const transposeResetBtn = cardEl.querySelector('#qmp-transpose-reset');
    if (transposeResetBtn) {
      transposeResetBtn.addEventListener('click', () => {
        if (clampTranspose(audioState.transpose) !== 0) {
          applyTranspose(0);
        }
      });
    }

    cardEl.querySelectorAll('.qmp-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-track-idx'));
        if (tracks[idx]) playTrack(tracks[idx]);
      });
    });

    cardEl.querySelectorAll('[data-open-url]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (btn.disabled) return;
        const url = btn.getAttribute('data-open-url');
        if (!url) return;
        const res = await safeSendMessage({ type: 'OPEN_PLATFORM_URL', url });
        if (!res) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
    });

    cardEl.querySelectorAll('[data-copy-url]').forEach((btn) => {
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

  function updatePitchUiOnly() {
    if (!cardEl || cardEl.style.display === 'none') return;
    const hero = activeTrack || tracks[0];
    const heroAnalysis = getAnalysisFor(hero);
    const rate = Number.isFinite(audioState.playbackRate) ? audioState.playbackRate : 1.0;

    const slider = cardEl.querySelector('#qmp-pitch-slider');
    if (slider && shadowRoot && shadowRoot.activeElement !== slider) {
      slider.value = Math.max(-8, Math.min(8, (rate - 1) * 100)).toFixed(1);
    }

    const readout = cardEl.querySelector('#qmp-pitch-readout');
    if (readout) {
      readout.innerHTML = `${formatPitchPct(rate)}${heroAnalysis?.bpm ? ` <span class="qmp-pitch-eff-bpm">${formatEffectiveBpm(heroAnalysis.bpm, rate)}</span>` : ''}`;
    }

    const keylockBtn = cardEl.querySelector('#qmp-keylock-btn');
    if (keylockBtn) {
      keylockBtn.classList.toggle('active', Boolean(audioState.preservesPitch));
    }

    const resetBtn = cardEl.querySelector('#qmp-pitch-reset');
    if (resetBtn) {
      resetBtn.classList.toggle('changed', Math.abs(rate - 1) > 0.0005);
    }

    const semi = clampTranspose(audioState.transpose);
    const transposeReadout = cardEl.querySelector('#qmp-transpose-readout');
    if (transposeReadout) {
      transposeReadout.textContent = formatTransposeReadout(semi, heroAnalysis);
      transposeReadout.classList.toggle('shifted', semi !== 0);
    }

    const transposeDown = cardEl.querySelector('#qmp-transpose-down');
    if (transposeDown) {
      transposeDown.disabled = semi <= -6;
    }

    const transposeUp = cardEl.querySelector('#qmp-transpose-up');
    if (transposeUp) {
      transposeUp.disabled = semi >= 6;
    }

    const transposeReset = cardEl.querySelector('#qmp-transpose-reset');
    if (transposeReset) {
      transposeReset.disabled = semi === 0;
      transposeReset.classList.toggle('changed', semi !== 0);
    }
  }

  function updateProgressOnly() {
    if (!cardEl || cardEl.style.display === 'none') return;
    const hero = activeTrack || tracks[0];
    if (!hero || audioState.trackId !== hero.id) return;
    const ratio = audioState.duration > 0
      ? Math.max(0, Math.min(1, audioState.currentTime / audioState.duration))
      : 0;

    const wfEl = cardEl.querySelector('#qmp-waveform') || cardEl.querySelector('.qmp-wf-wrap');
    if (wfEl && window.QmpWaveformUI && typeof window.QmpWaveformUI.updateWaveformProgress === 'function') {
      window.QmpWaveformUI.updateWaveformProgress(wfEl, ratio);
    } else {
      const fill = cardEl.querySelector('#qmp-progress-fill');
      if (fill) {
        fill.style.width = `${(ratio * 100).toFixed(1)}%`;
      }
    }

    const timeText = cardEl.querySelector('#qmp-time-text');
    if (timeText) {
      timeText.textContent = `${formatTime(audioState.currentTime)} / ${formatTime(audioState.duration)}`;
    }
  }

  async function runSearch(query) {
    currentQuery = query.trim();
    isLoading = true;
    errorMsg = '';
    matchedQuery = '';
    isFuzzyMatch = false;
    showCrateMatches = false;
    targetBpmInputValue = '';
    audioState.transpose = 0;
    tracks = [];
    activeTrack = null;
    safeSendMessage({ type: 'AUDIO_CONTROL', action: 'STOP' });
    renderCard();

    try {
      if (!isRuntimeValid()) {
        isLoading = false;
        errorMsg = tr('', '扩展已重载，请刷新当前页面或右键重试', 'Extension reloaded. Refresh this page or retry from the context menu.');
        renderCard();
        return;
      }
      const res = await safeSendMessage({
        type: 'SEARCH_TRACKS',
        query: currentQuery
      }, 2);
      isLoading = false;
      if (res?.ok) {
        tracks = res.tracks || [];
        matchedQuery = res.matchedQuery || '';
        isFuzzyMatch = Boolean(res.isFuzzyMatch);
        if (tracks.length > 0) {
          activeTrack = tracks[0];
          resolveLinksForTrack(tracks[0]);
          analyzeTrackAudio(tracks[0]);
          if (settings.autoPlay) {
            playTrack(tracks[0]);
            return;
          }
        }
      } else {
        errorMsg = res?.error || tr('', '后台服务唤醒超时，请再点一次重试', 'Background service timed out. Please retry.');
      }
    } catch {
      isLoading = false;
      errorMsg = tr('', '无法连接到扩展后台，请再试一次或刷新页面', 'Cannot reach extension background. Retry or refresh this page.');
    }
    renderCard();
  }

  function openPreviewCard(query, rect) {
    ensureHost();
    hideTrigger();

    const targetRect = rect || {
      left: (window.innerWidth - 368) / 2,
      bottom: 80,
      top: 80
    };
    const { x, y } = clampPosition(targetRect.left, targetRect.bottom + 10, 368, 400);
    cardEl.style.left = `${x}px`;
    cardEl.style.top = `${y}px`;
    cardEl.style.display = 'flex';

    runSearch(query);
  }

  function isEditableTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  function handleSelectionChange(e) {
    if (e.button !== 0) return;
    if (!settings.showFloatingTrigger) return;
    if (hostEl && (e.target === hostEl || hostEl.contains(e.target))) return;
    if (isEditableTarget(e.target)) {
      hideTrigger();
      return;
    }

    setTimeout(() => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (!text || text.length < 2 || text.length > 120 || /^https?:\/\//i.test(text)) {
        hideTrigger();
        return;
      }
      if (sel.rangeCount === 0) {
        hideTrigger();
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        hideTrigger();
        return;
      }
      currentSelectionText = text;
      lastRect = rect;
      showTrigger(rect);
    }, 10);
  }

  const onMouseDown = (e) => {
    if (hostEl && (e.target === hostEl || hostEl.contains(e.target))) return;
    hideTrigger();
    if (cardEl && cardEl.style.display !== 'none') {
      closeCard();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && cardEl && cardEl.style.display !== 'none') {
      closeCard();
    }
  };

  document.addEventListener('mouseup', handleSelectionChange);
  document.addEventListener('mousedown', onMouseDown);
  document.addEventListener('keydown', onKeyDown);

  // Listen to messages from background (context menu, shortcut, audio state)
  const onRuntimeMessage = (message, _sender, sendResponse) => {
    if (message.type === 'OPEN_PREVIEW_FROM_BG' && message.query) {
      const sel = window.getSelection();
      const rect = sel && sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null;
      openPreviewCard(message.query, rect && rect.width > 0 ? rect : null);
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'TRIGGER_SHORTCUT_PREVIEW') {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : '';
      if (text) {
        const rect = sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null;
        openPreviewCard(text, rect && rect.width > 0 ? rect : null);
      }
      sendResponse({ ok: true });
      return false;
    }

    if (message.type === 'SCAN_PAGE_TRACKLIST') {
      if (window.QmpTracklistScanner && typeof window.QmpTracklistScanner.scanDocument === 'function') {
        try {
          const items = window.QmpTracklistScanner.scanDocument(document, message.maxItems);
          sendResponse({
            ok: true,
            pageTitle: document.title,
            pageUrl: location.href,
            items
          });
        } catch (err) {
          sendResponse({ ok: false, error: err?.message || 'Tracklist scan failed' });
        }
      } else {
        sendResponse({ ok: false, error: 'Scanner not loaded' });
      }
      return false;
    }

    if (message.type === 'AUDIO_STATE' && message.payload) {
      const prevPaused = audioState.paused;
      const prevEnded = audioState.ended;
      const prevTrackId = audioState.trackId;
      const prevRate = audioState.playbackRate;
      const prevPreservesPitch = audioState.preservesPitch;
      const prevTranspose = audioState.transpose;
      const incoming = message.payload;
      audioState = {
        ...audioState,
        ...incoming,
        playbackRate: Number.isFinite(Number(incoming.playbackRate))
          ? Number(incoming.playbackRate)
          : audioState.playbackRate,
        preservesPitch: typeof incoming.preservesPitch === 'boolean'
          ? incoming.preservesPitch
          : audioState.preservesPitch,
        transpose: Number.isFinite(Number(incoming.transpose))
          ? clampTranspose(incoming.transpose)
          : audioState.transpose
      };

      if (
        prevPaused !== audioState.paused ||
        prevEnded !== audioState.ended ||
        prevTrackId !== audioState.trackId
      ) {
        renderCard();
      } else {
        updateProgressOnly();
        if (
          prevRate !== audioState.playbackRate ||
          prevPreservesPitch !== audioState.preservesPitch ||
          prevTranspose !== audioState.transpose
        ) {
          updatePitchUiOnly();
        }
      }
      return;
    }

    if (message.type === 'AUDIO_ERROR' && message.payload) {
      errorMsg = message.payload.message || tr('', '音频播放失败', 'Audio playback failed');
      audioState.paused = true;
      renderCard();
    }
  };

  if (isRuntimeValid() && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(onRuntimeMessage);
  }

  window.__qmpCleanup = () => {
    document.removeEventListener('mouseup', handleSelectionChange);
    document.removeEventListener('mousedown', onMouseDown);
    document.removeEventListener('keydown', onKeyDown);
    try {
      if (isRuntimeValid() && chrome.storage?.onChanged) {
        chrome.storage.onChanged.removeListener(onStorageChanged);
      }
      if (isRuntimeValid() && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(onRuntimeMessage);
      }
    } catch {
      // Ignore cleanup errors on invalidated context
    }
    if (hostEl) hostEl.remove();
  };
})();
