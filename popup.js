const I18n = window.QmpI18n;
const WaveformUI = window.QmpWaveformUI;
const Platforms = window.QmpPlatforms;
const CrateStore = window.QmpCrateStore;
const CamelotWheel = window.QmpCamelotWheel;
const LocalLibrary = window.QmpLocalLibrary;
const TracklistScanner = window.QmpTracklistScanner;
const Harmony = window.QmpDjHarmony;

const DEFAULT_ENABLED_PLATFORMS = Platforms
  ? [...Platforms.DEFAULT_ENABLED_PLATFORMS]
  : ['bandcamp', 'spotify', 'soundcloud', 'netease'];

const DEFAULT_SETTINGS = {
  showFloatingTrigger: true,
  autoPlay: true,
  region: 'auto',
  volume: 0.8,
  language: 'zh',
  enabledPlatforms: DEFAULT_ENABLED_PLATFORMS,
  recEngine: 'acrcloud',
  auddToken: '',
  acrHost: '',
  acrAccessKey: '',
  acrAccessSecret: ''
};

// Static DOM references (all IDs exist in popup.html)
const langToggleBtn = document.getElementById('lang-toggle-btn');
const optLanguage = document.getElementById('opt-language');
const optTrigger = document.getElementById('opt-trigger');
const optAutoplay = document.getElementById('opt-autoplay');
const optRegion = document.getElementById('opt-region');
const platformSettingsGrid = document.getElementById('platform-settings-grid');
const platformSettingsHint = document.getElementById('platform-settings-hint');
const optRecEngine = document.getElementById('opt-rec-engine');
const acrcloudBox = document.getElementById('acrcloud-box');
const auddBox = document.getElementById('audd-box');
const optAcrHost = document.getElementById('opt-acr-host');
const optAcrKey = document.getElementById('opt-acr-key');
const optAcrSecret = document.getElementById('opt-acr-secret');
const acrStatusEl = document.getElementById('acr-status');
const acrLink = document.getElementById('acr-link');
const optAuddToken = document.getElementById('opt-audd-token');
const tokenStatusEl = document.getElementById('token-status');
const auddLink = document.getElementById('audd-link');
const recognizeBtn = document.getElementById('recognize-btn');
const recognizeLabel = document.getElementById('recognize-label');
const searchForm = document.getElementById('popup-search-form');
const searchInput = document.getElementById('popup-search-input');
const previewBox = document.getElementById('preview-box');
const expandViewBtn = document.getElementById('expand-view-btn');

// Camelot Wheel DOM
const wbWheelCard = document.getElementById('wb-wheel-card');
const wbWheelContainer = document.getElementById('wb-wheel-container');
const wbWheelStatus = document.getElementById('wb-wheel-status');
const wbWheelClearBtn = document.getElementById('wb-wheel-clear-btn');
const wheelToggleBtn = document.getElementById('wheel-toggle-btn');
const popupWheelBox = document.getElementById('popup-wheel-box');
const popupWheelContainer = document.getElementById('popup-wheel-container');
const popupWheelStatus = document.getElementById('popup-wheel-status');
const popupWheelClearBtn = document.getElementById('popup-wheel-clear-btn');

// Tabs & Panels
const tabLiked = document.getElementById('tab-liked');
const tabScanner = document.getElementById('tab-scanner');
const tabTransposer = document.getElementById('tab-transposer');
const tabSettings = document.getElementById('tab-settings');
const panelLiked = document.getElementById('panel-liked');
const panelScanner = document.getElementById('panel-scanner');
const panelTransposer = document.getElementById('panel-transposer');
const panelSettings = document.getElementById('panel-settings');
const transposerMountEl = document.getElementById('transposer-mount');
const likedCountEl = document.getElementById('liked-count');
const scannerCountBadge = document.getElementById('scanner-count-badge');

// Multi-Crate DOM
const crateBarEl = document.getElementById('crate-bar');
const crateManageBar = document.getElementById('crate-manage-bar');
const crateActiveNameEl = document.getElementById('crate-active-name');
const renameCrateBtn = document.getElementById('rename-crate-btn');
const deleteCrateBtn = document.getElementById('delete-crate-btn');
const crateEditorRow = document.getElementById('crate-editor-row');
const crateEditorInput = document.getElementById('crate-editor-input');
const crateEditorSave = document.getElementById('crate-editor-save');
const crateEditorCancel = document.getElementById('crate-editor-cancel');
const crateToolbarLabel = document.getElementById('crate-toolbar-label');

// Crate List & Sort & Export DOM
const likedListEl = document.getElementById('liked-list');
const matchBannerEl = document.getElementById('match-banner');
const likedSortBar = document.getElementById('liked-sort-bar');
const likedColSwitcher = document.getElementById('liked-col-switcher');
const scannerColSwitcher = document.getElementById('scanner-col-switcher');
const automixBarEl = document.getElementById('automix-bar');
const automixPlayBtn = document.getElementById('automix-play-btn');
const automixPlayIcon = document.getElementById('automix-play-icon');
const automixPlayLabel = document.getElementById('automix-play-label');
const automixXfadeSelect = document.getElementById('automix-xfade-select');
const automixBassSwapBtn = document.getElementById('automix-bass-swap-btn');
const automixBpmSyncBtn = document.getElementById('automix-bpm-sync-btn');
const automixDeckAMeta = document.getElementById('automix-deck-a-meta');
const automixDeckATitle = document.getElementById('automix-deck-a-title');
const automixDeckBMeta = document.getElementById('automix-deck-b-meta');
const automixDeckBTitle = document.getElementById('automix-deck-b-title');
const automixXfaderKnob = document.getElementById('automix-xfader-knob');
const automixXfaderPct = document.getElementById('automix-xfader-pct');
const automixPhaseBadge = document.getElementById('automix-phase-badge');
const automixPrevBtn = document.getElementById('automix-prev-btn');
const automixPauseBtn = document.getElementById('automix-pause-btn');
const automixMixNowBtn = document.getElementById('automix-mix-now-btn');
const automixNextBtn = document.getElementById('automix-next-btn');
const automixStopBtn = document.getElementById('automix-stop-btn');
const backfillDjBtn = document.getElementById('backfill-dj-btn');
const batchSelectToggleBtn = document.getElementById('batch-select-toggle-btn');
const batchActionBar = document.getElementById('batch-action-bar');
const batchSelectedCountEl = document.getElementById('batch-selected-count');
const batchSelectAllBtn = document.getElementById('batch-select-all-btn');
const batchInvertBtn = document.getElementById('batch-invert-btn');
const batchExitBtn = document.getElementById('batch-exit-btn');
const batchNewCrateInput = document.getElementById('batch-new-crate-input');
const batchCreateImportBtn = document.getElementById('batch-create-import-btn');
const batchRemoveSourceWrap = document.getElementById('batch-remove-source-wrap');
const batchRemoveSourceChk = document.getElementById('batch-remove-source-chk');
const batchRemoveSourceLabel = document.getElementById('batch-remove-source-label');
const batchTargetCrateSelect = document.getElementById('batch-target-crate-select');
const batchCopyToCrateBtn = document.getElementById('batch-copy-to-crate-btn');
const batchMoveToCrateBtn = document.getElementById('batch-move-to-crate-btn');
const batchRemoveDefaultBtn = document.getElementById('batch-remove-default-btn');
const batchStatusToast = document.getElementById('batch-status-toast');
const undoBannerEl = document.getElementById('undo-banner');
const undoBannerMsgEl = document.getElementById('undo-banner-msg');
const undoRestoreBtn = document.getElementById('undo-restore-btn');
const undoDismissBtn = document.getElementById('undo-dismiss-btn');
const exportToggleBtn = document.getElementById('export-toggle-btn');
const exportPanelEl = document.getElementById('export-panel');
const exportSummaryEl = document.getElementById('export-summary');
const exportCloseBtn = document.getElementById('export-close-btn');
const pickLocalDirBtn = document.getElementById('pick-local-dir-btn');
const clearLocalIndexBtn = document.getElementById('clear-local-index-btn');
const localRootPathInput = document.getElementById('local-root-path-input');
const localMatchStatusEl = document.getElementById('local-match-status');
const exportCsvBtn = document.getElementById('export-csv-btn');
const exportXmlBtn = document.getElementById('export-xml-btn');
const exportM3u8Btn = document.getElementById('export-m3u8-btn');
const exportTxtBtn = document.getElementById('export-txt-btn');
const copyAllBtn = document.getElementById('copy-all-btn');
const clearAllBtn = document.getElementById('clear-all-btn');

// Tracklist Scanner DOM
const scanPageBtn = document.getElementById('scan-page-btn');
const pasteToggleBtn = document.getElementById('paste-toggle-btn');
const scannerPasteBox = document.getElementById('scanner-paste-box');
const scannerPasteInput = document.getElementById('scanner-paste-input');
const scannerPasteHint = document.getElementById('scanner-paste-hint');
const scannerRepasteBtn = document.getElementById('scanner-repaste-btn');
const scannerParseBtn = document.getElementById('scanner-parse-btn');
const scannerPasteClose = document.getElementById('scanner-paste-close');
const scannerStatusBar = document.getElementById('scanner-status-bar');
const scannerStatusText = document.getElementById('scanner-status-text');
const batchResolveBtn = document.getElementById('batch-resolve-btn');
const scannerClearBtn = document.getElementById('scanner-clear-btn');
const scannerListEl = document.getElementById('scanner-list');

// Enable wide DJ workbench layout when opened via ?full=1
const urlParams = new URLSearchParams(window.location.search);
const isFullView = urlParams.get('full') === '1';
if (isFullView) {
  document.body.classList.add('full-view');
}

if (expandViewBtn) {
  expandViewBtn.addEventListener('click', () => {
    savePopupState();
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?full=1') });
  });
}

// ==========================================
// Core Application State
// ==========================================
let currentLanguage = 'zh';
let transposerController = null;
let currentTrack = null;
let currentQuery = '';
let playingTrackId = null;
let isPaused = true;
let currentAudioTime = 0;
let currentAudioDuration = 30;
let pendingSeekTrackId = null;
let pendingSeekRatio = null;
let currentPlaybackRate = 1.0;
let currentPreservesPitch = true;
let currentTranspose = 0;

let crates = CrateStore ? CrateStore.normalizeCrates([]) : [{ id: 'default', name: '默认收藏', createdAt: 0 }];
let likedTracks = [];
let activeCrateId = 'all'; // 'all' | 'default' | custom crate id
let crateEditorMode = null; // null | 'create' | 'rename'
let openMetaTrackId = null; // trackId whose inline tag/note/crate drawer is expanded
let clearConfirmTimer = null;

let enabledPlatforms = [...DEFAULT_ENABLED_PLATFORMS];
let resolvedLinksByTrack = {};
let analysisByTrack = {};
let analyzingTrackIds = new Set();
let activeTab = 'liked'; // 'liked' | 'scanner' | 'transposer' | 'settings'
let savedScrollTop = 0;

// DJ Harmonic Match & Camelot Wheel state
let matchRefTrack = null; // { id, title, artist, analysis }
let matchOnlyCompatible = false;
let wheelSelectedKey = null; // e.g. '8A'
let wheelOnlyCompatible = true;
let popupWheelOpen = false;
let likedSortMode = 'recent'; // 'recent' | 'camelot' | 'bpm' | 'smart'
let bpmSortDesc = false;
let isBackfillingDj = false;

// Batch Crate Import state
let batchSelectMode = false;
let batchSelectedIds = new Set();
let lastRenderedTrackIds = [];
let lastRenderedOrderedTracks = [];
let batchToastTimer = null;
let undoSnapshot = null; // { label, crates, likedTracks, activeCrateId, savedAt }

// Grid Columns (1 | 2 | 3) & DJ Auto-Mix State
let gridCols = isFullView ? 2 : 1;
let autoMixState = {
  active: false,
  paused: false,
  phase: 'idle',
  queueIndex: 0,
  total: 0,
  currentTrack: null,
  nextTrack: null,
  currentTime: 0,
  duration: 30,
  nextCurrentTime: 0,
  nextDuration: 30,
  crossfadeProgress: 0,
  crossfadeSec: 6,
  bassSwap: true,
  autoBpmMatch: true,
  deckBRate: 1.0
};

// Local Music Library state
let localLibraryIndex = null;
let localMatches = {};

// Tracklist Scanner state
let scannedItems = [];
let scannerSourceLabel = '';
let isBatchResolving = false;
let scannerBatchCancelled = false;

// Tab Audio Recognition state
let isRecognizing = false;
let activeRecorder = null;
let activeCaptureStream = null;
let activeAudioCtx = null;
let countdownTimer = null;

const COPY_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const CHECK_SVG = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

// ==========================================
// Helpers & Localization
// ==========================================
function getCurrentLang() {
  if (I18n && typeof I18n.getLang === 'function') {
    return I18n.getLang();
  }
  return currentLanguage === 'en' ? 'en' : 'zh';
}

function isEn() {
  return getCurrentLang() === 'en';
}

function t(key, vars = {}) {
  if (I18n && typeof I18n.t === 'function') {
    return I18n.t(key, vars, getCurrentLang());
  }
  return String(key || '');
}

function tr(key, zhFallback, enFallback, vars = {}) {
  const lang = getCurrentLang();
  if (key && I18n && typeof I18n.t === 'function') {
    const val = I18n.t(key, vars, lang);
    if (val && val !== key) return val;
  }
  const tpl = lang === 'en' ? enFallback : zhFallback;
  return String(tpl).replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) =>
    vars && vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m
  );
}

function localizeCrateName(crate) {
  if (!crate) return t('defaultCrate');
  const defaultId = CrateStore ? CrateStore.DEFAULT_CRATE_ID : 'default';
  if (crate.id === defaultId && (!crate.name || crate.name === '默认收藏' || crate.name === 'Default Crate')) {
    return t('defaultCrate');
  }
  return crate.name || t('defaultCrate');
}

function localizePlatform(p) {
  if (!p) return p;
  if (p.id === 'netease' && isEn()) {
    return { ...p, name: 'NetEase', short: 'NetEase' };
  }
  return p;
}

function formatKeyRel(keyMatch) {
  if (I18n && typeof I18n.formatKeyRelation === 'function') {
    return I18n.formatKeyRelation(keyMatch, getCurrentLang());
  }
  return {
    shortLabel: keyMatch?.shortLabel || '',
    label: keyMatch?.label || ''
  };
}

function formatBpmRel(bpmMatch) {
  if (I18n && typeof I18n.formatBpmRelation === 'function') {
    return I18n.formatBpmRelation(bpmMatch, getCurrentLang());
  }
  return bpmMatch?.label || '';
}

function getTrackProgressRatio(trackId) {
  if (!trackId) return 0;
  if (autoMixState.active) {
    if (autoMixState.currentTrack?.id === trackId) {
      const dur = Number.isFinite(autoMixState.duration) && autoMixState.duration > 0 ? autoMixState.duration : 30;
      const cur = Number.isFinite(autoMixState.currentTime) && autoMixState.currentTime > 0 ? autoMixState.currentTime : 0;
      return Math.max(0, Math.min(1, cur / dur));
    }
    if (autoMixState.phase === 'crossfading' && autoMixState.nextTrack?.id === trackId) {
      const dur = Number.isFinite(autoMixState.nextDuration) && autoMixState.nextDuration > 0 ? autoMixState.nextDuration : 30;
      const cur = Number.isFinite(autoMixState.nextCurrentTime) && autoMixState.nextCurrentTime > 0 ? autoMixState.nextCurrentTime : 0;
      return Math.max(0, Math.min(1, cur / dur));
    }
    return 0;
  }
  if (playingTrackId !== trackId) return 0;
  const dur = Number.isFinite(currentAudioDuration) && currentAudioDuration > 0 ? currentAudioDuration : 30;
  const cur = Number.isFinite(currentAudioTime) && currentAudioTime > 0 ? currentAudioTime : 0;
  return Math.max(0, Math.min(1, cur / dur));
}

function sendSeekRatio(ratio) {
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
  const dur = Number.isFinite(currentAudioDuration) && currentAudioDuration > 0 ? currentAudioDuration : 30;
  currentAudioTime = clamped * dur;
  syncAllWaveformPlayheads();
  chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'SEEK',
    fromPopup: true,
    payload: { ratio: clamped }
  }).catch(() => {});
}

function syncAllWaveformPlayheads() {
  if (!WaveformUI || typeof WaveformUI.updateWaveformProgress !== 'function') return;
  if (previewBox) {
    const previewWf = previewBox.querySelector('#popup-preview-wf');
    if (previewWf) {
      const wfTrackId = previewWf.getAttribute('data-wf-track');
      const ratio = wfTrackId && wfTrackId === playingTrackId ? getTrackProgressRatio(playingTrackId) : 0;
      WaveformUI.updateWaveformProgress(previewWf, ratio);
    }
  }
  if (likedListEl) {
    likedListEl.querySelectorAll('.qmp-wf-wrap[data-wf-track]').forEach((wfEl) => {
      const tid = wfEl.getAttribute('data-wf-track');
      const ratio = tid ? getTrackProgressRatio(tid) : 0;
      if (ratio > 0) {
        WaveformUI.updateWaveformProgress(wfEl, ratio);
      } else if (parseFloat(wfEl.getAttribute('data-wf-progress') || '0') > 0) {
        WaveformUI.updateWaveformProgress(wfEl, 0);
      }
    });
  }
}

