const audio = document.getElementById('player');

let currentTrackId = null;
let lastEmitTime = 0;

function emitState(force = false) {
  const now = Date.now();
  if (!force && now - lastEmitTime < 150) return;
  lastEmitTime = now;

  chrome.runtime.sendMessage({
    target: 'background',
    type: 'AUDIO_STATE',
    payload: {
      trackId: currentTrackId,
      paused: audio.paused,
      ended: audio.ended,
      currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      duration: Number.isFinite(audio.duration) ? audio.duration : 30,
      volume: audio.volume,
      muted: audio.muted
    }
  }).catch(() => {});
}

audio.addEventListener('play', () => emitState(true));
audio.addEventListener('pause', () => emitState(true));
audio.addEventListener('ended', () => emitState(true));
audio.addEventListener('loadedmetadata', () => emitState(true));
audio.addEventListener('timeupdate', () => emitState(false));
audio.addEventListener('error', () => {
  if (!audio.getAttribute('src')) return;
  chrome.runtime.sendMessage({
    target: 'background',
    type: 'AUDIO_ERROR',
    payload: {
      trackId: currentTrackId,
      message: '音频预览加载失败，请尝试切换其他匹配项或直达音乐平台'
    }
  }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.target !== 'offscreen') return false;

  const { type, payload } = message;

  if (type === 'PLAY') {
    const { url, trackId, volume } = payload;
    if (typeof volume === 'number') {
      audio.volume = Math.max(0, Math.min(1, volume));
    }
    if (currentTrackId !== trackId || audio.src !== url) {
      currentTrackId = trackId;
      audio.src = url;
      audio.currentTime = 0;
    }
    audio.play()
      .then(() => {
        emitState(true);
        sendResponse({ ok: true });
      })
      .catch((err) => {
        sendResponse({ ok: false, error: err?.message || 'Playback failed' });
      });
    return true;
  }

  if (type === 'PAUSE') {
    audio.pause();
    emitState(true);
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'TOGGLE') {
    if (audio.paused) {
      audio.play().then(() => {
        emitState(true);
        sendResponse({ ok: true });
      }).catch((err) => {
        sendResponse({ ok: false, error: err?.message || 'Playback failed' });
      });
      return true;
    } else {
      audio.pause();
      emitState(true);
      sendResponse({ ok: true });
      return false;
    }
  }

  if (type === 'SEEK') {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const ratio = Math.max(0, Math.min(1, payload.ratio));
      audio.currentTime = ratio * audio.duration;
      emitState(true);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'SET_VOLUME') {
    audio.volume = Math.max(0, Math.min(1, payload.volume));
    audio.muted = payload.volume === 0;
    emitState(true);
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'STOP') {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    currentTrackId = null;
    emitState(true);
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