async function playAndSeekTrack(track, ratio) {
  if (!track?.previewUrl) return;
  const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));

  if (playingTrackId === track.id) {
    if (isPaused) {
      pendingSeekTrackId = track.id;
      pendingSeekRatio = clamped;
      isPaused = false;
      renderPreview();
      renderLikedList();
      renderScannerList();
      const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
      await chrome.runtime.sendMessage({
        type: 'AUDIO_CONTROL',
        action: 'PLAY',
        fromPopup: true,
        payload: {
          url: track.previewUrl,
          trackId: track.id,
          volume: stored.volume ?? 0.8,
          playbackRate: currentPlaybackRate,
          preservesPitch: currentPreservesPitch
        }
      }).catch(() => {});
      if (pendingSeekTrackId === track.id) {
        pendingSeekTrackId = null;
        pendingSeekRatio = null;
        sendSeekRatio(clamped);
      }
    } else {
      sendSeekRatio(clamped);
    }
    return;
  }

  pendingSeekTrackId = track.id;
  pendingSeekRatio = clamped;
  currentTrack = track;
  currentQuery = `${track.artist} - ${track.title}`;
  playingTrackId = track.id;
  isPaused = false;
  currentAudioTime = clamped * (currentAudioDuration || 30);
  renderPreview();
  renderLikedList();
  renderScannerList();
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  await chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'PLAY',
    fromPopup: true,
    payload: {
      url: track.previewUrl,
      trackId: track.id,
      volume: stored.volume ?? 0.8,
      playbackRate: currentPlaybackRate,
      preservesPitch: currentPreservesPitch
    }
  }).catch(() => {});
  // If audio metadata was already cached, apply seek immediately; otherwise applyAudioStatePayload will handle it on first AUDIO_STATE with duration > 0
  if (pendingSeekTrackId === track.id && Number.isFinite(currentAudioDuration) && currentAudioDuration > 0) {
    pendingSeekTrackId = null;
    pendingSeekRatio = null;
    sendSeekRatio(clamped);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isDirectSongUrl(url) {
  if (Platforms && typeof Platforms.isDirectSongUrl === 'function') {
    return Platforms.isDirectSongUrl(url);
  }
  const s = String(url || '').trim();
  if (!/^https:\/\//i.test(s)) return false;
  if (/\/search(\b|[/?#])/i.test(s)) return false;
  return true;
}

function getPlatformLinks(query, directLinks = {}) {
  if (Platforms && typeof Platforms.getPlatformLinks === 'function') {
    return Platforms.getPlatformLinks(query, directLinks, enabledPlatforms).map(localizePlatform);
  }
  return [];
}

function getAnalysisFor(track) {
  if (!track) return null;
  return analysisByTrack[track.id] || track.analysis || null;
}

function getDirectLinksFor(track) {
  if (!track) return {};
  return {
    ...(track.directLinks || {}),
    ...(resolvedLinksByTrack[track.id] || {})
  };
}

function isTrackLiked(trackId) {
  return likedTracks.some((t) => t.id === trackId);
}

function getActiveCrateTracks() {
  if (CrateStore) {
    return CrateStore.getTracksInCrate(likedTracks, activeCrateId);
  }
  return likedTracks;
}

function getActiveCrateName() {
  if (activeCrateId === 'all') return t('allCrates');
  const found = crates.find((c) => c.id === activeCrateId);
  return found ? localizeCrateName(found) : t('defaultCrate');
}

function getCrateNamesForTrack(track) {
  const norm = CrateStore ? CrateStore.normalizeTrack(track) : track;
  const ids = Array.isArray(norm.crateIds) ? norm.crateIds : ['default'];
  return ids
    .map((id) => {
      const c = crates.find((x) => x.id === id);
      return c ? localizeCrateName(c) : '';
    })
    .filter(Boolean);
}

function formatPitchPct(rate) {
  const pct = (Number(rate || 1) - 1) * 100;
  const rounded = Math.round(pct * 10) / 10;
  if (Math.abs(rounded) < 0.05) return '0.0%';
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(1)}%`;
}

function formatPitchReadout(rate, track) {
  const pctStr = formatPitchPct(rate);
  const analysis = getAnalysisFor(track);
  const baseBpm = Number(analysis?.bpm);
  if (Number.isFinite(baseBpm) && baseBpm > 0) {
    const effBpm = (baseBpm * Number(rate || 1)).toFixed(1);
    return `${pctStr} · ${effBpm}`;
  }
  return pctStr;
}

function clampTranspose(semitones) {
  const num = Math.round(Number(semitones));
  if (!Number.isFinite(num)) return 0;
  return Math.max(-6, Math.min(6, num));
}

function formatTransposeReadout(semitones, track) {
  const semi = clampTranspose(semitones);
  if (semi === 0) return t('originalKey');
  const semiStr = `${semi > 0 ? '+' : ''}${semi}${isEn() ? 'st' : 'st'}`;
  const analysis = getAnalysisFor(track);
  if (analysis?.camelot && Harmony && typeof Harmony.transposeCamelot === 'function') {
    const shifted = Harmony.transposeCamelot(analysis.camelot, semi);
    if (shifted) {
      return `${semiStr} → ${shifted.camelot} · ${shifted.key}`;
    }
  }
  return semiStr;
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
    return isEn()
      ? { short: 'NetEase', full: 'NetEase Cloud Music', cls: '' }
      : { short: '网易云', full: '网易云音乐', cls: '' };
  }
  return { short: rawSource || (isEn() ? 'Preview' : '试听源'), full: rawSource || (isEn() ? 'Preview' : '试听源'), cls: '' };
}

function persistCrateState(patch) {
  if (CrateStore) {
    return CrateStore.saveCrateState(patch);
  }
  return chrome.storage.local.set(patch);
}

function savePopupState() {
  const trackToSave = currentTrack
    ? {
        ...currentTrack,
        directLinks: getDirectLinksFor(currentTrack),
        analysis: getAnalysisFor(currentTrack)
      }
    : null;
  chrome.storage.local.set({
    popupState: {
      query: searchInput ? searchInput.value : currentQuery,
      currentQuery,
      track: trackToSave,
      activeTab,
      activeCrateId,
      likedScrollTop: likedListEl ? likedListEl.scrollTop : savedScrollTop,
      matchRefTrack,
      matchOnlyCompatible,
      wheelSelectedKey,
      wheelOnlyCompatible,
      popupWheelOpen,
      likedSortMode,
      bpmSortDesc,
      gridCols,
      autoMixCrossfadeSec: autoMixState.crossfadeSec,
      autoMixBassSwap: autoMixState.bassSwap,
      autoMixBpmMatch: autoMixState.autoBpmMatch
    }
  }).catch(() => {});
}

function applyGridCols(cols, { persist = true } = {}) {
  const n = [1, 2, 3].includes(Number(cols)) ? Number(cols) : (isFullView ? 2 : 1);
  gridCols = n;
  [likedListEl, scannerListEl].forEach((listEl) => {
    if (!listEl) return;
    listEl.classList.remove('cols-1', 'cols-2', 'cols-3');
    listEl.classList.add(`cols-${n}`);
  });
  [likedColSwitcher, scannerColSwitcher].forEach((sw) => {
    if (!sw) return;
    sw.querySelectorAll('.col-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.getAttribute('data-cols')) === n);
    });
  });
  if (persist) savePopupState();
}

[likedColSwitcher, scannerColSwitcher].forEach((sw) => {
  if (!sw) return;
  sw.querySelectorAll('.col-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyGridCols(Number(btn.getAttribute('data-cols')), { persist: true });
    });
  });
});

function buildAutoMixQueueFromOrdered() {
  return lastRenderedOrderedTracks
    .filter((item) => item && item.previewUrl)
    .map((item) => {
      const a = getAnalysisFor(item) || {};
      return {
        id: item.id,
        title: item.title || 'Unknown Track',
        artist: item.artist || 'Unknown Artist',
        previewUrl: item.previewUrl,
        bpm: a.bpm || null,
        camelot: a.camelot || '',
        key: a.key || ''
      };
    });
}

function formatDeckMeta(track) {
  if (!track) return '';
  const parts = [];
  if (track.bpm) parts.push(`${track.bpm}`);
  if (track.camelot) parts.push(track.camelot);
  return parts.join(' · ');
}

function renderAutoMixBar() {
  if (!automixBarEl) return;
  const active = Boolean(autoMixState.active);
  const crossfading = active && autoMixState.phase === 'crossfading';
  automixBarEl.classList.toggle('active', active);
  automixBarEl.classList.toggle('crossfading', crossfading);

  if (automixXfadeSelect && String(automixXfadeSelect.value) !== String(autoMixState.crossfadeSec)) {
    automixXfadeSelect.value = String(autoMixState.crossfadeSec);
  }
  if (automixBassSwapBtn) {
    automixBassSwapBtn.classList.toggle('active', Boolean(autoMixState.bassSwap));
  }
  if (automixBpmSyncBtn) {
    automixBpmSyncBtn.classList.toggle('active', Boolean(autoMixState.autoBpmMatch));
  }

  if (automixPlayBtn) {
    automixPlayBtn.classList.toggle('active', active);
  }
  if (automixPlayIcon) {
    automixPlayIcon.textContent = active ? '⏹' : '▶';
  }
  if (automixPlayLabel) {
    automixPlayLabel.textContent = active ? t('autoMixStop') : t('autoMixPlay');
  }

  if (!active) return;

  const cur = autoMixState.currentTrack;
  const next = autoMixState.nextTrack;
  const idxLabel = `${autoMixState.queueIndex + 1}/${autoMixState.total}`;

  if (automixDeckATitle) {
    automixDeckATitle.textContent = cur ? `${cur.artist} - ${cur.title}` : '—';
    automixDeckATitle.title = cur ? `${cur.artist} - ${cur.title}` : '';
  }
  if (automixDeckAMeta) {
    const metaA = formatDeckMeta(cur);
    automixDeckAMeta.textContent = metaA ? `#${idxLabel} · ${metaA}` : `#${idxLabel}`;
  }
  if (automixDeckBTitle) {
    automixDeckBTitle.textContent = next ? `${next.artist} - ${next.title}` : t('autoMixLastTrack');
    automixDeckBTitle.title = next ? `${next.artist} - ${next.title}` : '';
  }
  if (automixDeckBMeta) {
    const metaB = formatDeckMeta(next);
    const rateNote = crossfading && Math.abs((autoMixState.deckBRate || 1) - 1) > 0.005
      ? ` (${((autoMixState.deckBRate - 1) * 100 >= 0 ? '+' : '')}${((autoMixState.deckBRate - 1) * 100).toFixed(1)}%)`
      : '';
    automixDeckBMeta.textContent = next ? `${metaB || t('autoMixUpNext')}${rateNote}` : '';
  }

  const xPct = crossfading ? Math.round((autoMixState.crossfadeProgress || 0) * 100) : 0;
  if (automixXfaderKnob) {
    automixXfaderKnob.style.left = `${xPct}%`;
  }
  if (automixXfaderPct) {
    automixXfaderPct.textContent = crossfading ? `${xPct}%` : 'DECK A';
  }

  if (automixPhaseBadge) {
    if (autoMixState.paused) {
      automixPhaseBadge.textContent = `❚❚ ${t('autoMixPhasePaused')}`;
    } else if (autoMixState.phase === 'loading') {
      automixPhaseBadge.textContent = `⏳ ${t('autoMixPhaseLoading')}`;
    } else if (crossfading) {
      automixPhaseBadge.textContent = `✨ ${t('autoMixPhaseCrossfading', { pct: xPct })}`;
    } else if (next) {
      const remToMix = Math.max(0, Math.ceil((autoMixState.duration || 30) - (autoMixState.currentTime || 0) - (autoMixState.crossfadeSec || 6)));
      automixPhaseBadge.textContent = `🎧 ${t('autoMixPhasePlaying', { sec: remToMix })}`;
    } else {
      automixPhaseBadge.textContent = `🎧 ${t('autoMixPhasePlayingLast')}`;
    }
  }

  if (automixPauseBtn) {
    automixPauseBtn.textContent = autoMixState.paused ? '▶' : '❚❚';
  }
  if (automixPrevBtn) {
    automixPrevBtn.disabled = autoMixState.queueIndex <= 0;
  }
  if (automixNextBtn) {
    automixNextBtn.disabled = !next;
  }
  if (automixMixNowBtn) {
    automixMixNowBtn.disabled = !next || crossfading || autoMixState.phase === 'loading';
  }
}

async function startAutoMixPlayback({ startTrackId = null, startNearEnd = false } = {}) {
  const queue = buildAutoMixQueueFromOrdered();
  if (queue.length === 0) {
    showBatchToast(t('autoMixNeedTracks'));
    return;
  }
  let startIndex = 0;
  if (startTrackId) {
    const foundIdx = queue.findIndex((q) => q.id === startTrackId);
    if (foundIdx >= 0) startIndex = foundIdx;
  }
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  await chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'AUTOMIX_START',
    fromPopup: true,
    payload: {
      queue,
      startIndex,
      startNearEnd,
      crossfadeSec: autoMixState.crossfadeSec,
      bassSwap: autoMixState.bassSwap,
      autoBpmMatch: autoMixState.autoBpmMatch,
      volume: stored.volume ?? 0.8
    }
  }).catch(() => {});
}

function sendAutoMixOptions() {
  savePopupState();
  if (autoMixState.active) {
    chrome.runtime.sendMessage({
      type: 'AUDIO_CONTROL',
      action: 'AUTOMIX_SET_OPTIONS',
      fromPopup: true,
      payload: {
        crossfadeSec: autoMixState.crossfadeSec,
        bassSwap: autoMixState.bassSwap,
        autoBpmMatch: autoMixState.autoBpmMatch
      }
    }).catch(() => {});
  }
}

function applyAutoMixStatePayload(payload) {
  if (!payload) return;
  const prevActive = autoMixState.active;
  const prevIdx = autoMixState.queueIndex;
  const prevPhase = autoMixState.phase;
  const prevPaused = autoMixState.paused;
  const prevCurId = autoMixState.currentTrack?.id || null;
  const prevNextId = autoMixState.nextTrack?.id || null;

  autoMixState = { ...autoMixState, ...payload };
  renderAutoMixBar();

  if (
    prevActive !== autoMixState.active ||
    prevIdx !== autoMixState.queueIndex ||
    prevPhase !== autoMixState.phase ||
    prevPaused !== autoMixState.paused ||
    prevCurId !== (autoMixState.currentTrack?.id || null) ||
    prevNextId !== (autoMixState.nextTrack?.id || null)
  ) {
    renderLikedList();
  }
  syncAllWaveformPlayheads();
}

if (automixPlayBtn) {
  automixPlayBtn.addEventListener('click', () => {
    if (autoMixState.active) {
      chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_STOP', fromPopup: true }).catch(() => {});
    } else {
      startAutoMixPlayback({ startNearEnd: false });
    }
  });
}
if (automixXfadeSelect) {
  automixXfadeSelect.addEventListener('change', () => {
    autoMixState.crossfadeSec = Number(automixXfadeSelect.value) || 6;
    sendAutoMixOptions();
  });
}
if (automixBassSwapBtn) {
  automixBassSwapBtn.addEventListener('click', () => {
    autoMixState.bassSwap = !autoMixState.bassSwap;
    renderAutoMixBar();
    sendAutoMixOptions();
  });
}
if (automixBpmSyncBtn) {
  automixBpmSyncBtn.addEventListener('click', () => {
    autoMixState.autoBpmMatch = !autoMixState.autoBpmMatch;
    renderAutoMixBar();
    sendAutoMixOptions();
  });
}
if (automixPauseBtn) {
  automixPauseBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_PAUSE_TOGGLE', fromPopup: true }).catch(() => {});
  });
}
if (automixPrevBtn) {
  automixPrevBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_PREV', fromPopup: true }).catch(() => {});
  });
}
if (automixNextBtn) {
  automixNextBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_NEXT', fromPopup: true }).catch(() => {});
  });
}
if (automixMixNowBtn) {
  automixMixNowBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_MIX_NOW', fromPopup: true }).catch(() => {});
  });
}
if (automixStopBtn) {
  automixStopBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_STOP', fromPopup: true }).catch(() => {});
  });
}

applyGridCols(gridCols, { persist: false });
renderAutoMixBar();

function setActiveTab(tabName, persist = true) {
  activeTab = ['liked', 'scanner', 'transposer', 'settings'].includes(tabName) ? tabName : 'liked';
  tabLiked.classList.toggle('active', activeTab === 'liked');
  tabScanner.classList.toggle('active', activeTab === 'scanner');
  if (tabTransposer) tabTransposer.classList.toggle('active', activeTab === 'transposer');
  tabSettings.classList.toggle('active', activeTab === 'settings');
  panelLiked.classList.toggle('active', activeTab === 'liked');
  panelScanner.classList.toggle('active', activeTab === 'scanner');
  if (panelTransposer) panelTransposer.classList.toggle('active', activeTab === 'transposer');
  panelSettings.classList.toggle('active', activeTab === 'settings');
  if (persist) savePopupState();
}

function applyAutoAnalysisToTrack(t, analysis) {
  if (!t || !analysis) return t;
  const nextEnergy = (!t.energyManual && !(Number(t.energy) > 0) && Number(analysis.energy) > 0)
    ? analysis.energy
    : t.energy;
  const nextTags = (!t.tagsManual && (!Array.isArray(t.tags) || t.tags.length === 0) && Array.isArray(analysis.suggestedTags) && analysis.suggestedTags.length > 0)
    ? [...analysis.suggestedTags]
    : t.tags;
  return {
    ...t,
    analysis,
    energy: nextEnergy,
    tags: nextTags
  };
}

function trackNeedsFullAnalysis(track) {
  if (!track?.previewUrl) return false;
  const a = getAnalysisFor(track);
  if (!a) return true;
  return !a.energy || !Array.isArray(a.suggestedTags) || !Array.isArray(a.waveform) || a.waveform.length === 0;
}

// ==========================================
// Audio Analysis & Link Resolution
// ==========================================
async function analyzeTrackAudio(track, { force = false } = {}) {
  if (!track || !track.id || !track.previewUrl) return null;
  const cachedA = analysisByTrack[track.id];
  if (
    !force &&
    cachedA &&
    cachedA.energy &&
    Array.isArray(cachedA.suggestedTags) &&
    Array.isArray(cachedA.waveform) &&
    cachedA.waveform.length > 0
  ) {
    return cachedA;
  }
  if (analyzingTrackIds.has(track.id)) return null;
  analyzingTrackIds.add(track.id);
  if (currentTrack?.id === track.id) renderPreview();
  try {
    const res = await chrome.runtime.sendMessage({ type: 'ANALYZE_TRACK', track });
    if (res?.ok && res.analysis) {
      analysisByTrack[track.id] = res.analysis;
      if (isTrackLiked(track.id)) {
        likedTracks = likedTracks.map((t) =>
          t.id === track.id ? applyAutoAnalysisToTrack(t, res.analysis) : t
        );
        persistCrateState({ likedTracks });
      }
      if (matchRefTrack && matchRefTrack.id === track.id) {
        matchRefTrack = { ...matchRefTrack, analysis: res.analysis };
      }
      if (currentTrack?.id === track.id) {
        renderPreview();
        savePopupState();
      }
      renderLikedList();
      return res.analysis;
    }
  } catch {
    // Ignore analysis error
  } finally {
    analyzingTrackIds.delete(track.id);
    if (currentTrack?.id === track.id) renderPreview();
  }
  return null;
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
        persistCrateState({ likedTracks });
      }
      if (currentTrack?.id === track.id) {
        renderPreview();
        savePopupState();
      }
      renderLikedList();
    }
  } catch {
    // Ignore background errors
  }
}

// ==========================================
// Feature #2: Local Library Matching
// ==========================================
function recomputeLocalMatches() {
  if (
    LocalLibrary &&
    localLibraryIndex &&
    Array.isArray(localLibraryIndex.files) &&
    localLibraryIndex.files.length > 0
  ) {
    localMatches = LocalLibrary.matchTracks(likedTracks, localLibraryIndex.files);
  } else {
    localMatches = {};
  }
  updateLocalLibraryUI();
}

function updateLocalLibraryUI() {
  if (!localMatchStatusEl) return;
  const crateTracks = getActiveCrateTracks();
  const matchedInCrate = crateTracks.filter((t) => Boolean(localMatches[t.id])).length;

  if (localRootPathInput && document.activeElement !== localRootPathInput) {
    localRootPathInput.value = localLibraryIndex?.rootPath || '';
  }

  const fileCount = Array.isArray(localLibraryIndex?.files) ? localLibraryIndex.files.length : 0;
  if (fileCount > 0) {
    const folderLabel = localLibraryIndex.rootName
      ? (isEn() ? ` (${localLibraryIndex.rootName})` : `（${localLibraryIndex.rootName}）`)
      : '';
    localMatchStatusEl.textContent = isEn()
      ? `✓ Indexed ${fileCount.toLocaleString()} local tracks${folderLabel} · Matched ${matchedInCrate}/${crateTracks.length} in crate`
      : `✓ 已索引 ${fileCount.toLocaleString()} 首本机音频${folderLabel} · 当前歌单命中 ${matchedInCrate}/${crateTracks.length} 首`;
    localMatchStatusEl.classList.add('matched');
    if (clearLocalIndexBtn) clearLocalIndexBtn.style.display = 'inline-block';
  } else {
    localMatchStatusEl.textContent = t('localMatchEmpty');
    localMatchStatusEl.classList.remove('matched');
    if (clearLocalIndexBtn) clearLocalIndexBtn.style.display = 'none';
  }
}

async function handlePickLocalDirectory() {
  if (!LocalLibrary) return;

  // In Chrome's compact toolbar popup, native directory pickers immediately close the popup window.
  // Redirect smoothly to the full DJ Workbench tab with the Export panel auto-opened.
  if (!isFullView) {
    savePopupState();
    if (localMatchStatusEl) {
      localMatchStatusEl.textContent = isEn()
        ? 'Opening local folder picker in DJ Workbench (popup closes native dialogs)…'
        : '已在大窗口打开本机目录选择器（弹窗模式会自动关闭目录窗）…';
    }
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?full=1&openExport=1') });
    return;
  }

  if (typeof window.showDirectoryPicker !== 'function') {
    if (localMatchStatusEl) {
      localMatchStatusEl.textContent = isEn()
        ? 'This browser does not support showDirectoryPicker'
        : '当前浏览器不支持本地目录选择器 (showDirectoryPicker)';
    }
    return;
  }

  try {
    const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
    if (!dirHandle) return;
    if (pickLocalDirBtn) {
      pickLocalDirBtn.disabled = true;
      pickLocalDirBtn.textContent = isEn() ? '📂 Scanning folder…' : '📂 正在扫描目录…';
    }
    const scanned = await LocalLibrary.scanDirectoryHandle(dirHandle);
    const existingRootPath = (localRootPathInput?.value || localLibraryIndex?.rootPath || '').trim();
    localLibraryIndex = {
      ...scanned,
      rootPath: existingRootPath
    };
    await LocalLibrary.saveLocalLibraryIndex(localLibraryIndex);
    recomputeLocalMatches();
    renderLikedList();
  } catch (err) {
    if (err && err.name !== 'AbortError' && localMatchStatusEl) {
      localMatchStatusEl.textContent = isEn()
        ? `Folder scan failed: ${err.message || 'Please retry'}`
        : `扫描目录失败：${err.message || '请重试'}`;
    }
  } finally {
    if (pickLocalDirBtn) {
      pickLocalDirBtn.disabled = false;
      pickLocalDirBtn.innerHTML = `📂 <span data-i18n="pickLocalDir">${escapeHtml(t('pickLocalDir'))}</span>`;
    }
  }
}

if (pickLocalDirBtn) {
  pickLocalDirBtn.addEventListener('click', handlePickLocalDirectory);
}

if (localRootPathInput) {
  let rootPathSaveTimer = null;
  const saveRootPath = () => {
    const nextPath = localRootPathInput.value.trim();
    if (!localLibraryIndex) {
      localLibraryIndex = {
        rootName: '',
        rootPath: nextPath,
        scannedAt: 0,
        files: []
      };
    } else {
      localLibraryIndex = {
        ...localLibraryIndex,
        rootPath: nextPath
      };
    }
    if (LocalLibrary) {
      LocalLibrary.saveLocalLibraryIndex(localLibraryIndex);
    }
  };
  localRootPathInput.addEventListener('input', () => {
    if (rootPathSaveTimer) clearTimeout(rootPathSaveTimer);
    rootPathSaveTimer = setTimeout(saveRootPath, 250);
  });
  localRootPathInput.addEventListener('change', saveRootPath);
}

if (clearLocalIndexBtn) {
  clearLocalIndexBtn.addEventListener('click', async () => {
    if (LocalLibrary) {
      await LocalLibrary.clearLocalLibraryIndex();
    }
    localLibraryIndex = null;
    localMatches = {};
    if (localRootPathInput) localRootPathInput.value = '';
    updateLocalLibraryUI();
    renderLikedList();
  });
}

// ==========================================
// Feature #1: Multi-Crate Bar & Controls
// ==========================================
function openCrateEditor(mode, initialValue = '') {
  crateEditorMode = mode;
  if (!crateEditorRow || !crateEditorInput) return;
  crateEditorRow.classList.add('visible');
  crateEditorInput.value = initialValue;
  crateEditorInput.placeholder = mode === 'rename'
    ? (isEn() ? 'Enter new crate name…' : '输入新的歌单名称…')
    : t('crateEditorPlaceholder');
  crateEditorInput.focus();
  crateEditorInput.select();
}

function closeCrateEditor() {
  crateEditorMode = null;
  if (crateEditorRow) crateEditorRow.classList.remove('visible');
  if (crateEditorInput) crateEditorInput.value = '';
}

function submitCrateEditor() {
  if (!CrateStore || !crateEditorInput) return;
  const name = crateEditorInput.value.trim();
  if (!name) return;

  if (crateEditorMode === 'create') {
    const res = CrateStore.createCrate(crates, name);
    crates = res.crates;
    if (res.created) {
      activeCrateId = res.created.id;
    }
    persistCrateState({ crates });
  } else if (crateEditorMode === 'rename' && activeCrateId !== 'all' && activeCrateId !== CrateStore.DEFAULT_CRATE_ID) {
    crates = CrateStore.renameCrate(crates, activeCrateId, name);
    persistCrateState({ crates });
  }

  closeCrateEditor();
  renderCrateBar();
  renderLikedList();
  savePopupState();
}

if (crateEditorSave) {
  crateEditorSave.addEventListener('click', submitCrateEditor);
}
if (crateEditorCancel) {
  crateEditorCancel.addEventListener('click', closeCrateEditor);
}
if (crateEditorInput) {
  crateEditorInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitCrateEditor();
    } else if (e.key === 'Escape') {
      closeCrateEditor();
    }
  });
}
if (renameCrateBtn) {
  renameCrateBtn.addEventListener('click', () => {
    const cur = crates.find((c) => c.id === activeCrateId);
    if (!cur || cur.id === CrateStore?.DEFAULT_CRATE_ID) return;
    openCrateEditor('rename', cur.name);
  });
}
function cloneData(obj) {
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch {
    return obj;
  }
}

function renderUndoBanner() {
  if (!undoBannerEl || !undoBannerMsgEl) return;
  if (!undoSnapshot || !Array.isArray(undoSnapshot.likedTracks)) {
    undoBannerEl.classList.remove('visible');
    return;
  }
  undoBannerMsgEl.textContent = undoSnapshot.label || (isEn() ? 'Crate cleared — click Undo to restore' : '已执行歌单清空操作，可一键还原');
  undoBannerEl.classList.add('visible');
}

function saveUndoSnapshot(label) {
  undoSnapshot = {
    label,
    crates: cloneData(crates),
    likedTracks: cloneData(likedTracks),
    activeCrateId,
    savedAt: Date.now()
  };
  chrome.storage.local.set({ qmpUndoSnapshot: undoSnapshot }).catch(() => {});
  renderUndoBanner();
}

function dismissUndoSnapshot() {
  undoSnapshot = null;
  chrome.storage.local.remove('qmpUndoSnapshot').catch(() => {});
  renderUndoBanner();
}

function restoreUndoSnapshot() {
  if (!undoSnapshot) return;
  crates = CrateStore ? CrateStore.normalizeCrates(undoSnapshot.crates) : (undoSnapshot.crates || crates);
  likedTracks = (undoSnapshot.likedTracks || []).map((t) => (CrateStore ? CrateStore.normalizeTrack(t) : t));
  if (undoSnapshot.activeCrateId) {
    activeCrateId = undoSnapshot.activeCrateId;
  }
  persistCrateState({ crates, likedTracks });
  dismissUndoSnapshot();
  recomputeLocalMatches();
  renderCrateBar();
  renderLikedList();
  if (currentTrack) renderPreview();
  renderScannerList();
  savePopupState();
}

if (undoRestoreBtn) {
  undoRestoreBtn.addEventListener('click', restoreUndoSnapshot);
}
if (undoDismissBtn) {
  undoDismissBtn.addEventListener('click', dismissUndoSnapshot);
}

chrome.storage.local.get({ qmpUndoSnapshot: null }, (stored) => {
  if (chrome.runtime.lastError) return;
  if (stored?.qmpUndoSnapshot && Array.isArray(stored.qmpUndoSnapshot.likedTracks)) {
    undoSnapshot = stored.qmpUndoSnapshot;
    renderUndoBanner();
  }
});

if (deleteCrateBtn) {
  deleteCrateBtn.addEventListener('click', () => {
    if (!CrateStore) return;
    if (activeCrateId === 'all' || activeCrateId === CrateStore.DEFAULT_CRATE_ID) return;
    const curName = getActiveCrateName();
    saveUndoSnapshot(`已删除歌单「${curName}」（歌曲已保留）`);
    const res = CrateStore.deleteCrate(crates, likedTracks, activeCrateId);
    crates = res.crates;
    likedTracks = res.tracks;
    activeCrateId = 'all';
    closeCrateEditor();
    persistCrateState({ crates, likedTracks });
    recomputeLocalMatches();
    renderCrateBar();
    renderLikedList();
    savePopupState();
  });
}

function renderCrateBar() {
  if (!crateBarEl) return;
  // Ensure activeCrateId still exists
  if (activeCrateId !== 'all' && !crates.some((c) => c.id === activeCrateId)) {
    activeCrateId = 'all';
  }
  const counts = CrateStore
    ? CrateStore.getCrateTrackCounts(likedTracks, crates)
    : { all: likedTracks.length, default: likedTracks.length };

  const pills = [
    `<button class="crate-pill ${activeCrateId === 'all' ? 'active' : ''}" data-crate-id="all" type="button">${escapeHtml(isEn() ? 'All' : '全部')} <span class="crate-count">(${counts.all || 0})</span></button>`
  ];

  crates.forEach((c) => {
    pills.push(
      `<button class="crate-pill ${activeCrateId === c.id ? 'active' : ''}" data-crate-id="${escapeHtml(c.id)}" type="button">${escapeHtml(localizeCrateName(c))} <span class="crate-count">(${counts[c.id] || 0})</span></button>`
    );
  });

  pills.push(`<button class="crate-pill new-btn" data-new-crate="1" type="button">${escapeHtml(t('newCrate'))}</button>`);
  crateBarEl.innerHTML = pills.join('');

  crateBarEl.querySelectorAll('[data-crate-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.getAttribute('data-crate-id') || 'all';
      if (nextId !== activeCrateId) {
        activeCrateId = nextId;
        closeCrateEditor();
        renderCrateBar();
        updateLocalLibraryUI();
        renderLikedList();
        savePopupState();
      }
    });
  });

  const newBtn = crateBarEl.querySelector('[data-new-crate="1"]');
  if (newBtn) {
    newBtn.addEventListener('click', () => openCrateEditor('create', ''));
  }

  const isCustomCrate = activeCrateId !== 'all' && activeCrateId !== (CrateStore?.DEFAULT_CRATE_ID || 'default');
  if (crateManageBar) {
    crateManageBar.classList.toggle('visible', isCustomCrate);
    if (isCustomCrate && crateActiveNameEl) {
      crateActiveNameEl.textContent = isEn()
        ? `📁 Crate: ${getActiveCrateName()}`
        : `📁 当前歌单：${getActiveCrateName()}`;
    }
  }
  if (crateToolbarLabel) {
    const cnt = getActiveCrateTracks().length;
    crateToolbarLabel.textContent = `${getActiveCrateName()} (${cnt})`;
  }
}

// ==========================================
// Feature #4: Interactive Camelot Wheel
// ==========================================
function handleWheelSelectKey(nextKey) {
  wheelSelectedKey = nextKey || null;
  if (wheelSelectedKey) {
    matchRefTrack = null;
    matchOnlyCompatible = false;
    wheelOnlyCompatible = true;
  }
  renderPreview();
  renderLikedList();
  savePopupState();
}

function renderCamelotWheels() {
  if (!CamelotWheel) return;
  const crateTracks = getActiveCrateTracks().map((t) => ({
    ...t,
    analysis: getAnalysisFor(t)
  }));

  const statusText = wheelSelectedKey
    ? (isEn()
      ? `Filter: ${wheelSelectedKey} (${CamelotWheel.KEY_NAMES[wheelSelectedKey] || ''}) · Click again or center to clear`
      : `当前筛选：${wheelSelectedKey} (${CamelotWheel.KEY_NAMES[wheelSelectedKey] || ''}) · 点击选中扇区或圆心清除`)
    : (isEn()
      ? `Click any key sector to filter "${getActiveCrateName()}"`
      : `点击任意调性扇区筛选「${getActiveCrateName()}」`);

  if (wbWheelContainer && isFullView) {
    CamelotWheel.renderWheel(wbWheelContainer, {
      tracks: crateTracks,
      selectedKey: wheelSelectedKey,
      onSelectKey: handleWheelSelectKey
    });
    if (wbWheelStatus) wbWheelStatus.textContent = statusText;
    if (wbWheelClearBtn) wbWheelClearBtn.style.display = wheelSelectedKey ? 'inline-block' : 'none';
  }

  if (!isFullView) {
    if (popupWheelBox) {
      popupWheelBox.classList.toggle('visible', popupWheelOpen);
    }
    if (wheelToggleBtn) {
      wheelToggleBtn.classList.toggle('active', popupWheelOpen || Boolean(wheelSelectedKey));
      wheelToggleBtn.textContent = wheelSelectedKey ? `🎡 ${wheelSelectedKey}` : `🎡 ${t('wheelBtn')}`;
    }
    if (popupWheelOpen && popupWheelContainer) {
      CamelotWheel.renderWheel(popupWheelContainer, {
        tracks: crateTracks,
        selectedKey: wheelSelectedKey,
        onSelectKey: handleWheelSelectKey
      });
      if (popupWheelStatus) popupWheelStatus.textContent = statusText;
      if (popupWheelClearBtn) popupWheelClearBtn.style.display = wheelSelectedKey ? 'inline-block' : 'none';
    }
  }
}

if (wheelToggleBtn) {
  wheelToggleBtn.addEventListener('click', () => {
    popupWheelOpen = !popupWheelOpen;
    renderCamelotWheels();
    savePopupState();
  });
}
if (wbWheelClearBtn) {
  wbWheelClearBtn.addEventListener('click', () => handleWheelSelectKey(null));
}
if (popupWheelClearBtn) {
  popupWheelClearBtn.addEventListener('click', () => handleWheelSelectKey(null));
}

// ==========================================
// DJ Harmonic Matching & Likes & Audio Control
// ==========================================
function countCompatibleInCrate(refTrack) {
  const refAnalysis = getAnalysisFor(refTrack);
  if (!Harmony || !refAnalysis || (!refAnalysis.camelot && !refAnalysis.bpm)) return 0;
  const crateTracks = getActiveCrateTracks();
  let count = 0;
  for (const t of crateTracks) {
    if (refTrack && t.id === refTrack.id) continue;
    const candAnalysis = getAnalysisFor(t);
    if (!candAnalysis) continue;
    const ev = Harmony.evaluateMatch(refAnalysis, candAnalysis);
    if (ev.compatible) count += 1;
  }
  return count;
}

function setMatchReference(track, { switchToLiked = false, filterOnly = null } = {}) {
  if (!track) {
    matchRefTrack = null;
    matchOnlyCompatible = false;
    renderPreview();
    renderLikedList();
    savePopupState();
    return;
  }

  if (!switchToLiked && matchRefTrack && matchRefTrack.id === track.id) {
    matchRefTrack = null;
    matchOnlyCompatible = false;
    renderPreview();
    renderLikedList();
    savePopupState();
    return;
  }

  // Setting a reference track clears wheel filter so filters never conflict
  wheelSelectedKey = null;

  const analysis = getAnalysisFor(track);
  matchRefTrack = {
    id: track.id,
    title: track.title,
    artist: track.artist,
    analysis
  };

  if (typeof filterOnly === 'boolean') {
    matchOnlyCompatible = filterOnly;
  } else if (switchToLiked) {
    matchOnlyCompatible = countCompatibleInCrate(track) > 0;
  }

  if (switchToLiked) {
    setActiveTab('liked', false);
  }
  renderPreview();
  renderLikedList();
  savePopupState();
}

async function toggleLikeTrack(track, { forceAdd = false } = {}) {
  if (!track || !track.id) return;
  const defaultCrateId = CrateStore ? CrateStore.DEFAULT_CRATE_ID : 'default';
  const isCustomActive = activeCrateId !== 'all' && activeCrateId !== defaultCrateId;
  const exists = isTrackLiked(track.id);

  let next;
  if (exists && !forceAdd) {
    next = likedTracks.filter((t) => t.id !== track.id);
    if (matchRefTrack && matchRefTrack.id === track.id) {
      matchRefTrack = null;
      matchOnlyCompatible = false;
    }
  } else if (exists && forceAdd) {
    // Already liked: ensure it's also included in the active custom crate if one is selected
    if (isCustomActive && CrateStore) {
      const existing = likedTracks.find((t) => t.id === track.id);
      const existingCrates = CrateStore.normalizeTrack(existing).crateIds;
      if (!existingCrates.includes(activeCrateId)) {
        next = CrateStore.setTrackCrates(likedTracks, track.id, [...existingCrates, activeCrateId]);
      } else {
        next = likedTracks;
      }
    } else {
      next = likedTracks;
    }
  } else {
    const listenUrl = isDirectSongUrl(track.externalUrl) ? track.externalUrl : '';
    const targetCrateIds = isCustomActive ? [defaultCrateId, activeCrateId] : [defaultCrateId];
    const analysis = getAnalysisFor(track);
    const rawEntry = {
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: track.album || '',
      genre: track.genre || '',
      genres: Array.isArray(track.genres) ? track.genres : [],
      artwork: track.artwork || '',
      previewUrl: track.previewUrl || '',
      externalUrl: track.externalUrl || '',
      listenUrl,
      directLinks: getDirectLinksFor(track),
      analysis,
      source: track.source || '',
      query: currentQuery || `${track.title} ${track.artist}`,
      savedAt: Date.now(),
      crateIds: targetCrateIds,
      energy: Number(track.energy) > 0 ? track.energy : (analysis?.energy || 0),
      tags: Array.isArray(track.tags) && track.tags.length > 0
        ? [...track.tags]
        : (Array.isArray(analysis?.suggestedTags) ? [...analysis.suggestedTags] : []),
      note: track.note || ''
    };
    const entry = CrateStore ? CrateStore.normalizeTrack(rawEntry) : rawEntry;
    next = [entry, ...likedTracks.filter((t) => t.id !== track.id)];
    if (listenUrl) {
      await copyUrlOnly(listenUrl);
    }
  }

  likedTracks = next;
  persistCrateState({ likedTracks: next });
  recomputeLocalMatches();
  renderCrateBar();
  renderPreview();
  renderLikedList();
  renderScannerList();
}

async function playOrToggleTrack(track, { resetTranspose = false } = {}) {
  if (!track?.previewUrl) return;
  if (playingTrackId === track.id && !resetTranspose) {
    chrome.runtime.sendMessage({
      type: 'AUDIO_CONTROL',
      action: 'TOGGLE',
      fromPopup: true
    }).catch(() => {});
    return;
  }
  if (resetTranspose) {
    currentTranspose = 0;
  }
  playingTrackId = track.id;
  isPaused = false;
  renderPreview();
  renderLikedList();
  renderScannerList();
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'PLAY',
    fromPopup: true,
    payload: {
      url: track.previewUrl,
      trackId: track.id,
      volume: stored.volume ?? 0.8,
      playbackRate: currentPlaybackRate,
      preservesPitch: currentPreservesPitch,
      ...(resetTranspose ? { resetTranspose: true } : {})
    }
  }).catch(() => {});
}

function sendPitchUpdate() {
  chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'SET_PLAYBACK_RATE',
    fromPopup: true,
    payload: {
      rate: currentPlaybackRate,
      preservesPitch: currentPreservesPitch
    }
  }).catch(() => {});
}

function sendTransposeUpdate() {
  chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'SET_TRANSPOSE',
    fromPopup: true,
    payload: {
      semitones: currentTranspose
    }
  }).catch(() => {});
}

function sendSkipDelta(deltaSec) {
  chrome.runtime.sendMessage({
    type: 'AUDIO_CONTROL',
    action: 'SKIP',
    fromPopup: true,
    payload: { deltaSec }
  }).catch(() => {});
}

// ==========================================
// Tabs, Sort Bar & Backfill Listeners
// ==========================================
tabLiked.addEventListener('click', () => setActiveTab('liked', true));
tabScanner.addEventListener('click', () => setActiveTab('scanner', true));
if (tabTransposer) {
  tabTransposer.addEventListener('click', () => setActiveTab('transposer', true));
}
tabSettings.addEventListener('click', () => setActiveTab('settings', true));

if (transposerMountEl && window.QmpTransposerUI && typeof window.QmpTransposerUI.mount === 'function') {
  transposerController = window.QmpTransposerUI.mount(transposerMountEl);
}

if (searchInput) {
  searchInput.addEventListener('input', () => savePopupState());
}

function updateSortBarUI() {
  if (!likedSortBar) return;
  const bpmLabel = t('sortBpm');
  likedSortBar.querySelectorAll('.sort-pill').forEach((btn) => {
    const mode = btn.getAttribute('data-sort');
    btn.classList.toggle('active', mode === likedSortMode);
    if (mode === 'bpm') {
      btn.textContent = mode === likedSortMode
        ? (bpmSortDesc ? `⚡ ${bpmLabel}↓` : `⚡ ${bpmLabel}↑`)
        : `⚡ ${bpmLabel}`;
    }
  });
}

if (likedSortBar) {
  likedSortBar.querySelectorAll('.sort-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-sort') || 'recent';
      if (mode === 'bpm' && likedSortMode === 'bpm') {
        bpmSortDesc = !bpmSortDesc;
      } else if (mode === 'bpm') {
        bpmSortDesc = false;
      }
      likedSortMode = mode;
      if (matchRefTrack && mode !== 'smart') {
        matchRefTrack = null;
        matchOnlyCompatible = false;
      }
      updateSortBarUI();
      renderPreview();
      renderLikedList();
      savePopupState();
    });
  });
}

async function backfillMissingAnalysis() {
  if (isBackfillingDj) return;
  const targets = getActiveCrateTracks().filter((t) => trackNeedsFullAnalysis(t));
  if (targets.length === 0) return;

  isBackfillingDj = true;
  if (backfillDjBtn) {
    backfillDjBtn.disabled = true;
    backfillDjBtn.textContent = t('analyzingProgress', { done: 0, total: targets.length });
  }
  for (let i = 0; i < targets.length; i++) {
    if (backfillDjBtn) {
      backfillDjBtn.textContent = t('analyzingProgress', { done: i + 1, total: targets.length });
    }
    await analyzeTrackAudio(targets[i], { force: true });
  }
  isBackfillingDj = false;
  if (backfillDjBtn) {
    backfillDjBtn.disabled = false;
    backfillDjBtn.textContent = t('backfillBtn');
  }
  renderLikedList();
}

// ==========================================
// Batch Select & Import to New / Existing Crate
// ==========================================
function showBatchToast(msg) {
  if (!batchStatusToast) return;
  batchStatusToast.textContent = msg;
  batchStatusToast.style.display = 'block';
  if (batchToastTimer) clearTimeout(batchToastTimer);
  batchToastTimer = setTimeout(() => {
    if (batchStatusToast) batchStatusToast.style.display = 'none';
  }, 2400);
}

function updateBatchBarUI() {
  if (!batchActionBar) return;
  batchActionBar.classList.toggle('visible', batchSelectMode);
  if (batchSelectToggleBtn) {
    batchSelectToggleBtn.classList.toggle('active', batchSelectMode);
    batchSelectToggleBtn.textContent = batchSelectMode ? `☑ ${t('exitBatch')}` : `☑ ${t('batchSelect')}`;
  }
  if (!batchSelectMode) return;

  // Keep only selected IDs that still exist in likedTracks
  const validSet = new Set(likedTracks.map((t) => t.id));
  for (const id of Array.from(batchSelectedIds)) {
    if (!validSet.has(id)) batchSelectedIds.delete(id);
  }

  if (batchSelectedCountEl) {
    batchSelectedCountEl.textContent = isEn()
      ? `${batchSelectedIds.size} / ${lastRenderedTrackIds.length} selected`
      : `已选 ${batchSelectedIds.size} / ${lastRenderedTrackIds.length} 首`;
  }
  if (batchSelectAllBtn) {
    const allVisibleSelected = lastRenderedTrackIds.length > 0 && lastRenderedTrackIds.every((id) => batchSelectedIds.has(id));
    batchSelectAllBtn.textContent = allVisibleSelected
      ? t('deselectAll')
      : `${t('selectAll')} (${lastRenderedTrackIds.length})`;
  }
  if (batchTargetCrateSelect) {
    const prevVal = batchTargetCrateSelect.value;
    batchTargetCrateSelect.innerHTML = crates.map((c) =>
      `<option value="${escapeHtml(c.id)}">${escapeHtml(localizeCrateName(c))}</option>`
    ).join('');
    if (prevVal && crates.some((c) => c.id === prevVal)) {
      batchTargetCrateSelect.value = prevVal;
    } else {
      const other = crates.find((c) => c.id !== activeCrateId);
      if (other) batchTargetCrateSelect.value = other.id;
    }
  }
  const defaultCrateId = CrateStore ? CrateStore.DEFAULT_CRATE_ID : 'default';
  const effectiveSourceCrateId = activeCrateId === 'all' ? defaultCrateId : activeCrateId;
  const sourceCrateName = effectiveSourceCrateId === defaultCrateId ? t('defaultCrate') : getActiveCrateName();

  if (batchMoveToCrateBtn) {
    batchMoveToCrateBtn.style.display = 'inline-block';
    batchMoveToCrateBtn.title = isEn()
      ? `Move selected tracks to target crate and remove from "${sourceCrateName}"`
      : `把已选歌曲移入目标歌单，并同时从「${sourceCrateName}」移出`;
  }
  if (batchRemoveSourceWrap) {
    batchRemoveSourceWrap.style.display = 'flex';
  }
  if (batchRemoveSourceLabel) {
    batchRemoveSourceLabel.textContent = t('removeFromSource', { name: sourceCrateName });
  }
  if (batchRemoveDefaultBtn) {
    batchRemoveDefaultBtn.style.display = 'inline-block';
  }
}

function enterBatchSelectWithVisible({ focusNewName = false } = {}) {
  batchSelectMode = true;
  batchSelectedIds = new Set(lastRenderedTrackIds);
  renderLikedList();
  if (focusNewName && batchNewCrateInput) {
    batchNewCrateInput.focus();
  }
}

function exitBatchSelect() {
  batchSelectMode = false;
  batchSelectedIds.clear();
  renderLikedList();
}

function handleBatchCreateAndImport() {
  if (!CrateStore) return;
  const ids = Array.from(batchSelectedIds);
  if (ids.length === 0) {
    showBatchToast('请先勾选至少 1 首歌曲');
    return;
  }
  const name = (batchNewCrateInput?.value || '').trim();
  if (!name) {
    showBatchToast('请输入新歌单名称');
    if (batchNewCrateInput) batchNewCrateInput.focus();
    return;
  }

  const defaultCrateId = CrateStore.DEFAULT_CRATE_ID;
  const effectiveSourceCrateId = activeCrateId === 'all' ? defaultCrateId : activeCrateId;
  const sourceName = effectiveSourceCrateId === defaultCrateId ? '默认收藏' : getActiveCrateName();

  saveUndoSnapshot(`已将 ${ids.length} 首歌曲导入新歌单「${name}」${batchRemoveSourceChk?.checked ? `（并从「${sourceName}」移出）` : ''}`);

  const res = CrateStore.createCrate(crates, name);
  crates = res.crates;
  const newCrate = res.created;
  if (!newCrate) return;

  const removeFromCrateId = batchRemoveSourceChk?.checked ? effectiveSourceCrateId : null;
  likedTracks = CrateStore.batchAssignTracksToCrate(likedTracks, ids, newCrate.id, { removeFromCrateId });
  persistCrateState({ crates, likedTracks });
  if (batchNewCrateInput) batchNewCrateInput.value = '';
  activeCrateId = newCrate.id;
  batchSelectMode = false;
  batchSelectedIds.clear();
  renderCrateBar();
  renderLikedList();
  savePopupState();
}

function handleBatchAssignExisting({ move = false } = {}) {
  if (!CrateStore || !batchTargetCrateSelect) return;
  const ids = Array.from(batchSelectedIds);
  if (ids.length === 0) {
    showBatchToast('请先勾选至少 1 首歌曲');
    return;
  }
  const targetId = batchTargetCrateSelect.value;
  if (!targetId) return;

  const defaultCrateId = CrateStore.DEFAULT_CRATE_ID;
  const effectiveSourceCrateId = activeCrateId === 'all' ? defaultCrateId : activeCrateId;
  if (move && targetId === effectiveSourceCrateId) {
    showBatchToast('目标歌单与来源歌单相同，请选择其他歌单');
    return;
  }

  const targetCrate = crates.find((c) => c.id === targetId);
  const sourceName = effectiveSourceCrateId === defaultCrateId ? '默认收藏' : getActiveCrateName();
  if (move) {
    saveUndoSnapshot(`已将 ${ids.length} 首从「${sourceName}」移入「${targetCrate?.name || '目标歌单'}」`);
  }
  likedTracks = CrateStore.batchAssignTracksToCrate(likedTracks, ids, targetId, {
    removeFromCrateId: move ? effectiveSourceCrateId : null
  });
  persistCrateState({ likedTracks });
  showBatchToast(`✓ 已${move ? `从「${sourceName}」移入` : '加入'} ${ids.length} 首到「${targetCrate?.name || '目标歌单'}」`);
  renderCrateBar();
  renderLikedList();
  savePopupState();
}

function handleBatchRemoveFromDefault() {
  if (!CrateStore) return;
  const ids = Array.from(batchSelectedIds);
  if (ids.length === 0) {
    showBatchToast('请先勾选至少 1 首歌曲');
    return;
  }
  const defaultCrateId = CrateStore.DEFAULT_CRATE_ID;
  const res = CrateStore.batchRemoveFromCrate(likedTracks, ids, defaultCrateId);
  if (res.removedCount === 0) {
    showBatchToast(
      res.skippedCount > 0
        ? `所选 ${res.skippedCount} 首仅在「默认收藏」中，请先导入到其他歌单后再移出`
        : '所选歌曲已不在「默认收藏」中'
    );
    return;
  }
  saveUndoSnapshot(`已从「默认收藏」移出 ${res.removedCount} 首歌曲`);
  likedTracks = res.tracks;
  persistCrateState({ likedTracks });
  const extra = res.skippedCount > 0 ? `（另有 ${res.skippedCount} 首未归属其他歌单，已保留）` : '';
  showBatchToast(`✓ 已从「默认收藏」移出 ${res.removedCount} 首${extra}`);
  renderCrateBar();
  renderLikedList();
  savePopupState();
}

if (batchSelectToggleBtn) {
  batchSelectToggleBtn.addEventListener('click', () => {
    if (batchSelectMode) {
      exitBatchSelect();
    } else {
      enterBatchSelectWithVisible({ focusNewName: false });
    }
  });
}
if (batchSelectAllBtn) {
  batchSelectAllBtn.addEventListener('click', () => {
    const allVisibleSelected = lastRenderedTrackIds.length > 0 && lastRenderedTrackIds.every((id) => batchSelectedIds.has(id));
    if (allVisibleSelected) {
      lastRenderedTrackIds.forEach((id) => batchSelectedIds.delete(id));
    } else {
      lastRenderedTrackIds.forEach((id) => batchSelectedIds.add(id));
    }
    renderLikedList();
  });
}
if (batchInvertBtn) {
  batchInvertBtn.addEventListener('click', () => {
    lastRenderedTrackIds.forEach((id) => {
      if (batchSelectedIds.has(id)) batchSelectedIds.delete(id);
      else batchSelectedIds.add(id);
    });
    renderLikedList();
  });
}
if (batchExitBtn) {
  batchExitBtn.addEventListener('click', exitBatchSelect);
}
if (batchCreateImportBtn) {
  batchCreateImportBtn.addEventListener('click', handleBatchCreateAndImport);
}
if (batchNewCrateInput) {
  batchNewCrateInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleBatchCreateAndImport();
    }
  });
}
if (batchCopyToCrateBtn) {
  batchCopyToCrateBtn.addEventListener('click', () => handleBatchAssignExisting({ move: false }));
}
if (batchMoveToCrateBtn) {
  batchMoveToCrateBtn.addEventListener('click', () => handleBatchAssignExisting({ move: true }));
}
if (batchRemoveDefaultBtn) {
  batchRemoveDefaultBtn.addEventListener('click', handleBatchRemoveFromDefault);
}

if (backfillDjBtn) {
  backfillDjBtn.addEventListener('click', backfillMissingAnalysis);
}

if (likedListEl) {
  let scrollTimer = null;
  likedListEl.addEventListener('scroll', () => {
    savedScrollTop = likedListEl.scrollTop;
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => savePopupState(), 180);
  });
}

// ==========================================
// Feature #6: Customizable DJ Platforms Settings & Language Switching
// ==========================================
function renderPlatformSettings() {
  if (!platformSettingsGrid || !Platforms) return;
  const enabledSet = new Set(enabledPlatforms);

  platformSettingsGrid.innerHTML = Platforms.ALL_PLATFORMS.map((rawP) => {
    const p = localizePlatform(rawP);
    return `
      <label class="platform-opt">
        <input type="checkbox" data-platform-id="${escapeHtml(p.id)}" ${enabledSet.has(p.id) ? 'checked' : ''} />
        <span class="platform-opt-icon" style="color:${escapeHtml(p.color)};">${p.icon}</span>
        <span>${escapeHtml(p.name)}</span>
      </label>
    `;
  }).join('');

  platformSettingsGrid.querySelectorAll('input[data-platform-id]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const checkedIds = Array.from(platformSettingsGrid.querySelectorAll('input[data-platform-id]:checked'))
        .map((el) => el.getAttribute('data-platform-id'))
        .filter(Boolean);

      if (checkedIds.length === 0) {
        cb.checked = true;
        if (platformSettingsHint) {
          platformSettingsHint.textContent = isEn() ? 'Keep at least 1 platform enabled' : '至少保留 1 个音乐平台按钮';
          platformSettingsHint.style.color = '#fbbf24';
          setTimeout(() => {
            if (platformSettingsHint) {
              platformSettingsHint.textContent = t('enabledPlatformsHint');
              platformSettingsHint.style.color = '#64748b';
            }
          }, 1800);
        }
        return;
      }

      enabledPlatforms = checkedIds;
      chrome.storage.sync.set({ enabledPlatforms });
      renderPreview();
      renderLikedList();
    });
  });
}

function updateTokenStatus(rawVal) {
  if (!tokenStatusEl) return;
  const val = String(rawVal || '').trim();
  if (val && val.toLowerCase() !== 'test') {
    const tail = val.length > 4 ? val.slice(-4) : val;
    tokenStatusEl.textContent = isEn()
      ? `✓ Custom token saved (ending …${tail})`
      : `✓ 已保存自定义 Token（尾号 ${tail}）`;
    tokenStatusEl.style.color = '#4ade80';
  } else {
    tokenStatusEl.textContent = isEn()
      ? 'Using default test trial channel (daily limit)'
      : '当前使用默认 test 试用通道（每日限次）';
    tokenStatusEl.style.color = '#64748b';
  }
}

function updateEngineUI(engine) {
  const isAcr = engine !== 'audd';
  if (acrcloudBox) acrcloudBox.style.display = isAcr ? 'flex' : 'none';
  if (auddBox) auddBox.style.display = isAcr ? 'none' : 'flex';
}

function updateAcrStatus(host, key, secret) {
  if (!acrStatusEl) return;
  if (host && key && secret) {
    acrStatusEl.textContent = isEn()
      ? `✓ ACRCloud configured (${host})`
      : `✓ 已配置 ACRCloud（${host}）`;
    acrStatusEl.style.color = '#4ade80';
  } else {
    acrStatusEl.textContent = isEn()
      ? 'Create an Audio Recognition project at console.acrcloud.com and enter the 3 fields above'
      : '请在 console.acrcloud.com 创建 Audio Recognition 项目并填入以上 3 项';
    acrStatusEl.style.color = '#64748b';
  }
}

function updateRepasteBtnLabel() {
  if (!scannerRepasteBtn) return;
  scannerRepasteBtn.textContent = isEn() ? '📋 Re-paste' : '📋 重新粘贴';
}

function applyLanguage(lang, { persist = false } = {}) {
  const normalized = I18n && typeof I18n.setLang === 'function'
    ? I18n.setLang(lang)
    : (String(lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh');
  currentLanguage = normalized;

  if (optLanguage) {
    optLanguage.value = normalized;
  }
  if (I18n && typeof I18n.applyDomTranslations === 'function') {
    I18n.applyDomTranslations(document, normalized);
  }
  updateRepasteBtnLabel();

  if (transposerController && typeof transposerController.refreshLanguage === 'function') {
    transposerController.refreshLanguage(normalized);
  }

  if (persist) {
    chrome.storage.sync.set({ language: normalized });
  }

  renderPlatformSettings();
  updateSortBarUI();
  updateClearButtonLabel();
  updateBatchBarUI();
  updateLocalLibraryUI();
  renderCrateBar();
  renderCamelotWheels();
  renderAutoMixBar();
  renderPreview();
  renderLikedList();
  renderScannerList();
  updateExportSummary();
  updateTokenStatus(optAuddToken?.value);
  updateAcrStatus(optAcrHost?.value?.trim(), optAcrKey?.value?.trim(), optAcrSecret?.value?.trim());
  if (!isRecognizing && recognizeLabel) {
    recognizeLabel.textContent = t('recognizeBtn');
  }
}

if (langToggleBtn) {
  langToggleBtn.addEventListener('click', () => {
    const nextLang = getCurrentLang() === 'en' ? 'zh' : 'en';
    applyLanguage(nextLang, { persist: true });
  });
}

if (optLanguage) {
  optLanguage.addEventListener('change', () => {
    applyLanguage(optLanguage.value, { persist: true });
  });
}

// Load saved sync settings
chrome.storage.sync.get(DEFAULT_SETTINGS, (s) => {
  if (chrome.runtime.lastError || !s) return;
  optTrigger.checked = Boolean(s.showFloatingTrigger);
  optAutoplay.checked = Boolean(s.autoPlay);
  optRegion.value = s.region || 'auto';

  if (Array.isArray(s.enabledPlatforms) && s.enabledPlatforms.length > 0) {
    enabledPlatforms = s.enabledPlatforms;
  } else {
    enabledPlatforms = [...DEFAULT_ENABLED_PLATFORMS];
  }

  const engine = s.recEngine || 'acrcloud';
  if (optRecEngine) optRecEngine.value = engine;
  updateEngineUI(engine);

  const savedHost = (s.acrHost || '').trim();
  const savedKey = (s.acrAccessKey || '').trim();
  const savedSecret = (s.acrAccessSecret || '').trim();
  if (optAcrHost) optAcrHost.value = savedHost;
  if (optAcrKey) optAcrKey.value = savedKey;
  if (optAcrSecret) optAcrSecret.value = savedSecret;

  const savedToken = (s.auddToken || '').trim();
  if (optAuddToken) optAuddToken.value = savedToken;

  applyLanguage(s.language || 'zh', { persist: false });
});

// Load crates + likedTracks + local library index
(async function initStorageData() {
  try {
    if (CrateStore) {
      const state = await CrateStore.loadCrateState();
      crates = state.crates;
      likedTracks = state.likedTracks;
    } else {
      const stored = await chrome.storage.local.get({ likedTracks: [] });
      likedTracks = Array.isArray(stored.likedTracks) ? stored.likedTracks : [];
    }

    if (LocalLibrary) {
      localLibraryIndex = await LocalLibrary.loadLocalLibraryIndex();
    }

    recomputeLocalMatches();
    renderCrateBar();
    renderLikedList();
    renderScannerList();

    // Resolve direct links in background for any liked tracks missing them
    likedTracks.forEach((trItem) => {
      if (!trItem.directLinks || Object.keys(trItem.directLinks).length === 0) {
        resolveLinksForTrack(trItem);
      }
    });
  } catch (err) {
    console.warn('[QMP] initStorageData failed:', err);
  }
})();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    let changed = false;
    if (changes.crates && CrateStore) {
      crates = CrateStore.normalizeCrates(changes.crates.newValue);
      changed = true;
    }
    if (changes.likedTracks) {
      const raw = Array.isArray(changes.likedTracks.newValue) ? changes.likedTracks.newValue : [];
      likedTracks = CrateStore ? raw.map(CrateStore.normalizeTrack) : raw;
      changed = true;
    }
    if (LocalLibrary && changes[LocalLibrary.STORAGE_KEY]) {
      localLibraryIndex = changes[LocalLibrary.STORAGE_KEY].newValue || null;
      changed = true;
    }
    if (changed) {
      recomputeLocalMatches();
      renderCrateBar();
      renderLikedList();
      if (currentTrack) renderPreview();
      renderScannerList();
    }
  }
  if (area === 'sync') {
    if (changes.enabledPlatforms) {
      const nextPlats = changes.enabledPlatforms.newValue;
      if (Array.isArray(nextPlats) && nextPlats.length > 0) {
        enabledPlatforms = nextPlats;
        renderPlatformSettings();
        renderPreview();
        renderLikedList();
      }
    }
    if (changes.language) {
      const nextLang = changes.language.newValue || 'zh';
      if (nextLang !== getCurrentLang()) {
        applyLanguage(nextLang, { persist: false });
      }
    }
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
if (optRecEngine) {
  optRecEngine.addEventListener('change', () => {
    const engine = optRecEngine.value;
    chrome.storage.sync.set({ recEngine: engine });
    updateEngineUI(engine);
  });
}
if (optAcrHost && optAcrKey && optAcrSecret) {
  const saveAcr = () => {
    const host = optAcrHost.value.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
    const key = optAcrKey.value.trim();
    const secret = optAcrSecret.value.trim();
    chrome.storage.sync.set({ acrHost: host, acrAccessKey: key, acrAccessSecret: secret });
    updateAcrStatus(host, key, secret);
  };
  [optAcrHost, optAcrKey, optAcrSecret].forEach((el) => {
    el.addEventListener('input', saveAcr);
    el.addEventListener('change', saveAcr);
  });
}
if (acrLink) {
  acrLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://console.acrcloud.com/' });
  });
}
if (optAuddToken) {
  const saveToken = () => {
    const val = optAuddToken.value.trim();
    chrome.storage.sync.set({ auddToken: val });
    updateTokenStatus(val);
  };
  optAuddToken.addEventListener('input', saveToken);
  optAuddToken.addEventListener('change', saveToken);
}
if (auddLink) {
  auddLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://dashboard.audd.io/' });
  });
}

// ==========================================
// 听音识曲 (Tab Audio Capture + ACRCloud / AudD)
// ==========================================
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
  if (recognizeLabel) recognizeLabel.textContent = t('recognizeBtn');
}

async function signAcrCloud(accessKey, accessSecret, timestamp) {
  const stringToSign = `POST\n/v1/identify\n${accessKey}\naudio\n1\n${timestamp}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(accessSecret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(stringToSign));
  const bytes = new Uint8Array(sigBuf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

async function identifyWithAcrCloud(blob) {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const host = ((optAcrHost?.value || '').trim() || (stored.acrHost || '').trim())
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '');
  const accessKey = (optAcrKey?.value || '').trim() || (stored.acrAccessKey || '').trim();
  const accessSecret = (optAcrSecret?.value || '').trim() || (stored.acrAccessSecret || '').trim();

  if (!host || !accessKey || !accessSecret) {
    throw new Error('请先在「⚙ 设置」填入 ACRCloud 的 Host、Access Key 和 Access Secret');
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await signAcrCloud(accessKey, accessSecret, timestamp);

  const formData = new FormData();
  formData.append('sample', blob, 'snippet.webm');
  formData.append('sample_bytes', String(blob.size));
  formData.append('access_key', accessKey);
  formData.append('data_type', 'audio');
  formData.append('signature_version', '1');
  formData.append('signature', signature);
  formData.append('timestamp', timestamp);

  const res = await fetch(`https://${host}/v1/identify`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(`ACRCloud HTTP ${res.status}`);
  return await res.json();
}

async function identifyAudioBlob(blob) {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const inputVal = (optAuddToken?.value || '').trim();
  const savedVal = (stored.auddToken || '').trim();
  const customToken = inputVal || savedVal;
  const usingCustomToken = Boolean(customToken && customToken.toLowerCase() !== 'test');
  const token = usingCustomToken ? customToken : 'test';

  const formData = new FormData();
  formData.append('api_token', token);
  formData.append('file', blob, 'snippet.webm');
  formData.append('return', 'apple_music,spotify,deezer');

  const res = await fetch('https://api.audd.io/', {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return { data, usingCustomToken };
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
    if (!isRecognizing) return;

    recognizeLabel.textContent = '正在识别曲目…';
    previewBox.innerHTML = `<div class="status-msg">音频采集完成，正在识别歌曲…</div>`;

    const storedSettings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
    const engine = optRecEngine?.value || storedSettings.recEngine || 'acrcloud';

    let title = '';
    let artist = '';
    let album = '';
    let genre = '';
    let genres = [];
    let artwork = '';
    let previewUrl = '';
    let primaryUrl = '';
    let primarySource = '';
    const directLinks = {};

    if (engine === 'acrcloud') {
      const acr = await identifyWithAcrCloud(blob);
      const statusCode = acr?.status?.code;
      if (statusCode === 1001) {
        previewBox.innerHTML = `<div class="status-msg">未识别到歌曲，请确保当前标签页正在播放清晰人声或旋律后重试</div>`;
        resetRecognizeBtn();
        return;
      }
      if (statusCode !== 0) {
        throw new Error(`ACRCloud 识曲报错（${statusCode ?? '未知'}）：${acr?.status?.msg || '请检查 Host / Key / Secret'}`);
      }
      const m = acr?.metadata?.music?.[0];
      if (!m || !m.title) {
        previewBox.innerHTML = `<div class="status-msg">未识别到歌曲，请稍后重试</div>`;
        resetRecognizeBtn();
        return;
      }
      title = m.title;
      artist = (m.artists || []).map((a) => a.name).filter(Boolean).join(', ') || 'Unknown Artist';
      album = m.album?.name || '';
      genres = Array.isArray(m.genres) ? m.genres.map((g) => g?.name).filter(Boolean) : [];
      genre = genres[0] || '';

      const spotifyId = m.external_metadata?.spotify?.track?.id;
      const deezerId = m.external_metadata?.deezer?.track?.id;
      if (spotifyId) directLinks.spotify = `https://open.spotify.com/track/${spotifyId}`;
      if (deezerId) directLinks.deezer = `https://www.deezer.com/track/${deezerId}`;

      primaryUrl = directLinks.spotify || directLinks.deezer || '';
      primarySource = directLinks.spotify ? 'Spotify' : (directLinks.deezer ? 'Deezer' : 'ACRCloud');

      try {
        const searchRes = await chrome.runtime.sendMessage({
          type: 'SEARCH_TRACKS',
          query: `${artist} - ${title}`
        });
        const best = searchRes?.ok && searchRes.tracks?.[0];
        if (best) {
          artwork = best.artwork || '';
          previewUrl = best.previewUrl || '';
          if (!primaryUrl && isDirectSongUrl(best.externalUrl)) {
            primaryUrl = best.externalUrl;
            primarySource = best.source || primarySource;
          }
          if (best.externalUrl?.includes('apple.com')) directLinks.appleMusic = best.externalUrl;
          if (!directLinks.deezer && best.externalUrl?.includes('deezer.com')) directLinks.deezer = best.externalUrl;
        }
      } catch {
        // Enrichment is optional
      }
    } else {
      const { data, usingCustomToken } = await identifyAudioBlob(blob);

      if (data?.status === 'error') {
        const code = data?.error?.error_code;
        const rawMsg = data?.error?.error_message || '识曲服务返回错误';
        if (usingCustomToken) {
          if (code === 900) {
            throw new Error(`自定义 AudD Token 无效（错误码 900：${rawMsg}），请核对是否复制完整`);
          }
          if (code === 901 || code === 902) {
            throw new Error(`你的 AudD Token 额度已用完或未激活（错误码 ${code}：${rawMsg}），请到 dashboard.audd.io 检查或切换 ACRCloud 引擎`);
          }
          throw new Error(`AudD 识曲报错（${code || '未知'}）：${rawMsg}`);
        } else {
          if (code === 900 || code === 901 || code === 902) {
            throw new Error(`默认 test 试用额度已用完（${rawMsg}），请在「⚙ 设置」配置 ACRCloud 或 AudD`);
          }
          throw new Error(rawMsg);
        }
      }

      const r = data?.result;
      if (!r || !r.title) {
        previewBox.innerHTML = `<div class="status-msg">未识别到歌曲，请确保当前标签页正在播放清晰人声或旋律后重试</div>`;
        resetRecognizeBtn();
        return;
      }

      if (isDirectSongUrl(r.spotify?.external_urls?.spotify)) {
        directLinks.spotify = r.spotify.external_urls.spotify;
      }
      if (isDirectSongUrl(r.apple_music?.url)) {
        directLinks.appleMusic = r.apple_music.url;
      }
      if (isDirectSongUrl(r.deezer?.link)) {
        directLinks.deezer = r.deezer.link;
      }

      title = r.title;
      artist = r.artist || 'Unknown Artist';
      album = r.album || '';
      genres = Array.isArray(r.apple_music?.genreNames) ? r.apple_music.genreNames.filter(Boolean) : [];
      genre = genres[0] || '';
      primaryUrl = directLinks.appleMusic || directLinks.deezer || directLinks.spotify || (isDirectSongUrl(r.song_link) ? r.song_link : '');
      primarySource = directLinks.appleMusic
        ? 'Apple Music'
        : directLinks.deezer
          ? 'Deezer'
          : directLinks.spotify
            ? 'Spotify'
            : 'AudD 识曲';

      previewUrl =
        r.apple_music?.previews?.[0]?.url ||
        r.deezer?.preview ||
        r.spotify?.preview_url ||
        '';
      artwork =
        r.apple_music?.artwork?.url?.replace('{w}', '200').replace('{h}', '200') ||
        r.spotify?.album?.images?.[0]?.url ||
        r.deezer?.album?.cover_medium ||
        '';
    }

    const trackId = `${engine}-${title}-${artist}`.toLowerCase().replace(/\s+/g, '-');
    currentQuery = `${artist} - ${title}`;
    searchInput.value = currentQuery;
    currentTrack = {
      id: trackId,
      title,
      artist,
      album,
      genre,
      genres,
      artwork,
      previewUrl,
      externalUrl: primaryUrl,
      source: primarySource
    };
    resolvedLinksByTrack[trackId] = directLinks;

    renderPreview();
    savePopupState();
    resolveLinksForTrack(currentTrack);

    if (currentTrack.previewUrl) {
      analyzeTrackAudio(currentTrack);
    } else if (window.QmpAudioAnalyzer) {
      blob.arrayBuffer()
        .then((buf) => window.QmpAudioAnalyzer.analyzeArrayBuffer(buf, { title, artist, album, genre, genres }))
        .then((analysis) => {
          if (analysis && (analysis.bpm || analysis.key || analysis.energy)) {
            analysisByTrack[trackId] = analysis;
            if (currentTrack?.id === trackId) {
              renderPreview();
              savePopupState();
            }
          }
        })
        .catch(() => {});
    }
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

// ==========================================
// Preview Box Rendering (with Local DJ Waveform, Pitch Bar & Platforms)
// ==========================================
function renderDjPills(track, { showMatchBtn = false, isPreviewCard = false, localMatch = null } = {}) {
  if (!track) return '';
  const analysis = getAnalysisFor(track);
  const isAnalyzing = analyzingTrackIds.has(track.id);
  const pills = [];

  if (isAnalyzing) {
    pills.push(`<span class="dj-pill loading">${escapeHtml(t('analyzingAudio'))}</span>`);
  } else if (!analysis) {
    if (!isPreviewCard && track.previewUrl) {
      pills.push(`<button class="analyze-mini-btn analyze-one-btn" data-track-id="${escapeHtml(track.id)}" type="button">⚡ ${escapeHtml(t('analyzeBtn'))}</button>`);
    }
  } else {
    if (analysis.bpm) {
      pills.push(`<span class="dj-pill bpm" title="${isEn() ? 'Estimated BPM' : '估算速度'}">⚡ ${analysis.bpm} BPM</span>`);
    }
    if (analysis.key) {
      const canMatch = Boolean(analysis.camelot);
      pills.push(
        `<span class="dj-pill key ${canMatch ? 'clickable key-match-pill' : ''}" data-track-id="${escapeHtml(track.id)}" data-is-preview="${isPreviewCard ? '1' : '0'}" title="${isEn() ? `Camelot ${escapeHtml(analysis.camelot || '')} (Click to find harmonic matches)` : `Camelot 调性码 ${escapeHtml(analysis.camelot || '')}（点击设为基准曲找匹配）`}">🎹 ${escapeHtml(analysis.camelot || '')} · ${escapeHtml(analysis.key)}</span>`
      );
    }
    if (isPreviewCard && analysis.energy) {
      pills.push(`<span class="dj-pill energy-auto" title="${isEn() ? `Auto-estimated energy (${analysis.energy}/5)` : `根据音频自动估算能量 (${analysis.energy}/5)`}">🔥 E${analysis.energy}</span>`);
    }
    if (isPreviewCard && Array.isArray(analysis.suggestedTags)) {
      analysis.suggestedTags.forEach((tg) => {
        pills.push(`<span class="dj-pill style-auto" title="${isEn() ? 'Auto-detected vibe tag' : '自动识别风格标签'}">#${escapeHtml(tg)}</span>`);
      });
    }

    if (showMatchBtn && (analysis.camelot || analysis.bpm)) {
      const isRef = matchRefTrack && matchRefTrack.id === track.id;
      const compatCount = countCompatibleInCrate(track);
      if (isPreviewCard) {
        pills.push(
          `<button class="match-trigger-btn preview-match-btn ${isRef ? 'active' : ''}" type="button" title="${escapeHtml(t('crateMatchesTitle'))}">🎯 ${escapeHtml(t('crateMatchesCount', { n: compatCount }))}</button>`
        );
      } else {
        pills.push(
          `<button class="match-trigger-btn liked-match-btn ${isRef ? 'active' : ''}" data-track-id="${escapeHtml(track.id)}" type="button" title="${isRef ? (isEn() ? 'Clear reference track' : '取消基准曲') : (isEn() ? 'Find harmonically compatible tracks' : '以此歌为基准，找出所有调性/速度匹配的曲目')}">${isRef ? `🎯 ${escapeHtml(t('refTrack'))}` : `🎯 ${escapeHtml(t('findMatches'))} (${compatCount})`}</button>`
        );
      }
    }
  }

  if (localMatch && localMatch.relativePath) {
    const confPct = Math.round((localMatch.confidence || 0) * 100);
    pills.push(
      `<span class="dj-pill local-hit" title="${isEn() ? `Local file: ${escapeHtml(localMatch.relativePath)} (${confPct}%)` : `本机文件：${escapeHtml(localMatch.relativePath)}（匹配度 ${confPct}%）`}">📂 ${escapeHtml(t('matchedLocal'))}</span>`
    );
  }

  return pills.length > 0 ? `<div class="dj-meta-row">${pills.join('')}</div>` : '';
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
            <button class="plat-btn" data-url="${escapeHtml(p.openUrl)}" ${hasOpen ? '' : 'disabled'} type="button" title="${hasDirect ? t('openDirectLink') : (hasOpen ? t('openSearchLink') : t('noDirectLink'))}">
              <span class="plat-dot" style="background:${escapeHtml(p.color || '#38bdf8')};"></span>
              <span>${escapeHtml(p.name)}</span>
            </button>
            <button class="copy-icon-btn" data-copy-url="${escapeHtml(p.directUrl)}" ${hasDirect ? '' : 'disabled'} type="button" title="${hasDirect ? (isEn() ? `Copy direct ${p.name} link` : `复制 ${p.name} 歌曲链接`) : t('noDirectLink')}">${COPY_SVG}</button>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderPitchBar(track) {
  if (!track || !track.previewUrl) return '';
  const sliderPct = Math.max(-8, Math.min(8, Math.round((currentPlaybackRate - 1) * 200) / 2));
  const readout = formatPitchReadout(currentPlaybackRate, track);
  const tpReadout = formatTransposeReadout(currentTranspose, track);
  return `
    <div class="pitch-bar">
      <button class="pitch-mini-btn pitch-skip-back" type="button" title="${escapeHtml(t('skipBack', { n: 5 }))}">-5s</button>
      <button class="pitch-mini-btn pitch-skip-fwd" type="button" title="${escapeHtml(t('skipFwd', { n: 5 }))}">+5s</button>
      <input class="pitch-slider" type="range" min="-8" max="8" step="0.5" value="${sliderPct}" title="DJ Pitch ±8%" />
      <span class="pitch-readout">${escapeHtml(readout)}</span>
      <button class="pitch-mini-btn pitch-keylock-btn ${currentPreservesPitch ? 'active' : ''}" type="button" title="${escapeHtml(t('keyLock'))}">${escapeHtml(t('keyLock'))}</button>
      <button class="pitch-mini-btn pitch-reset-btn" type="button" title="${escapeHtml(t('reset'))}">0%</button>
    </div>
    <div class="pitch-bar pitch-tp-row">
      <span class="pitch-tp-label">${escapeHtml(t('transpose'))}</span>
      <button class="pitch-mini-btn pitch-tp-down" type="button" ${currentTranspose <= -6 ? 'disabled' : ''} title="-1 ${escapeHtml(t('semitoneUnit'))}">-1</button>
      <span class="pitch-tp-readout ${currentTranspose !== 0 ? 'shifted' : ''}">${escapeHtml(tpReadout)}</span>
      <button class="pitch-mini-btn pitch-tp-up" type="button" ${currentTranspose >= 6 ? 'disabled' : ''} title="+1 ${escapeHtml(t('semitoneUnit'))}">+1</button>
      <button class="pitch-mini-btn pitch-tp-reset" type="button" ${currentTranspose === 0 ? 'disabled' : ''} title="${escapeHtml(t('reset'))}">0</button>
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
  if (!currentQuery && !currentTrack) {
    previewBox.classList.remove('visible');
    previewBox.innerHTML = '';
    return;
  }
  previewBox.classList.add('visible');
  const dismissBtnHtml = `<button class="preview-dismiss" type="button" title="${escapeHtml(t('close'))}">×</button>`;
  if (!currentTrack) {
    previewBox.innerHTML = `
      ${dismissBtnHtml}
      <div class="status-msg">
        ${escapeHtml(t('noPreviewFound'))}<br/>
        <span style="font-size:11px;color:#64748b;">${escapeHtml(t('refreshHint'))}</span>
      </div>
      ${renderPlatformButtons(currentQuery)}
    `;
  } else {
    const q = `${currentTrack.title} ${currentTrack.artist}`;
    const liked = isTrackLiked(currentTrack.id);
    const isPlayingThis = playingTrackId === currentTrack.id && !isPaused;
    const analysis = getAnalysisFor(currentTrack);
    const previewWfHtml = (analysis?.waveform?.length > 0 && WaveformUI)
      ? `<div class="wf-preview-slot">${WaveformUI.renderWaveformHtml(
          analysis.waveform,
          analysis.waveformLow,
          getTrackProgressRatio(currentTrack.id),
          {
            height: 34,
            id: 'popup-preview-wf',
            trackId: currentTrack.id,
            interactive: true,
            title: isEn() ? 'Click waveform to seek' : '点击波形跳转播放位置'
          }
        )}</div>`
      : '';

    previewBox.innerHTML = `
      ${dismissBtnHtml}
      <div class="track-row" style="padding-right:16px;">
        ${currentTrack.artwork ? `<img class="track-cover" src="${escapeHtml(currentTrack.artwork)}" alt="" />` : ''}
        <div class="track-info">
          <div class="track-title" title="${escapeHtml(currentTrack.title)}">${escapeHtml(currentTrack.title)}</div>
          <div class="track-artist" title="${escapeHtml(currentTrack.artist)}">${escapeHtml(currentTrack.artist)} · ${escapeHtml(currentTrack.source || '')}</div>
        </div>
        <button class="icon-btn popup-like-btn ${liked ? 'liked' : ''}" type="button" title="${liked ? escapeHtml(t('likeRemove')) : escapeHtml(t('likeAdd'))}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>
        </button>
        ${currentTrack.previewUrl ? `<button class="mini-play popup-play-btn" type="button" title="${escapeHtml(isPlayingThis ? t('pause') : t('play'))}">${isPlayingThis ? '❚❚' : '▶'}</button>` : ''}
      </div>
      ${renderDjPills(currentTrack, { showMatchBtn: true, isPreviewCard: true, localMatch: localMatches[currentTrack.id] })}
      ${previewWfHtml}
      ${renderPitchBar(currentTrack)}
      ${renderPlatformButtons(q, getDirectLinksFor(currentTrack))}
    `;

    const previewWfEl = previewBox.querySelector('#popup-preview-wf');
    if (previewWfEl && WaveformUI && typeof WaveformUI.bindWaveformSeek === 'function') {
      const targetTrack = currentTrack;
      WaveformUI.bindWaveformSeek(previewWfEl, (ratio) => {
        playAndSeekTrack(targetTrack, ratio);
      });
    }

    const playBtn = previewBox.querySelector('.popup-play-btn');
    if (playBtn) {
      playBtn.addEventListener('click', () => playOrToggleTrack(currentTrack));
    }
    const likeBtn = previewBox.querySelector('.popup-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', () => toggleLikeTrack(currentTrack));
    }
    const previewMatchBtn = previewBox.querySelector('.preview-match-btn');
    if (previewMatchBtn) {
      previewMatchBtn.addEventListener('click', () => {
        setMatchReference(currentTrack, { switchToLiked: true });
      });
    }
    const previewKeyPill = previewBox.querySelector('.key-match-pill');
    if (previewKeyPill) {
      previewKeyPill.addEventListener('click', () => {
        setMatchReference(currentTrack, { switchToLiked: true });
      });
    }

    // Feature #5: Bind Pitch & Skip Bar controls
    const skipBackBtn = previewBox.querySelector('.pitch-skip-back');
    const skipFwdBtn = previewBox.querySelector('.pitch-skip-fwd');
    const pitchSlider = previewBox.querySelector('.pitch-slider');
    const pitchReadout = previewBox.querySelector('.pitch-readout');
    const keylockBtn = previewBox.querySelector('.pitch-keylock-btn');
    const pitchResetBtn = previewBox.querySelector('.pitch-reset-btn');

    if (skipBackBtn) skipBackBtn.addEventListener('click', () => sendSkipDelta(-5));
    if (skipFwdBtn) skipFwdBtn.addEventListener('click', () => sendSkipDelta(5));
    if (pitchSlider) {
      pitchSlider.addEventListener('input', () => {
        const pct = Number(pitchSlider.value) || 0;
        currentPlaybackRate = Number((1 + pct / 100).toFixed(4));
        if (pitchReadout) {
          pitchReadout.textContent = formatPitchReadout(currentPlaybackRate, currentTrack);
        }
        sendPitchUpdate();
      });
    }
    if (keylockBtn) {
      keylockBtn.addEventListener('click', () => {
        currentPreservesPitch = !currentPreservesPitch;
        keylockBtn.classList.toggle('active', currentPreservesPitch);
        sendPitchUpdate();
      });
    }
    if (pitchResetBtn) {
      pitchResetBtn.addEventListener('click', () => {
        currentPlaybackRate = 1.0;
        if (pitchSlider) pitchSlider.value = '0';
        if (pitchReadout) {
          pitchReadout.textContent = formatPitchReadout(currentPlaybackRate, currentTrack);
        }
        sendPitchUpdate();
      });
    }

    // Preview Temporary Transposition (-6..+6 semitones)
    const tpDownBtn = previewBox.querySelector('.pitch-tp-down');
    const tpUpBtn = previewBox.querySelector('.pitch-tp-up');
    const tpResetBtn = previewBox.querySelector('.pitch-tp-reset');
    const tpReadoutEl = previewBox.querySelector('.pitch-tp-readout');

    const updateTransposeUiAndSend = (nextSemi) => {
      const clamped = clampTranspose(nextSemi);
      if (clamped === currentTranspose) return;
      currentTranspose = clamped;
      if (tpReadoutEl) {
        tpReadoutEl.textContent = formatTransposeReadout(currentTranspose, currentTrack);
        tpReadoutEl.classList.toggle('shifted', currentTranspose !== 0);
      }
      if (tpDownBtn) tpDownBtn.disabled = currentTranspose <= -6;
      if (tpUpBtn) tpUpBtn.disabled = currentTranspose >= 6;
      if (tpResetBtn) tpResetBtn.disabled = currentTranspose === 0;
      sendTransposeUpdate();
    };

    if (tpDownBtn) tpDownBtn.addEventListener('click', () => updateTransposeUiAndSend(currentTranspose - 1));
    if (tpUpBtn) tpUpBtn.addEventListener('click', () => updateTransposeUiAndSend(currentTranspose + 1));
    if (tpResetBtn) tpResetBtn.addEventListener('click', () => updateTransposeUiAndSend(0));
  }

  const dismissBtn = previewBox.querySelector('.preview-dismiss');
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      currentTrack = null;
      currentQuery = '';
      if (searchInput) searchInput.value = '';
      renderPreview();
      savePopupState();
    });
  }

  previewBox.querySelectorAll('.plat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.getAttribute('data-url');
      if (url) chrome.tabs.create({ url });
    });
  });
  bindCopyButtons(previewBox);
}

// ==========================================
// Crate List, Harmonic Banner & Metadata Editor
// ==========================================
function renderMatchBanner(compatibleCount, totalComparable) {
  if (!matchBannerEl) return;

  const guideRow = (codes) => codes
    ? `
      <div class="match-wheel-guide">
        <span class="wheel-tag">${isEn() ? 'Same' : '同调'} <strong>${codes.same}</strong></span>
        <span class="wheel-tag">${isEn() ? 'Rel' : '大小调'} <strong>${codes.relative}</strong></span>
        <span class="wheel-tag">${isEn() ? '±1' : '平滑 ±1'} <strong>${codes.minusOne}/${codes.plusOne}</strong></span>
        <span class="wheel-tag">${isEn() ? '+2' : '提能 +2'} <strong>${codes.energyBoost}</strong></span>
        <span class="wheel-tag">${isEn() ? 'Diag' : '斜切'} <strong>${codes.diagonal.join('/')}</strong></span>
      </div>
    `
    : '';

  // Mode 1: Camelot Wheel Filter Banner
  if (wheelSelectedKey) {
    const keyName = CamelotWheel?.KEY_NAMES?.[wheelSelectedKey] || '';
    const codes = Harmony ? Harmony.getCompatibleCodes(wheelSelectedKey) : null;

    matchBannerEl.classList.add('visible');
    matchBannerEl.innerHTML = `
      <div class="match-banner-top">
        <div class="match-banner-title">
          🎡 ${isEn() ? `Wheel Filter: ${escapeHtml(wheelSelectedKey)}${keyName ? ` (${escapeHtml(keyName)})` : ''} · ${compatibleCount} matches` : `调性轮盘筛选：${escapeHtml(wheelSelectedKey)}${keyName ? ` (${escapeHtml(keyName)})` : ''} · 共匹配 ${compatibleCount} 首`}
        </div>
        <div class="match-banner-controls">
          <button class="match-chip-btn banner-toggle-only ${wheelOnlyCompatible ? 'active' : ''}" type="button">${escapeHtml(t('onlyMatches'))} (${compatibleCount})</button>
          <button class="match-chip-btn banner-save-crate-btn" type="button">📥 ${escapeHtml(t('saveToNewCrate'))}</button>
          <button class="match-chip-btn banner-export-btn" type="button">📤 ${escapeHtml(t('exportBtn'))}</button>
          <button class="match-chip-btn banner-clear-btn" type="button" title="${escapeHtml(t('clearFilter'))}">×</button>
        </div>
      </div>
      ${guideRow(codes)}
    `;

    const toggleOnlyBtn = matchBannerEl.querySelector('.banner-toggle-only');
    if (toggleOnlyBtn) {
      toggleOnlyBtn.addEventListener('click', () => {
        wheelOnlyCompatible = !wheelOnlyCompatible;
        renderLikedList();
        savePopupState();
      });
    }
    const bannerSaveCrateBtn = matchBannerEl.querySelector('.banner-save-crate-btn');
    if (bannerSaveCrateBtn) {
      bannerSaveCrateBtn.addEventListener('click', () => {
        enterBatchSelectWithVisible({ focusNewName: true });
      });
    }
    const bannerExportBtn = matchBannerEl.querySelector('.banner-export-btn');
    if (bannerExportBtn) {
      bannerExportBtn.addEventListener('click', () => openExportPanel());
    }
    const clearBtn = matchBannerEl.querySelector('.banner-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => handleWheelSelectKey(null));
    }
    return;
  }

  // Mode 2: Reference Track Match Banner
  if (!matchRefTrack) {
    matchBannerEl.classList.remove('visible');
    matchBannerEl.innerHTML = '';
    return;
  }

  const refAnalysis = getAnalysisFor(matchRefTrack) || matchRefTrack.analysis || {};
  const codes = Harmony && refAnalysis.camelot ? Harmony.getCompatibleCodes(refAnalysis.camelot) : null;

  const refMeta = [
    refAnalysis.bpm ? `${refAnalysis.bpm} BPM` : '',
    refAnalysis.camelot ? `${refAnalysis.camelot}${refAnalysis.key ? ` (${refAnalysis.key})` : ''}` : ''
  ].filter(Boolean).join(' · ');

  const guideHtml = codes
    ? guideRow(codes)
    : `<div class="match-wheel-guide"><span class="wheel-tag">${isEn() ? `Matching by BPM (${totalComparable} analyzed)` : `按速度 BPM 相近度匹配（共 ${totalComparable} 首已分析）`}</span></div>`;

  matchBannerEl.classList.add('visible');
  matchBannerEl.innerHTML = `
    <div class="match-banner-top">
      <div class="match-banner-title" title="${escapeHtml(matchRefTrack.title)} - ${escapeHtml(matchRefTrack.artist)}">
        🎯 ${escapeHtml(t('refTrack'))}: ${escapeHtml(matchRefTrack.title)}${refMeta ? ` (${escapeHtml(refMeta)})` : ''}
      </div>
      <div class="match-banner-controls">
        <button class="match-chip-btn banner-toggle-only ${matchOnlyCompatible ? 'active' : ''}" type="button">${escapeHtml(t('onlyMatches'))} (${compatibleCount})</button>
        <button class="match-chip-btn banner-save-crate-btn" type="button">📥 ${escapeHtml(t('saveToNewCrate'))}</button>
        <button class="match-chip-btn banner-export-btn" type="button">📤 ${escapeHtml(t('exportBtn'))}</button>
        <button class="match-chip-btn banner-clear-btn" type="button" title="${escapeHtml(t('clearFilter'))}">×</button>
      </div>
    </div>
    ${guideHtml}
  `;

  const toggleOnlyBtn = matchBannerEl.querySelector('.banner-toggle-only');
  if (toggleOnlyBtn) {
    toggleOnlyBtn.addEventListener('click', () => {
      matchOnlyCompatible = !matchOnlyCompatible;
      renderLikedList();
      savePopupState();
    });
  }
  const bannerSaveCrateBtn = matchBannerEl.querySelector('.banner-save-crate-btn');
  if (bannerSaveCrateBtn) {
    bannerSaveCrateBtn.addEventListener('click', () => {
      enterBatchSelectWithVisible({ focusNewName: true });
    });
  }
  const bannerExportBtn = matchBannerEl.querySelector('.banner-export-btn');
  if (bannerExportBtn) {
    bannerExportBtn.addEventListener('click', () => openExportPanel());
  }
  const clearMatchBtn = matchBannerEl.querySelector('.banner-clear-btn');
  if (clearMatchBtn) {
    clearMatchBtn.addEventListener('click', () => setMatchReference(null));
  }
}

function renderMatchRelationRow(track, matchEval, isRef) {
  if (!matchRefTrack && !wheelSelectedKey) return '';
  if (isRef) {
    return `<div class="match-rel-row"><span class="rel-badge ref">🎯 ${escapeHtml(t('refTrack'))}</span></div>`;
  }
  if (!matchEval) return '';
  const { keyMatch, bpmMatch } = matchEval;
  const kLoc = formatKeyRel(keyMatch);
  const bLoc = formatBpmRel(bpmMatch);

  let relBadge = '';
  if (keyMatch.tier === 'perfect') {
    relBadge = `<span class="rel-badge perfect" title="${escapeHtml(kLoc.label)}">✨ ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else if (keyMatch.tier === 'harmonic') {
    relBadge = `<span class="rel-badge harmonic" title="${escapeHtml(kLoc.label)}">✨ ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else if (keyMatch.tier === 'boost') {
    relBadge = `<span class="rel-badge boost" title="${escapeHtml(kLoc.label)}">⚡ ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else if (keyMatch.tier === 'clash') {
    relBadge = `<span class="rel-badge clash" title="${escapeHtml(kLoc.label)}">${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else {
    relBadge = `<span class="rel-badge clash">${escapeHtml(kLoc.shortLabel || (isEn() ? 'No Key' : '待分析调性'))}</span>`;
  }

  const bpmBadge = bLoc
    ? `<span class="bpm-rel ${bpmMatch.tier}">${escapeHtml(bLoc)}</span>`
    : '';

  return `<div class="match-rel-row">${relBadge}${bpmBadge}</div>`;
}

function renderSmartTransitionRow(setIndex, transition) {
  if (setIndex === 1) {
    return `<div class="match-rel-row"><span class="rel-badge ref">🎧 #1 ${escapeHtml(t('openingTrack'))}</span></div>`;
  }
  if (!transition) return '';
  const { keyMatch, bpmMatch } = transition;
  const kLoc = formatKeyRel(keyMatch);
  const bLoc = formatBpmRel(bpmMatch);
  const fromPrev = t('fromPrevTrack');
  let relBadge = '';
  if (keyMatch.tier === 'perfect') {
    relBadge = `<span class="rel-badge perfect">${escapeHtml(fromPrev)}: ✨ ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else if (keyMatch.tier === 'harmonic') {
    relBadge = `<span class="rel-badge harmonic">${escapeHtml(fromPrev)}: ✨ ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else if (keyMatch.tier === 'boost') {
    relBadge = `<span class="rel-badge boost">${escapeHtml(fromPrev)}: ⚡ ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else if (keyMatch.tier === 'clash') {
    relBadge = `<span class="rel-badge clash">${escapeHtml(fromPrev)}: ${escapeHtml(kLoc.shortLabel)} (${escapeHtml(keyMatch.arrow)})</span>`;
  } else {
    relBadge = `<span class="rel-badge clash">${escapeHtml(kLoc.shortLabel || (isEn() ? 'No Key' : '待分析调性'))}</span>`;
  }
  const bpmBadge = bLoc
    ? `<span class="bpm-rel ${bpmMatch.tier}">${escapeHtml(bLoc)}</span>`
    : '';
  return `<div class="match-rel-row">${relBadge}${bpmBadge}</div>`;
}

function renderCrateMetadataRow(track) {
  const norm = CrateStore ? CrateStore.normalizeTrack(track) : { energy: 0, tags: [], note: '', crateIds: ['default'] };
  const energy = norm.energy || 0;
  const tags = Array.isArray(norm.tags) ? norm.tags : [];
  const note = norm.note || '';
  const isOpen = openMetaTrackId === track.id;

  const energySegs = [1, 2, 3, 4, 5].map((lv) =>
    `<button class="energy-seg ${lv <= energy ? 'on' : ''}" data-energy-track="${escapeHtml(track.id)}" data-energy-val="${lv}" type="button" title="${escapeHtml(t('energyTitle'))}: ${lv}/5">${lv}</button>`
  ).join('');

  const tagChips = tags.map((tag) =>
    `<button class="tag-chip remove-tag-btn" data-track-id="${escapeHtml(track.id)}" data-tag="${escapeHtml(tag)}" type="button" title="${isEn() ? `Remove tag ${escapeHtml(tag)}` : `点击移除标签 ${escapeHtml(tag)}`}">${escapeHtml(tag)} ×</button>`
  ).join('');

  const noteChip = note
    ? `<button class="note-preview-chip toggle-meta-drawer-btn" data-track-id="${escapeHtml(track.id)}" type="button" title="${escapeHtml(note)}">📝 ${escapeHtml(note)}</button>`
    : '';

  const crateBtnHtml = crates.length > 1
    ? `<button class="meta-toggle-btn toggle-meta-drawer-btn ${isOpen ? 'active' : ''}" data-track-id="${escapeHtml(track.id)}" type="button" title="${escapeHtml(t('assignedCratesLabel'))}">📁 ${norm.crateIds.length}</button>`
    : '';

  let drawerHtml = '';
  if (isOpen) {
    const presetTags = CrateStore ? CrateStore.PRESET_TAGS : [];
    const presetHtml = presetTags.map((pt) =>
      `<button class="preset-tag-btn ${tags.includes(pt) ? 'active' : ''}" data-preset-track="${escapeHtml(track.id)}" data-preset-tag="${escapeHtml(pt)}" type="button">${escapeHtml(pt)}</button>`
    ).join('');

    const cratesSection = crates.length > 1
      ? `
        <div class="meta-drawer-section-label">${escapeHtml(t('assignedCratesLabel'))}</div>
        <div class="preset-tags-wrap">
          ${crates.map((c) => `
            <button class="crate-assign-btn ${norm.crateIds.includes(c.id) ? 'active' : ''}" data-assign-track="${escapeHtml(track.id)}" data-assign-crate="${escapeHtml(c.id)}" type="button">
              ${norm.crateIds.includes(c.id) ? '✓ ' : ''}${escapeHtml(localizeCrateName(c))}
            </button>
          `).join('')}
        </div>
      `
      : '';

    drawerHtml = `
      <div class="meta-drawer">
        <div class="meta-drawer-section-label">${escapeHtml(t('djTagsLabel'))}</div>
        <div class="preset-tags-wrap">${presetHtml}</div>
        <div class="meta-inline-row">
          <input class="meta-inline-input custom-tag-input" data-track-id="${escapeHtml(track.id)}" type="text" placeholder="${escapeHtml(t('customTagPlaceholder'))}" maxlength="20" />
          <button class="match-chip-btn custom-tag-add-btn" data-track-id="${escapeHtml(track.id)}" type="button">+ ${escapeHtml(t('addBtn'))}</button>
        </div>
        <div class="meta-drawer-section-label">${escapeHtml(t('cueNoteLabel'))}</div>
        <div class="meta-inline-row">
          <input class="meta-inline-input cue-note-input" data-track-id="${escapeHtml(track.id)}" type="text" value="${escapeHtml(note)}" placeholder="${escapeHtml(t('cueNotePlaceholder'))}" maxlength="80" />
          <button class="match-chip-btn cue-note-save-btn" data-track-id="${escapeHtml(track.id)}" type="button">${escapeHtml(t('save'))}</button>
        </div>
        ${cratesSection}
      </div>
    `;
  }

  return `
    <div class="crate-meta-row">
      <div class="energy-meter" title="${escapeHtml(t('energyTitle'))}">
        <span class="energy-icon">⚡</span>
        ${energySegs}
      </div>
      ${tagChips}
      ${noteChip}
      <button class="meta-toggle-btn toggle-meta-drawer-btn ${isOpen ? 'active' : ''}" data-track-id="${escapeHtml(track.id)}" type="button">${escapeHtml(isOpen ? t('collapse') : t('addTags'))}</button>
      ${crateBtnHtml}
    </div>
    ${drawerHtml}
  `;
}

function getClearButtonDefaultLabel() {
  const defaultCrateId = CrateStore ? CrateStore.DEFAULT_CRATE_ID : 'default';
  if (activeCrateId === 'all') return t('clearAll');
  if (activeCrateId === defaultCrateId) return t('clearDefault');
  return t('clearCrate');
}

function updateClearButtonLabel() {
  if (!clearAllBtn || clearConfirmTimer) return;
  clearAllBtn.textContent = getClearButtonDefaultLabel();
  clearAllBtn.title = activeCrateId === 'all'
    ? (isEn() ? 'Clear all saved tracks (undoable)' : '清空所有收藏歌曲（清空后可撤销还原）')
    : (isEn() ? `Clear tracks in "${getActiveCrateName()}" only (undoable)` : `仅清空「${getActiveCrateName()}」内的歌曲，不影响其他歌单，且可撤销还原`);
}

function renderLikedList() {
  likedCountEl.textContent = String(likedTracks.length);
  updateSortBarUI();
  renderCrateBar();
  renderCamelotWheels();
  updateLocalLibraryUI();
  updateClearButtonLabel();

  const crateTracks = getActiveCrateTracks();

  // Show/hide batch analyze button for tracks missing BPM/Key/Waveform/Energy/Tags
  const missingCount = crateTracks.filter((t) => trackNeedsFullAnalysis(t)).length;
  if (backfillDjBtn) {
    if (missingCount > 0 || isBackfillingDj) {
      backfillDjBtn.style.display = 'inline-block';
      if (!isBackfillingDj) backfillDjBtn.textContent = `${t('backfillBtn')} (${missingCount})`;
    } else {
      backfillDjBtn.style.display = 'none';
    }
  }

  if (crateTracks.length === 0) {
    renderMatchBanner(0, 0);
    likedListEl.innerHTML = activeCrateId === 'all'
      ? `<div class="empty-liked">${escapeHtml(t('emptyLiked'))}</div>`
      : `<div class="empty-liked">${escapeHtml(t('emptyCrate'))}</div>`;
    updateExportSummary();
    return;
  }

  const refAnalysis = wheelSelectedKey
    ? { camelot: wheelSelectedKey }
    : (matchRefTrack ? (getAnalysisFor(matchRefTrack) || matchRefTrack.analysis) : null);

  let compatibleCount = 0;
  let totalComparable = 0;

  let items = crateTracks.map((t, origIdx) => {
    const isRef = Boolean(!wheelSelectedKey && matchRefTrack && t.id === matchRefTrack.id);
    const analysis = getAnalysisFor(t);
    let matchEval = null;
    if ((wheelSelectedKey || matchRefTrack) && !isRef && Harmony && refAnalysis) {
      if (analysis) totalComparable += 1;
      matchEval = Harmony.evaluateMatch(refAnalysis, analysis);
      if (matchEval.compatible) compatibleCount += 1;
    }
    return { track: t, origIdx, isRef, analysis, matchEval, setIndex: null, transitionFromPrev: null };
  });

  renderMatchBanner(compatibleCount, totalComparable);

  const filterCompatible = wheelSelectedKey ? wheelOnlyCompatible : Boolean(matchRefTrack && matchOnlyCompatible);

  if (likedSortMode === 'smart' && Harmony) {
    const pool = filterCompatible
      ? items.filter((it) => it.isRef || it.matchEval?.compatible)
      : items;
    const seq = Harmony.sequenceDjSet(
      pool.map((it) => it.track),
      (tr) => getAnalysisFor(tr),
      matchRefTrack ? matchRefTrack.id : null,
      (tr) => tr.energy || 0
    );
    const byId = new Map(items.map((it) => [it.track.id, it]));
    items = seq.map((s) => ({
      ...byId.get(s.item.id),
      setIndex: s.setIndex,
      transitionFromPrev: s.transitionFromPrev
    }));
  } else if (wheelSelectedKey || matchRefTrack) {
    if (filterCompatible) {
      items = items.filter((it) => it.isRef || it.matchEval?.compatible);
    }
    items.sort((a, b) => {
      if (a.isRef) return -1;
      if (b.isRef) return 1;
      const sa = a.matchEval ? a.matchEval.totalScore : -999;
      const sb = b.matchEval ? b.matchEval.totalScore : -999;
      if (sb !== sa) return sb - sa;
      return a.origIdx - b.origIdx;
    });
  } else if (likedSortMode === 'camelot' && Harmony) {
    items.sort((a, b) => {
      const ca = Harmony.camelotSortValue(a.analysis?.camelot);
      const cb = Harmony.camelotSortValue(b.analysis?.camelot);
      if (ca !== cb) return ca - cb;
      return (a.analysis?.bpm || 999) - (b.analysis?.bpm || 999);
    });
  } else if (likedSortMode === 'bpm') {
    items.sort((a, b) => {
      const ba = a.analysis?.bpm || (bpmSortDesc ? -1 : 999);
      const bb = b.analysis?.bpm || (bpmSortDesc ? -1 : 999);
      if (ba !== bb) return bpmSortDesc ? bb - ba : ba - bb;
      return a.origIdx - b.origIdx;
    });
  }

  if (items.length === 0) {
    lastRenderedTrackIds = [];
    updateBatchBarUI();
    likedListEl.innerHTML = `
      <div class="empty-liked">
        当前歌单中没有与目标调性匹配的歌曲<br/>
        可点击上方 <strong>仅看匹配</strong> 查看全部，或先点击 <strong>补齐分析</strong> 分析旧收藏
      </div>
    `;
    updateExportSummary();
    return;
  }

  lastRenderedTrackIds = items.map((it) => it.track.id);
  lastRenderedOrderedTracks = items.map((it) => it.track);
  updateBatchBarUI();

  likedListEl.innerHTML = items.map(({ track: itemTrack, isRef, matchEval, setIndex, transitionFromPrev }, displayIdx) => {
    const isAutoMixDeckA = autoMixState.active && !autoMixState.paused && autoMixState.currentTrack?.id === itemTrack.id;
    const isAutoMixDeckB = autoMixState.active && !autoMixState.paused && autoMixState.phase === 'crossfading' && autoMixState.nextTrack?.id === itemTrack.id;
    const isPlayingThis = (playingTrackId === itemTrack.id && !isPaused) || isAutoMixDeckA;
    const isBatchChecked = batchSelectMode && batchSelectedIds.has(itemTrack.id);
    const listenUrl = isDirectSongUrl(itemTrack.externalUrl || itemTrack.listenUrl) ? (itemTrack.externalUrl || itemTrack.listenUrl).trim() : '';
    const hasListenUrl = Boolean(listenUrl);
    const src = getSourceInfo(itemTrack);
    const plats = getPlatformLinks(`${itemTrack.title} ${itemTrack.artist}`, getDirectLinksFor(itemTrack));
    const localHit = localMatches[itemTrack.id] || null;

    const cardClasses = ['liked-card'];
    if (isPlayingThis) cardClasses.push('playing');
    if (isAutoMixDeckB) cardClasses.push('automix-deck-b');
    if (isBatchChecked) cardClasses.push('batch-selected');
    if (isRef) {
      cardClasses.push('ref-selected');
    } else if (likedSortMode === 'smart' && transitionFromPrev) {
      if (transitionFromPrev.compatible) {
        cardClasses.push(`match-${transitionFromPrev.keyMatch.tier}`);
      }
    } else if (matchEval) {
      if (matchEval.compatible) {
        cardClasses.push(`match-${matchEval.keyMatch.tier}`);
      } else if (matchRefTrack || wheelSelectedKey) {
        cardClasses.push('clash-dim');
      }
    }

    const showOrderBadge = likedSortMode !== 'recent';
    const orderNum = setIndex || (displayIdx + 1);
    const prevPlayableTrack = displayIdx > 0 && items[displayIdx - 1]?.track?.previewUrl && itemTrack.previewUrl
      ? items[displayIdx - 1].track
      : null;
    const hearMixBtnHtml = prevPlayableTrack
      ? `<button class="hear-mix-btn" data-mix-from-id="${escapeHtml(prevPlayableTrack.id)}" type="button" title="${escapeHtml(t('autoMixAuditionPairTitle'))}">🎧 ${escapeHtml(t('autoMixAuditionPair'))}</button>`
      : '';
    let relRowHtml = likedSortMode === 'smart'
      ? renderSmartTransitionRow(orderNum, transitionFromPrev)
      : renderMatchRelationRow(itemTrack, matchEval, isRef);
    if (hearMixBtnHtml) {
      if (relRowHtml && relRowHtml.includes('</div>')) {
        relRowHtml = relRowHtml.replace(/<\/div>\s*$/, `${hearMixBtnHtml}</div>`);
      } else {
        relRowHtml = `<div class="match-rel-row">${hearMixBtnHtml}</div>`;
      }
    }
    const cardAnalysis = getAnalysisFor(itemTrack);
    const cardWfHtml = (cardAnalysis?.waveform?.length > 0 && WaveformUI)
      ? `<div class="wf-card-slot">${WaveformUI.renderWaveformHtml(
          cardAnalysis.waveform,
          cardAnalysis.waveformLow,
          getTrackProgressRatio(itemTrack.id),
          {
            compact: true,
            height: 22,
            trackId: itemTrack.id,
            interactive: true,
            title: isEn() ? 'Click waveform to play & seek' : '点击波形播放 / 跳转'
          }
        )}</div>`
      : '';

    return `
      <div class="${cardClasses.join(' ')}">
        <div class="liked-top">
          ${batchSelectMode ? `<input class="batch-checkbox" type="checkbox" data-batch-id="${escapeHtml(itemTrack.id)}" ${isBatchChecked ? 'checked' : ''} />` : ''}
          ${showOrderBadge ? `<span class="set-order-badge">#${orderNum}</span>` : ''}
          ${itemTrack.artwork ? `<img class="liked-cover" src="${escapeHtml(itemTrack.artwork)}" alt="" />` : ''}
          <div class="track-info">
            <div class="track-title" title="${escapeHtml(itemTrack.title)}">${escapeHtml(itemTrack.title)}</div>
            <div class="track-artist" title="${escapeHtml(itemTrack.artist)}">
              ${escapeHtml(itemTrack.artist)}<span class="source-tag ${src.cls}">${escapeHtml(src.full)}</span>
            </div>
          </div>
          ${itemTrack.previewUrl ? `<button class="mini-play liked-play-btn" data-track-id="${escapeHtml(itemTrack.id)}" type="button" title="${escapeHtml(isPlayingThis ? t('pause') : t('play'))}">${isPlayingThis ? '❚❚' : '▶'}</button>` : ''}
          <button class="remove-btn" data-remove-id="${escapeHtml(itemTrack.id)}" type="button" title="${escapeHtml(t('likeRemove'))}">×</button>
        </div>
        ${renderDjPills(itemTrack, { showMatchBtn: true, isPreviewCard: false, localMatch: localHit })}
        ${cardWfHtml}
        ${relRowHtml}
        ${renderCrateMetadataRow(itemTrack)}
        <div class="liked-actions">
          <div class="liked-links">
            <div class="link-pill primary ${hasListenUrl ? '' : 'disabled'}">
              <button class="mini-link open-url-btn" data-url="${escapeHtml(listenUrl)}" ${hasListenUrl ? '' : 'disabled'} type="button" title="${hasListenUrl ? t('openDirectLink') : t('noDirectLink')}">${escapeHtml(src.short)}</button>
              <button class="mini-copy-btn" data-copy-url="${escapeHtml(listenUrl)}" ${hasListenUrl ? '' : 'disabled'} type="button" title="${hasListenUrl ? (isEn() ? `Copy ${src.full} link` : `复制 ${src.full} 歌曲链接`) : t('noDirectLink')}">${COPY_SVG}</button>
            </div>
            ${plats.map((p) => {
              const hasOpen = Boolean(p.openUrl);
              const hasDirect = Boolean(p.directUrl);
              return `
                <div class="link-pill ${hasOpen ? '' : 'disabled'}">
                  <button class="mini-link open-url-btn" data-url="${escapeHtml(p.openUrl)}" ${hasOpen ? '' : 'disabled'} type="button" title="${hasDirect ? t('openDirectLink') : (hasOpen ? t('openSearchLink') : t('noDirectLink'))}">${escapeHtml(p.short)}</button>
                  <button class="mini-copy-btn" data-copy-url="${escapeHtml(p.directUrl)}" ${hasDirect ? '' : 'disabled'} type="button" title="${hasDirect ? (isEn() ? `Copy ${p.name} link` : `复制 ${p.name} 歌曲链接`) : t('noDirectLink')}">${COPY_SVG}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Bind compact 48-bar interactive DJ waveforms on every liked track card
  if (WaveformUI && typeof WaveformUI.bindWaveformSeek === 'function') {
    likedListEl.querySelectorAll('.wf-card-slot .qmp-wf-wrap[data-wf-track]').forEach((wfEl) => {
      const tid = wfEl.getAttribute('data-wf-track');
      if (!tid) return;
      WaveformUI.bindWaveformSeek(wfEl, (ratio) => {
        const targetTrack = likedTracks.find((x) => x.id === tid);
        if (targetTrack) {
          playAndSeekTrack(targetTrack, ratio);
        }
      });
    });
  }

  // Batch select checkboxes
  likedListEl.querySelectorAll('.batch-checkbox').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.getAttribute('data-batch-id');
      if (!id) return;
      if (cb.checked) batchSelectedIds.add(id);
      else batchSelectedIds.delete(id);
      renderLikedList();
    });
  });

  // Audition pair transition (DJ Auto-Mix from previous track outro -> this track)
  likedListEl.querySelectorAll('.hear-mix-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const fromId = btn.getAttribute('data-mix-from-id');
      if (fromId) {
        startAutoMixPlayback({ startTrackId: fromId, startNearEnd: true });
      }
    });
  });

  // Bind track card events
  likedListEl.querySelectorAll('.liked-play-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-track-id');
      if (autoMixState.active && autoMixState.currentTrack?.id === id) {
        chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'AUTOMIX_PAUSE_TOGGLE', fromPopup: true }).catch(() => {});
        return;
      }
      const track = likedTracks.find((x) => x.id === id);
      if (track) {
        currentTrack = track;
        currentQuery = `${track.artist} - ${track.title}`;
        renderPreview();
        playOrToggleTrack(track);
      }
    });
  });

  likedListEl.querySelectorAll('.liked-match-btn, .key-match-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-track-id');
      const t = likedTracks.find((x) => x.id === id);
      if (t) setMatchReference(t, { switchToLiked: false });
    });
  });

  likedListEl.querySelectorAll('.analyze-one-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-track-id');
      const t = likedTracks.find((x) => x.id === id);
      if (t) analyzeTrackAudio(t);
    });
  });

  // Energy 1-5 buttons (marks energyManual: true so auto-analysis respects manual edits)
  likedListEl.querySelectorAll('[data-energy-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CrateStore) return;
      const trackId = btn.getAttribute('data-energy-track');
      const lv = Number(btn.getAttribute('data-energy-val'));
      const cur = likedTracks.find((x) => x.id === trackId);
      if (!cur) return;
      const nextEnergy = (cur.energy || 0) === lv ? 0 : lv;
      likedTracks = CrateStore.setTrackEnergy(likedTracks, trackId, nextEnergy).map((t) =>
        t.id === trackId ? { ...t, energyManual: nextEnergy > 0 } : t
      );
      persistCrateState({ likedTracks });
      renderLikedList();
    });
  });

  // Remove tag chip
  likedListEl.querySelectorAll('.remove-tag-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CrateStore) return;
      const trackId = btn.getAttribute('data-track-id');
      const tag = btn.getAttribute('data-tag');
      likedTracks = CrateStore.toggleTrackTag(likedTracks, trackId, tag).map((t) =>
        t.id === trackId ? { ...t, tagsManual: true } : t
      );
      persistCrateState({ likedTracks });
      renderLikedList();
    });
  });

  // Expand/collapse inline DJ metadata drawer
  likedListEl.querySelectorAll('.toggle-meta-drawer-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const trackId = btn.getAttribute('data-track-id');
      openMetaTrackId = openMetaTrackId === trackId ? null : trackId;
      renderLikedList();
    });
  });

  // Preset tag toggle inside drawer
  likedListEl.querySelectorAll('[data-preset-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CrateStore) return;
      const trackId = btn.getAttribute('data-preset-track');
      const tag = btn.getAttribute('data-preset-tag');
      likedTracks = CrateStore.toggleTrackTag(likedTracks, trackId, tag);
      persistCrateState({ likedTracks });
      renderLikedList();
    });
  });

  // Custom tag input inside drawer
  likedListEl.querySelectorAll('.custom-tag-add-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CrateStore) return;
      const trackId = btn.getAttribute('data-track-id');
      const input = likedListEl.querySelector(`.custom-tag-input[data-track-id="${CSS.escape(trackId)}"]`);
      const val = input ? input.value.trim() : '';
      if (!val) return;
      const cur = likedTracks.find((x) => x.id === trackId);
      if (cur && !(cur.tags || []).includes(val)) {
        likedTracks = CrateStore.toggleTrackTag(likedTracks, trackId, val);
        persistCrateState({ likedTracks });
        renderLikedList();
      }
    });
  });
  likedListEl.querySelectorAll('.custom-tag-input').forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const trackId = input.getAttribute('data-track-id');
        const btn = likedListEl.querySelector(`.custom-tag-add-btn[data-track-id="${CSS.escape(trackId)}"]`);
        if (btn) btn.click();
      }
    });
  });

  // Cue note save inside drawer
  likedListEl.querySelectorAll('.cue-note-save-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CrateStore) return;
      const trackId = btn.getAttribute('data-track-id');
      const input = likedListEl.querySelector(`.cue-note-input[data-track-id="${CSS.escape(trackId)}"]`);
      if (!input) return;
      likedTracks = CrateStore.setTrackNote(likedTracks, trackId, input.value);
      persistCrateState({ likedTracks });
      renderLikedList();
    });
  });
  likedListEl.querySelectorAll('.cue-note-input').forEach((input) => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const trackId = input.getAttribute('data-track-id');
        const btn = likedListEl.querySelector(`.cue-note-save-btn[data-track-id="${CSS.escape(trackId)}"]`);
        if (btn) btn.click();
      }
    });
  });

  // Crate assignment toggle inside drawer
  likedListEl.querySelectorAll('[data-assign-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!CrateStore) return;
      const trackId = btn.getAttribute('data-assign-track');
      const crateId = btn.getAttribute('data-assign-crate');
      likedTracks = CrateStore.toggleTrackInCrate(likedTracks, trackId, crateId);
      persistCrateState({ likedTracks });
      renderLikedList();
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
      const defaultCrateId = CrateStore ? CrateStore.DEFAULT_CRATE_ID : 'default';
      if (activeCrateId !== 'all' && activeCrateId !== defaultCrateId && CrateStore) {
        // Removing from a custom crate unassigns it from that crate (or falls back to default)
        likedTracks = CrateStore.toggleTrackInCrate(likedTracks, id, activeCrateId);
      } else {
        likedTracks = likedTracks.filter((t) => t.id !== id);
        if (matchRefTrack && matchRefTrack.id === id) {
          matchRefTrack = null;
          matchOnlyCompatible = false;
        }
      }
      persistCrateState({ likedTracks });
      recomputeLocalMatches();
      renderLikedList();
      if (currentTrack) renderPreview();
      renderScannerList();
      savePopupState();
    });
  });

  updateExportSummary();
}

// ==========================================
// DJ Harmonic Setlist Export (CSV / Playable Rekordbox XML / M3U8 / Text)
// ==========================================
function escapeCsv(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function getExportDataset() {
  const crateTracks = getActiveCrateTracks();
  const crateLabel = getActiveCrateName();
  const refAnalysis = wheelSelectedKey
    ? { camelot: wheelSelectedKey }
    : (matchRefTrack ? (getAnalysisFor(matchRefTrack) || matchRefTrack.analysis) : null);

  if (likedSortMode === 'smart' && Harmony) {
    let pool = crateTracks;
    const filterCompat = wheelSelectedKey ? wheelOnlyCompatible : Boolean(matchRefTrack && matchOnlyCompatible);
    if (filterCompat && refAnalysis) {
      pool = crateTracks.filter((t) => {
        if (matchRefTrack && t.id === matchRefTrack.id) return true;
        const a = getAnalysisFor(t);
        return a ? Harmony.evaluateMatch(refAnalysis, a).compatible : false;
      });
    }
    const seq = Harmony.sequenceDjSet(
      pool,
      (tr) => getAnalysisFor(tr),
      matchRefTrack ? matchRefTrack.id : null,
      (tr) => tr.energy || 0
    );
    return {
      mode: 'smart',
      playlistName: `${crateLabel} - DJ Smart Set`,
      rows: seq.map((s) => ({
        track: s.item,
        analysis: s.analysis || {},
        isRef: s.setIndex === 1,
        matchEval: s.transitionFromPrev
      }))
    };
  }

  if (wheelSelectedKey && Harmony) {
    const rows = crateTracks
      .map((t, idx) => {
        const analysis = getAnalysisFor(t) || {};
        const matchEval = Harmony.evaluateMatch(refAnalysis, analysis);
        return { track: t, analysis, isRef: false, matchEval, idx };
      })
      .filter((it) => !wheelOnlyCompatible || it.matchEval?.compatible)
      .sort((a, b) => {
        const sa = a.matchEval ? a.matchEval.totalScore : -999;
        const sb = b.matchEval ? b.matchEval.totalScore : -999;
        if (sb !== sa) return sb - sa;
        return a.idx - b.idx;
      });
    return {
      mode: 'wheel',
      playlistName: `${crateLabel} - Camelot ${wheelSelectedKey}`,
      rows
    };
  }

  if (matchRefTrack) {
    const rows = [];
    const refInLiked = likedTracks.find((t) => t.id === matchRefTrack.id);
    const refTrackObj = refInLiked || (currentTrack?.id === matchRefTrack.id ? currentTrack : matchRefTrack);
    rows.push({
      track: refTrackObj,
      analysis: refAnalysis || {},
      isRef: true,
      matchEval: null
    });

    const candidates = crateTracks
      .filter((t) => t.id !== matchRefTrack.id)
      .map((t, idx) => {
        const analysis = getAnalysisFor(t) || {};
        const matchEval = Harmony && refAnalysis ? Harmony.evaluateMatch(refAnalysis, analysis) : null;
        return { track: t, analysis, isRef: false, matchEval, idx };
      })
      .filter((it) => !matchOnlyCompatible || it.matchEval?.compatible)
      .sort((a, b) => {
        const sa = a.matchEval ? a.matchEval.totalScore : -999;
        const sb = b.matchEval ? b.matchEval.totalScore : -999;
        if (sb !== sa) return sb - sa;
        return a.idx - b.idx;
      });

    rows.push(...candidates);
    return {
      mode: 'match',
      playlistName: `DJ Match - ${matchRefTrack.title}${refAnalysis?.camelot ? ` (${refAnalysis.camelot})` : ''}`,
      rows
    };
  }

  const rows = crateTracks.map((t, idx) => ({
    track: t,
    analysis: getAnalysisFor(t) || {},
    isRef: false,
    matchEval: null,
    idx
  }));

  if (likedSortMode === 'camelot' && Harmony) {
    rows.sort((a, b) => {
      const ca = Harmony.camelotSortValue(a.analysis?.camelot);
      const cb = Harmony.camelotSortValue(b.analysis?.camelot);
      if (ca !== cb) return ca - cb;
      return (a.analysis?.bpm || 999) - (b.analysis?.bpm || 999);
    });
  } else if (likedSortMode === 'bpm') {
    rows.sort((a, b) => {
      const ba = a.analysis?.bpm || (bpmSortDesc ? -1 : 999);
      const bb = b.analysis?.bpm || (bpmSortDesc ? -1 : 999);
      return bpmSortDesc ? bb - ba : ba - bb;
    });
  }

  return {
    mode: likedSortMode,
    playlistName: likedSortMode === 'camelot'
      ? `${crateLabel} - Sorted by Camelot Key`
      : (likedSortMode === 'bpm' ? `${crateLabel} - Sorted by BPM (${bpmSortDesc ? 'Desc' : 'Asc'})` : `Quick Music Preview - ${crateLabel}`),
    rows
  };
}

function updateExportSummary() {
  if (!exportSummaryEl) return;
  const ds = getExportDataset();
  const crateName = getActiveCrateName();
  if (isEn()) {
    if (ds.mode === 'smart') {
      exportSummaryEl.textContent = `Export "${crateName}" Smart Set (${ds.rows.length} tracks)`;
    } else if (ds.mode === 'wheel') {
      exportSummaryEl.textContent = `Export ${wheelSelectedKey} Filter (${ds.rows.length} tracks)`;
    } else if (ds.mode === 'match') {
      const matchCount = Math.max(0, ds.rows.length - 1);
      exportSummaryEl.textContent = `Export Harmonic Matches (Ref + ${matchCount})`;
    } else if (ds.mode === 'camelot') {
      exportSummaryEl.textContent = `Export "${crateName}" by Key (${ds.rows.length} tracks)`;
    } else if (ds.mode === 'bpm') {
      exportSummaryEl.textContent = `Export "${crateName}" by BPM (${ds.rows.length} tracks)`;
    } else {
      exportSummaryEl.textContent = `Export "${crateName}" (${ds.rows.length} tracks)`;
    }
    return;
  }
  if (ds.mode === 'smart') {
    exportSummaryEl.textContent = `导出「${crateName}」综合排歌（共 ${ds.rows.length} 首）`;
  } else if (ds.mode === 'wheel') {
    exportSummaryEl.textContent = `导出 ${wheelSelectedKey} 调性筛选（共 ${ds.rows.length} 首）`;
  } else if (ds.mode === 'match') {
    const matchCount = Math.max(0, ds.rows.length - 1);
    exportSummaryEl.textContent = `导出当前匹配清单（基准曲 + ${matchCount} 首）`;
  } else if (ds.mode === 'camelot') {
    exportSummaryEl.textContent = `导出「${crateName}」按调性排歌（共 ${ds.rows.length} 首）`;
  } else if (ds.mode === 'bpm') {
    exportSummaryEl.textContent = `导出「${crateName}」按速度排歌（共 ${ds.rows.length} 首）`;
  } else {
    exportSummaryEl.textContent = `导出「${crateName}」（共 ${ds.rows.length} 首）`;
  }
}

function openExportPanel() {
  if (!exportPanelEl) return;
  updateExportSummary();
  updateLocalLibraryUI();
  exportPanelEl.classList.add('visible');
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getDateStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function buildCsvExport(ds) {
  const activePlats = Platforms
    ? Platforms.ALL_PLATFORMS.filter((p) => enabledPlatforms.includes(p.id))
    : [];
  const rootPath = (localRootPathInput?.value || localLibraryIndex?.rootPath || '').trim();

  const header = [
    'Order',
    'Role',
    'Crate',
    'Title',
    'Artist',
    'Album',
    'BPM',
    'BPM_Diff',
    'Camelot',
    'Musical_Key',
    'Key_Relation',
    'Match_Score',
    'Energy',
    'Tags',
    'Note',
    'Local_File',
    'Primary_URL',
    ...activePlats.map((p) => p.name)
  ];

  const lines = [header.join(',')];
  ds.rows.forEach((row, idx) => {
    const t = row.track;
    const a = row.analysis || {};
    const dl = getDirectLinksFor(t);
    const platLinks = getPlatformLinks(`${t.title} ${t.artist}`, dl);
    const platById = new Map(platLinks.map((p) => [p.id, p]));
    const primaryUrl = isDirectSongUrl(t.externalUrl || t.listenUrl) ? (t.externalUrl || t.listenUrl) : '';
    const role = row.isRef
      ? 'Reference'
      : (row.matchEval ? (row.matchEval.compatible ? row.matchEval.keyMatch.shortLabel : 'Clash') : 'Crate');
    const keyRel = row.isRef
      ? '基准曲'
      : (row.matchEval ? `${row.matchEval.keyMatch.shortLabel} (${row.matchEval.keyMatch.arrow || '-'})` : '');
    const bpmDiff = row.matchEval?.bpmMatch?.label || '';
    const score = row.isRef ? 'REF' : (row.matchEval ? String(row.matchEval.totalScore) : '');
    const crateNames = getCrateNamesForTrack(t).join('; ');
    const energyStr = t.energy ? String(t.energy) : '';
    const tagsStr = Array.isArray(t.tags) ? t.tags.join('; ') : '';
    const noteStr = t.note || '';
    const localHit = localMatches[t.id];
    const localFileStr = localHit?.relativePath
      ? (rootPath && LocalLibrary ? LocalLibrary.joinLocalPath(rootPath, localHit.relativePath) : localHit.relativePath)
      : '';

    lines.push([
      idx + 1,
      role,
      crateNames,
      t.title || '',
      t.artist || '',
      t.album || '',
      a.bpm || '',
      bpmDiff,
      a.camelot || '',
      a.key || '',
      keyRel,
      score,
      energyStr,
      tagsStr,
      noteStr,
      localFileStr,
      primaryUrl,
      ...activePlats.map((p) => platById.get(p.id)?.directUrl || platById.get(p.id)?.openUrl || '')
    ].map(escapeCsv).join(','));
  });

  return '\uFEFF' + lines.join('\r\n');
}

function buildTextSetlistExport(ds) {
  const lines = [`🎧 ${ds.playlistName}`, '========================================'];
  ds.rows.forEach((row, idx) => {
    const track = row.track;
    const a = row.analysis || {};
    const dl = getDirectLinksFor(track);
    const platLinks = getPlatformLinks(`${track.title} ${track.artist}`, dl);
    const firstDirectPlat = platLinks.find((p) => p.directUrl)?.directUrl || '';
    const primaryUrl = isDirectSongUrl(track.externalUrl || track.listenUrl)
      ? (track.externalUrl || track.listenUrl)
      : firstDirectPlat;

    const bpmPart = a.bpm ? `${a.bpm} BPM` : '-- BPM';
    const keyPart = a.camelot ? `${a.camelot}${a.key ? ` (${a.key})` : ''}` : (a.key || '--');
    const energyPart = track.energy ? ` | E${track.energy}/5` : '';
    const tagsPart = Array.isArray(track.tags) && track.tags.length > 0 ? ` [${track.tags.join(', ')}]` : '';
    let prefix = `${idx + 1}.`;
    let relPart = '';

    if (row.isRef) {
      prefix = `[${t('refTrack')}]`;
    } else if (row.matchEval) {
      const k = row.matchEval.keyMatch;
      const kLoc = formatKeyRel(k);
      const bLoc = formatBpmRel(row.matchEval.bpmMatch);
      relPart = ` [${kLoc.shortLabel}${k.arrow ? ` ${k.arrow}` : ''}${bLoc ? ` | ${bLoc}` : ''}]`;
    }

    lines.push(`${prefix}${relPart} ${bpmPart} | ${keyPart}${energyPart} | ${track.artist} - ${track.title}${tagsPart}`);
    if (track.note) {
      lines.push(`   Note: ${track.note}`);
    }
    if (primaryUrl) {
      lines.push(`   ${primaryUrl}`);
    }
  });
  return lines.join('\n');
}

if (exportToggleBtn && exportPanelEl) {
  exportToggleBtn.addEventListener('click', () => {
    updateExportSummary();
    updateLocalLibraryUI();
    exportPanelEl.classList.toggle('visible');
  });
}
if (exportCloseBtn && exportPanelEl) {
  exportCloseBtn.addEventListener('click', () => {
    exportPanelEl.classList.remove('visible');
  });
}
if (exportCsvBtn) {
  exportCsvBtn.addEventListener('click', () => {
    const ds = getExportDataset();
    if (ds.rows.length === 0) return;
    const csv = buildCsvExport(ds);
    downloadTextFile(`dj-setlist-${getDateStamp()}.csv`, csv, 'text/csv;charset=utf-8');
    exportCsvBtn.textContent = isEn() ? '✓ CSV Exported' : '✓ 已导出 CSV';
    setTimeout(() => { exportCsvBtn.innerHTML = `📊 <span data-i18n="exportCsv">${escapeHtml(t('exportCsv'))}</span>`; }, 1400);
  });
}
if (exportXmlBtn) {
  exportXmlBtn.addEventListener('click', () => {
    const ds = getExportDataset();
    if (ds.rows.length === 0 || !LocalLibrary) return;
    const rootPath = (localRootPathInput?.value || localLibraryIndex?.rootPath || '').trim();
    const res = LocalLibrary.buildPlayableRekordboxXml(ds, { localMatches, rootPath });
    downloadTextFile(`dj-setlist-rekordbox-${getDateStamp()}.xml`, res.xml, 'application/xml;charset=utf-8');
    exportXmlBtn.textContent = res.matchedCount > 0
      ? (isEn() ? `✓ XML (${res.matchedCount}/${res.totalCount} local)` : `✓ XML (${res.matchedCount}/${res.totalCount} 本机)`)
      : (isEn() ? '✓ XML Exported' : '✓ 已导出 XML');
    setTimeout(() => { exportXmlBtn.innerHTML = `🎛 <span data-i18n="exportXml">${escapeHtml(t('exportXml'))}</span>`; }, 1800);
  });
}
if (exportM3u8Btn) {
  exportM3u8Btn.addEventListener('click', () => {
    const ds = getExportDataset();
    if (ds.rows.length === 0 || !LocalLibrary) return;
    const rootPath = (localRootPathInput?.value || localLibraryIndex?.rootPath || '').trim();
    const res = LocalLibrary.buildM3u8Playlist(ds, {
      localMatches,
      rootPath,
      useAbsolutePath: Boolean(rootPath)
    });
    downloadTextFile(`dj-setlist-${getDateStamp()}.m3u8`, res.m3u8, 'audio/x-mpegurl;charset=utf-8');
    exportM3u8Btn.textContent = res.matchedCount > 0
      ? `✓ M3U8 (${res.matchedCount}/${res.totalCount})`
      : (isEn() ? '✓ M3U8 Exported' : '✓ 已导出 M3U8');
    setTimeout(() => { exportM3u8Btn.innerHTML = `🎵 <span data-i18n="exportM3u8">${escapeHtml(t('exportM3u8'))}</span>`; }, 1800);
  });
}
if (exportTxtBtn) {
  exportTxtBtn.addEventListener('click', async () => {
    const ds = getExportDataset();
    if (ds.rows.length === 0) return;
    const txt = buildTextSetlistExport(ds);
    const ok = await copyUrlOnly(txt);
    exportTxtBtn.textContent = ok ? `✓ ${t('copied')}` : t('copyFailed');
    setTimeout(() => { exportTxtBtn.innerHTML = `📋 <span data-i18n="exportTxt">${escapeHtml(t('exportTxt'))}</span>`; }, 1400);
  });
}

copyAllBtn.addEventListener('click', async () => {
  const crateTracks = getActiveCrateTracks();
  if (crateTracks.length === 0) return;
  const urls = crateTracks
    .map((t) => (t.externalUrl || t.listenUrl || '').trim())
    .filter((u) => isDirectSongUrl(u));
  if (urls.length === 0) return;
  const ok = await copyUrlOnly(urls.join('\n'));
  copyAllBtn.textContent = ok ? `${t('copied')}!` : t('copyFailed');
  setTimeout(() => { copyAllBtn.textContent = t('copyLinksBtn'); }, 1400);
});

clearAllBtn.addEventListener('click', () => {
  const crateTracks = getActiveCrateTracks();
  if (crateTracks.length === 0) return;
  const crateName = getActiveCrateName();
  const defaultLabel = getClearButtonDefaultLabel();

  if (!clearConfirmTimer) {
    clearAllBtn.textContent = t('confirmClear');
    clearConfirmTimer = setTimeout(() => {
      clearConfirmTimer = null;
      clearAllBtn.textContent = getClearButtonDefaultLabel();
    }, 3200);
    return;
  }
  clearTimeout(clearConfirmTimer);
  clearConfirmTimer = null;
  clearAllBtn.textContent = defaultLabel;

  const defaultCrateId = CrateStore ? CrateStore.DEFAULT_CRATE_ID : 'default';
  const idsInCrate = new Set(crateTracks.map((t) => t.id));

  // Save persistent Undo snapshot BEFORE clearing so user can restore with 1 click!
  if (activeCrateId === 'all') {
    saveUndoSnapshot(`已清空全部收藏（共 ${crateTracks.length} 首）`);
    likedTracks = [];
    matchRefTrack = null;
    matchOnlyCompatible = false;
    wheelSelectedKey = null;
  } else if (activeCrateId === defaultCrateId) {
    saveUndoSnapshot(`已清空「默认收藏」（${crateTracks.length} 首，已归属其他歌单的歌曲仍保留）`);
    // Safe clear for Default crate: only remove 'default' from tracks that belong to other crates;
    // remove tracks that ONLY existed in 'default'.
    likedTracks = likedTracks.reduce((acc, t) => {
      if (!idsInCrate.has(t.id)) {
        acc.push(t);
        return acc;
      }
      const norm = CrateStore ? CrateStore.normalizeTrack(t) : t;
      const otherCrates = (norm.crateIds || []).filter((cid) => cid !== defaultCrateId);
      if (otherCrates.length > 0) {
        acc.push({ ...norm, crateIds: otherCrates });
      }
      return acc;
    }, []);
  } else {
    saveUndoSnapshot(`已清空歌单「${crateName}」（共 ${crateTracks.length} 首）`);
    // Safe clear for a custom crate: remove this crate ID from its tracks.
    // Tracks that also exist in other crates stay in those crates; tracks exclusive to this crate are removed (and 100% restorable via Undo).
    likedTracks = likedTracks.reduce((acc, t) => {
      if (!idsInCrate.has(t.id)) {
        acc.push(t);
        return acc;
      }
      const norm = CrateStore ? CrateStore.normalizeTrack(t) : t;
      const otherCrates = (norm.crateIds || []).filter((cid) => cid !== activeCrateId);
      if (otherCrates.length > 0) {
        acc.push({ ...norm, crateIds: otherCrates });
      }
      return acc;
    }, []);
  }

  if (matchRefTrack && !likedTracks.some((t) => t.id === matchRefTrack.id)) {
    matchRefTrack = null;
    matchOnlyCompatible = false;
  }

  persistCrateState({ likedTracks });
  recomputeLocalMatches();
  renderLikedList();
  if (currentTrack) renderPreview();
  renderScannerList();
  savePopupState();
});

// ==========================================
// Feature #3: Full-Page Tracklist Batch Scanner
// ==========================================
function updateScannerBadge() {
  if (!scannerCountBadge) return;
  if (scannedItems.length > 0) {
    scannerCountBadge.style.display = 'inline-block';
    scannerCountBadge.textContent = String(scannedItems.length);
  } else {
    scannerCountBadge.style.display = 'none';
  }
}

function setScannedItems(rawItems, sourceLabel) {
  scannerBatchCancelled = true;
  isBatchResolving = false;
  scannerSourceLabel = sourceLabel || '';
  scannedItems = (Array.isArray(rawItems) ? rawItems : []).map((it) => ({
    ...it,
    status: 'idle', // 'idle' | 'searching' | 'matched' | 'not_found'
    track: null,
    analysis: null
  }));
  updateScannerBadge();
  renderScannerList();
}

async function resolveScannerItem(item, { analyze = true } = {}) {
  if (!item) return null;
  item.status = 'searching';
  renderScannerList();

  try {
    const res = await chrome.runtime.sendMessage({
      type: 'SEARCH_TRACKS',
      query: item.query
    });
    const best = res?.ok && Array.isArray(res.tracks) && res.tracks.length > 0 ? res.tracks[0] : null;
    if (best) {
      item.track = best;
      item.status = 'matched';
      renderScannerList();
      if (analyze && best.previewUrl) {
        const analysis = await analyzeTrackAudio(best);
        if (analysis) {
          item.analysis = analysis;
          renderScannerList();
        }
      }
      return best;
    } else {
      item.status = 'not_found';
      renderScannerList();
      return null;
    }
  } catch {
    item.status = 'not_found';
    renderScannerList();
    return null;
  }
}

async function runBatchResolveScanner() {
  if (isBatchResolving) {
    scannerBatchCancelled = true;
    return;
  }
  if (scannedItems.length === 0) return;

  isBatchResolving = true;
  scannerBatchCancelled = false;
  const targets = scannedItems.filter(
    (it) => it.status === 'idle' || (it.status === 'matched' && it.track?.previewUrl && !it.analysis && !getAnalysisFor(it.track))
  );

  if (targets.length === 0) {
    isBatchResolving = false;
    renderScannerList();
    return;
  }

  let done = 0;
  const total = targets.length;

  const updateBatchBtn = () => {
    if (!batchResolveBtn) return;
    batchResolveBtn.classList.toggle('running', isBatchResolving);
    batchResolveBtn.textContent = isBatchResolving
      ? `⏹ ${t('cancelBatchBtn')} (${done}/${total})`
      : `⚡ ${t('batchMatchBtn')}`;
  };
  updateBatchBtn();

  for (const item of targets) {
    if (scannerBatchCancelled) break;
    if (!item.track) {
      await resolveScannerItem(item, { analyze: true });
    } else if (item.track.previewUrl && !getAnalysisFor(item.track)) {
      const analysis = await analyzeTrackAudio(item.track);
      if (analysis) item.analysis = analysis;
    }
    done += 1;
    updateBatchBtn();
    renderScannerList();
  }

  isBatchResolving = false;
  scannerBatchCancelled = false;
  updateBatchBtn();
  renderScannerList();
}

function renderScannerList() {
  if (!scannerListEl) return;
  updateScannerBadge();

  if (scannerStatusBar) {
    scannerStatusBar.classList.toggle('visible', scannedItems.length > 0);
  }
  if (scannerStatusText && scannedItems.length > 0) {
    const matched = scannedItems.filter((it) => it.status === 'matched').length;
    const srcText = scannerSourceLabel ? `${scannerSourceLabel} · ` : '';
    scannerStatusText.textContent = isEn()
      ? `${srcText}${scannedItems.length} tracks${matched > 0 ? ` (${matched} matched)` : ''}`
      : `${srcText}共 ${scannedItems.length} 首${matched > 0 ? `（已匹配 ${matched} 首）` : ''}`;
  }

  if (scannedItems.length === 0) {
    scannerListEl.innerHTML = `<div class="empty-liked">${escapeHtml(t('scannerEmpty'))}</div>`;
    return;
  }

  const targetCrateLabel = getActiveCrateName();

  scannerListEl.innerHTML = scannedItems.map((it) => {
    const tr = it.track;
    const analysis = it.analysis || (tr ? getAnalysisFor(tr) : null);
    const manualId = `scan-${it.id}`;
    const effectiveId = tr ? tr.id : manualId;
    const liked = isTrackLiked(effectiveId);
    const isPlayingThis = tr && playingTrackId === tr.id && !isPaused;

    const pills = [];
    if (it.status === 'searching') {
      pills.push(`<span class="dj-pill loading">${escapeHtml(t('searching'))}</span>`);
    } else if (it.status === 'not_found') {
      pills.push(`<span class="dj-pill loading">${escapeHtml(t('noPreviewFound'))}</span>`);
    }
    if (analysis?.bpm) {
      pills.push(`<span class="dj-pill bpm">⚡ ${analysis.bpm} BPM</span>`);
    }
    if (analysis?.camelot || analysis?.key) {
      pills.push(`<span class="dj-pill key">🎹 ${escapeHtml(analysis.camelot || '')}${analysis.key ? ` · ${escapeHtml(analysis.key)}` : ''}</span>`);
    }

    const displayTitle = tr ? tr.title : (it.title || it.query);
    const displaySub = tr
      ? `${tr.artist} · ${tr.source || ''}`
      : (it.artist || it.raw);

    return `
      <div class="scanner-item ${isPlayingThis ? 'playing' : ''}">
        <div class="scanner-item-top">
          ${it.timestamp ? `<span class="scanner-ts">${escapeHtml(it.timestamp)}</span>` : ''}
          ${tr?.artwork ? `<img class="liked-cover" src="${escapeHtml(tr.artwork)}" alt="" />` : ''}
          <div class="scanner-item-info">
            <div class="scanner-item-title" title="${escapeHtml(it.query)}">${escapeHtml(displayTitle)}</div>
            <div class="scanner-item-sub" title="${escapeHtml(displaySub)}">${escapeHtml(displaySub)}</div>
          </div>
          <div class="scanner-item-btns">
            <button class="mini-play scanner-play-btn" data-scan-id="${escapeHtml(it.id)}" type="button" title="${escapeHtml(isPlayingThis ? t('pause') : t('play'))}">${isPlayingThis ? '❚❚' : '▶'}</button>
            <button class="icon-btn scanner-like-btn ${liked ? 'liked' : ''}" data-scan-id="${escapeHtml(it.id)}" type="button" title="${liked ? escapeHtml(t('likeRemove')) : escapeHtml(`${t('likeAdd')} (${targetCrateLabel})`)}">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>
            </button>
          </div>
        </div>
        ${pills.length > 0 ? `<div class="dj-meta-row">${pills.join('')}</div>` : ''}
      </div>
    `;
  }).join('');

  scannerListEl.querySelectorAll('.scanner-play-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const scanId = btn.getAttribute('data-scan-id');
      const item = scannedItems.find((x) => x.id === scanId);
      if (!item) return;
      if (item.track?.previewUrl) {
        currentTrack = item.track;
        currentQuery = item.query;
        renderPreview();
        playOrToggleTrack(item.track);
        if (!getAnalysisFor(item.track)) {
          analyzeTrackAudio(item.track).then((a) => {
            if (a) {
              item.analysis = a;
              renderScannerList();
            }
          });
        }
        return;
      }
      const found = await resolveScannerItem(item, { analyze: false });
      if (found && found.previewUrl) {
        currentTrack = found;
        currentQuery = item.query;
        renderPreview();
        playOrToggleTrack(found);
        resolveLinksForTrack(found);
        analyzeTrackAudio(found).then((a) => {
          if (a) {
            item.analysis = a;
            renderScannerList();
          }
        });
      }
    });
  });

  scannerListEl.querySelectorAll('.scanner-like-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const scanId = btn.getAttribute('data-scan-id');
      const item = scannedItems.find((x) => x.id === scanId);
      if (!item) return;

      let targetTrack = item.track;
      if (!targetTrack && item.status === 'idle') {
        targetTrack = await resolveScannerItem(item, { analyze: false });
      }
      if (!targetTrack) {
        targetTrack = {
          id: `scan-${item.id}`,
          title: item.title || item.query,
          artist: item.artist || 'Unknown Artist',
          album: '',
          artwork: '',
          previewUrl: '',
          externalUrl: '',
          source: '歌单扫描',
          query: item.query
        };
      }
      await toggleLikeTrack(targetTrack);
      if (targetTrack.previewUrl && !getAnalysisFor(targetTrack)) {
        analyzeTrackAudio(targetTrack);
      }
      resolveLinksForTrack(targetTrack);
    });
  });
}

if (scanPageBtn) {
  scanPageBtn.addEventListener('click', async () => {
    scanPageBtn.disabled = true;
    scanPageBtn.textContent = isEn() ? '🔍 Scanning page…' : '🔍 正在扫描当前网页…';
    try {
      const res = await chrome.runtime.sendMessage({ type: 'SCAN_ACTIVE_TAB_TRACKLIST' });
      if (res?.ok && Array.isArray(res.items) && res.items.length > 0) {
        const titleShort = (res.pageTitle || '').slice(0, 26);
        setScannedItems(
          res.items,
          titleShort ? (isEn() ? `Page: ${titleShort}` : `网页：${titleShort}`) : (isEn() ? 'Current page' : '当前网页')
        );
      } else {
        scannedItems = [];
        updateScannerBadge();
        if (scannerStatusBar) scannerStatusBar.classList.remove('visible');
        if (scannerListEl) {
          scannerListEl.innerHTML = `
            <div class="empty-liked">
              ${escapeHtml(res?.error || (isEn() ? 'No "Artist - Track" tracklist detected on this page' : '当前网页未检测到“歌手 - 歌名”格式的曲目列表'))}<br/>
              ${isEn() ? 'Expand descriptions/comments and retry, or click' : '可先展开简介/评论区后重新扫描，或点击'} <strong>📝 ${escapeHtml(t('pasteTextBtn'))}</strong>
            </div>
          `;
        }
      }
    } catch (err) {
      if (scannerListEl) {
        scannerListEl.innerHTML = `<div class="empty-liked">${isEn() ? 'Scan failed: ' : '扫描失败：'}${escapeHtml(err?.message || (isEn() ? 'Please refresh the page and retry' : '请刷新目标网页后重试'))}</div>`;
      }
    } finally {
      scanPageBtn.disabled = false;
      scanPageBtn.innerHTML = `🔍 <span data-i18n="scanPageBtn">${escapeHtml(t('scanPageBtn'))}</span>`;
    }
  });
}

function setPasteHint(text, variant = '') {
  if (!scannerPasteHint) return;
  if (!text) {
    scannerPasteHint.textContent = '';
    scannerPasteHint.className = 'scanner-paste-hint';
    return;
  }
  scannerPasteHint.textContent = text;
  scannerPasteHint.className = `scanner-paste-hint visible${variant ? ` ${variant}` : ''}`;
}

async function autoPasteFromClipboard() {
  if (!scannerPasteInput) return;
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      throw new Error('Clipboard API unavailable');
    }
    const text = await navigator.clipboard.readText();
    const trimmed = String(text || '').trim();
    if (trimmed) {
      scannerPasteInput.value = text;
      scannerPasteInput.focus();
      scannerPasteInput.select();
      const lineCount = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
      setPasteHint(
        isEn()
          ? `✓ ${t('pastedFromClipboard')} (${lineCount} lines) — click "${t('parseTextBtn')}"`
          : `✓ 已自动粘贴剪贴板内容（${lineCount} 行），点「${t('parseTextBtn')}」即可`,
        'success'
      );
    } else {
      scannerPasteInput.focus();
      setPasteHint(
        isEn()
          ? `${t('clipboardEmpty')} — paste a tracklist manually (⌘V / Ctrl+V)`
          : `${t('clipboardEmpty')}，请手动粘贴曲目列表（⌘V / Ctrl+V）`,
        'warn'
      );
    }
  } catch {
    scannerPasteInput.focus();
    setPasteHint(
      isEn()
        ? 'Could not auto-read clipboard — press ⌘V / Ctrl+V to paste manually'
        : '无法读取剪贴板，请直接按 ⌘V / Ctrl+V 手动粘贴',
      'warn'
    );
  }
}

if (pasteToggleBtn && scannerPasteBox) {
  pasteToggleBtn.addEventListener('click', async () => {
    const visible = scannerPasteBox.classList.toggle('visible');
    pasteToggleBtn.classList.toggle('active', visible);
    if (visible) {
      await autoPasteFromClipboard();
    } else {
      setPasteHint('');
    }
  });
}
if (scannerRepasteBtn) {
  scannerRepasteBtn.addEventListener('click', async () => {
    await autoPasteFromClipboard();
  });
}
if (scannerPasteClose && scannerPasteBox) {
  scannerPasteClose.addEventListener('click', () => {
    scannerPasteBox.classList.remove('visible');
    if (pasteToggleBtn) pasteToggleBtn.classList.remove('active');
    setPasteHint('');
  });
}
if (scannerParseBtn && scannerPasteInput) {
  scannerParseBtn.addEventListener('click', () => {
    if (!TracklistScanner) return;
    const raw = scannerPasteInput.value.trim();
    if (!raw) return;
    const parsed = TracklistScanner.parseTracklistText(raw);
    if (parsed.length > 0) {
      setScannedItems(parsed, isEn() ? 'Pasted text' : '粘贴文本');
      if (scannerPasteBox) scannerPasteBox.classList.remove('visible');
      if (pasteToggleBtn) pasteToggleBtn.classList.remove('active');
      setPasteHint('');
    } else if (scannerListEl) {
      scannerListEl.innerHTML = `<div class="empty-liked">${isEn() ? 'No "Artist - Track" lines detected. Check the text format and retry.' : '未从文本中识别出“歌手 - 歌名”曲目行，请检查每行格式后重试'}</div>`;
    }
  });
}
if (batchResolveBtn) {
  batchResolveBtn.addEventListener('click', runBatchResolveScanner);
}
if (scannerClearBtn) {
  scannerClearBtn.addEventListener('click', () => {
    setScannedItems([], '');
  });
}

// ==========================================
// Quick Search & Live Offscreen Audio State Sync
// ==========================================
async function runPopupSearch(q) {
  currentQuery = q;
  currentTrack = null;
  currentTranspose = 0;
  previewBox.classList.add('visible');
  previewBox.innerHTML = `<div class="status-msg">${escapeHtml(t('searching'))}</div>`;

  let res = null;
  try {
    res = await chrome.runtime.sendMessage({ type: 'SEARCH_TRACKS', query: q });
  } catch {
    res = null;
  }
  if (res?.ok && res.tracks?.length > 0) {
    currentTrack = res.tracks[0];
    renderPreview();
    savePopupState();
    resolveLinksForTrack(currentTrack);
    analyzeTrackAudio(currentTrack);
    playOrToggleTrack(currentTrack, { resetTranspose: true });
  } else {
    renderPreview();
    savePopupState();
  }
}

searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = searchInput.value.trim();
  if (!q) return;
  runPopupSearch(q);
});

function applyAudioStatePayload(state) {
  if (!state) return;
  const prevTrackId = playingTrackId;
  const prevPaused = isPaused;
  const prevRate = currentPlaybackRate;
  const prevKeyLock = currentPreservesPitch;
  const prevTranspose = currentTranspose;

  playingTrackId = state.trackId;
  isPaused = state.paused || state.ended;
  if (typeof state.currentTime === 'number' && Number.isFinite(state.currentTime)) {
    currentAudioTime = state.ended ? 0 : Math.max(0, state.currentTime);
  }
  if (typeof state.duration === 'number' && Number.isFinite(state.duration) && state.duration > 0) {
    currentAudioDuration = state.duration;
  }
  if (typeof state.playbackRate === 'number' && Number.isFinite(state.playbackRate)) {
    currentPlaybackRate = state.playbackRate;
  }
  if (typeof state.preservesPitch === 'boolean') {
    currentPreservesPitch = state.preservesPitch;
  }
  if (typeof state.transpose === 'number' && Number.isFinite(state.transpose)) {
    currentTranspose = clampTranspose(state.transpose);
  }

  // Apply deferred seek once the newly started track reports valid metadata/duration
  if (
    pendingSeekTrackId &&
    state.trackId === pendingSeekTrackId &&
    Number.isFinite(state.duration) &&
    state.duration > 0
  ) {
    const ratioToSeek = pendingSeekRatio;
    pendingSeekTrackId = null;
    pendingSeekRatio = null;
    sendSeekRatio(ratioToSeek);
  }

  // Avoid tearing down previewBox while user is actively dragging the pitch slider
  const activeEl = document.activeElement;
  const isDraggingSlider = activeEl && activeEl.classList && activeEl.classList.contains('pitch-slider');
  if (currentTrack && !isDraggingSlider && (prevTrackId !== playingTrackId || prevPaused !== isPaused || Math.abs(prevRate - currentPlaybackRate) > 0.001 || prevKeyLock !== currentPreservesPitch || prevTranspose !== currentTranspose)) {
    renderPreview();
  }
  if (prevTrackId !== playingTrackId || prevPaused !== isPaused) {
    renderLikedList();
    renderScannerList();
  }

  // Smoothly sweep waveform playheads in #preview-box and #liked-list without full re-render
  syncAllWaveformPlayheads();
}

// Sync live audio playback state from offscreen player on popup open
chrome.runtime.sendMessage({ type: 'AUDIO_CONTROL', action: 'GET_STATE', fromPopup: true })
  .then((res) => {
    if (res?.ok) {
      if (res.state) applyAudioStatePayload(res.state);
      if (res.autoMix) applyAutoMixStatePayload(res.autoMix);
    }
  })
  .catch(() => {});

// Auto-search when opened as standalone fallback (?q=...), or open export panel (?openExport=1), or direct tab (?tab=transposer), else restore remembered state
const initialQuery = urlParams.get('q');
const autoOpenExport = urlParams.get('openExport') === '1';
const initialTabParam = urlParams.get('tab');
const initialTab = ['liked', 'scanner', 'transposer', 'settings'].includes(initialTabParam)
  ? initialTabParam
  : null;

if (initialTab) {
  setActiveTab(initialTab, false);
}

if (initialQuery && initialQuery.trim()) {
  searchInput.value = initialQuery.trim();
  runPopupSearch(initialQuery.trim());
} else {
  chrome.storage.local.get({ popupState: null }, (stored) => {
    if (chrome.runtime.lastError) return;
    const st = stored?.popupState;
    if (st) {
      if (!initialTab && st.activeTab) setActiveTab(st.activeTab, false);
      if (st.activeCrateId) activeCrateId = st.activeCrateId;
      if (st.likedSortMode) {
        likedSortMode = st.likedSortMode;
        bpmSortDesc = Boolean(st.bpmSortDesc);
        updateSortBarUI();
      }
      if (st.wheelSelectedKey) {
        wheelSelectedKey = st.wheelSelectedKey;
        wheelOnlyCompatible = st.wheelOnlyCompatible !== false;
      } else if (st.matchRefTrack) {
        matchRefTrack = st.matchRefTrack;
        matchOnlyCompatible = Boolean(st.matchOnlyCompatible);
      }
      if (typeof st.popupWheelOpen === 'boolean') {
        popupWheelOpen = st.popupWheelOpen;
      }
      if ([1, 2, 3].includes(Number(st.gridCols))) {
        applyGridCols(Number(st.gridCols), { persist: false });
      }
      if (Number.isFinite(Number(st.autoMixCrossfadeSec))) {
        autoMixState.crossfadeSec = Number(st.autoMixCrossfadeSec);
      }
      if (typeof st.autoMixBassSwap === 'boolean') {
        autoMixState.bassSwap = st.autoMixBassSwap;
      }
      if (typeof st.autoMixBpmMatch === 'boolean') {
        autoMixState.autoBpmMatch = st.autoMixBpmMatch;
      }
      renderAutoMixBar();
      if (typeof st.query === 'string' && searchInput) {
        searchInput.value = st.query;
      }
      if (st.currentQuery) currentQuery = st.currentQuery;
      if (st.track && st.track.id) {
        currentTrack = st.track;
        if (st.track.directLinks) {
          resolvedLinksByTrack[st.track.id] = st.track.directLinks;
        }
        if (st.track.analysis) {
          analysisByTrack[st.track.id] = st.track.analysis;
        }
      }
      if (currentQuery || currentTrack) {
        renderPreview();
      }
      renderLikedList();
      if (typeof st.likedScrollTop === 'number' && likedListEl) {
        savedScrollTop = st.likedScrollTop;
        requestAnimationFrame(() => {
          likedListEl.scrollTop = savedScrollTop;
        });
      }
    }
    if (autoOpenExport) {
      setActiveTab('liked', false);
      openExportPanel();
    } else if (initialTab) {
      setActiveTab(initialTab, false);
    }
  });
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.target === 'popup' && message.type === 'AUDIO_STATE') {
    applyAudioStatePayload(message.payload);
  } else if (message.target === 'popup' && message.type === 'AUTOMIX_STATE') {
    applyAutoMixStatePayload(message.payload);
  } else if (message.target === 'popup' && message.type === 'AUDIO_ERROR') {
    isPaused = true;
    renderPreview();
    renderLikedList();
    renderScannerList();
  }
});
