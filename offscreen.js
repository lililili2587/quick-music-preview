const audio = document.getElementById('player');

const MAX_DECODED_CACHE = 4;
const MAX_TRANSPOSED_CACHE = 8;

let currentTrackId = null;
let currentUrl = '';
let lastEmitTime = 0;
let currentPlaybackRate = 1.0;
let currentPreservesPitch = true;
let currentTranspose = 0;
let currentVolume = Number.isFinite(audio.volume) ? audio.volume : 1.0;
let currentMuted = Boolean(audio.muted);

// Web Audio transposed playback engine (active when currentTranspose !== 0)
let audioCtx = null;
let waGain = null;
let waSource = null;
let waBuffer = null;
let waActive = false;
let waPlaying = false;
let waEnded = false;
let waOffset = 0;
let waStartCtxTime = 0;
let waTimer = null;
let opSeq = 0;

// Web Audio Dual-Deck DJ Auto-Mix Crossfader Engine
const FADE_STEPS = 32;
const EQUAL_POWER_OUT = (() => {
  const arr = new Float32Array(FADE_STEPS);
  for (let i = 0; i < FADE_STEPS; i++) {
    arr[i] = Math.cos((i / (FADE_STEPS - 1)) * Math.PI * 0.5);
  }
  return arr;
})();
const EQUAL_POWER_IN = (() => {
  const arr = new Float32Array(FADE_STEPS);
  for (let i = 0; i < FADE_STEPS; i++) {
    arr[i] = Math.sin((i / (FADE_STEPS - 1)) * Math.PI * 0.5);
  }
  return arr;
})();

const autoMix = {
  active: false,
  paused: false,
  phase: 'idle', // 'idle' | 'loading' | 'playing' | 'crossfading' | 'ended'
  queue: [],
  index: 0,
  crossfadeSec: 6,
  bassSwap: true,
  autoBpmMatch: true,
  deckA: null, // { index, track, buffer, source, lowEq, gain, startedAtCtx, offsetSec, rate, duration }
  deckB: null,
  mixStartCtxTime: 0,
  mixDurationSec: 0,
  pausedOffsetSec: 0,
  timer: null,
  seq: 0,
  lastEmit: 0,
  crossfadingLock: false
};

function clampCrossfadeSec(sec) {
  const n = Number(sec);
  if (!Number.isFinite(n)) return 6;
  return Math.max(3, Math.min(12, Math.round(n)));
}

function calcAutoMixRate(bpmA, bpmB) {
  const a = Number(bpmA);
  const b = Number(bpmB);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return 1.0;
  const candidates = [a / b, (a * 2) / b, (a * 0.5) / b];
  let best = 1.0;
  let bestDist = Infinity;
  for (const r of candidates) {
    const dist = Math.abs(r - 1.0);
    if (dist < bestDist) {
      bestDist = dist;
      best = r;
    }
  }
  if (best < 0.88 || best > 1.12) return 1.0;
  return Math.max(0.92, Math.min(1.08, best));
}

function disposeAutoMixDeck(deck) {
  if (!deck) return;
  if (deck.source) {
    try { deck.source.onended = null; } catch {}
    try { deck.source.stop(); } catch {}
    try { deck.source.disconnect(); } catch {}
  }
  if (deck.lowEq) {
    try { deck.lowEq.disconnect(); } catch {}
  }
  if (deck.gain) {
    try { deck.gain.disconnect(); } catch {}
  }
}

function stopAutoMixTimer() {
  if (autoMix.timer !== null) {
    clearInterval(autoMix.timer);
    autoMix.timer = null;
  }
}

function getDeckPositionSec(deck) {
  if (!deck) return 0;
  const dur = Number.isFinite(deck.duration) && deck.duration > 0 ? deck.duration : 30;
  if (autoMix.paused || !audioCtx || !deck.source) {
    return Math.max(0, Math.min(dur, deck.offsetSec || 0));
  }
  const elapsed = Math.max(0, audioCtx.currentTime - deck.startedAtCtx) * (deck.rate || 1.0);
  return Math.max(0, Math.min(dur, (deck.offsetSec || 0) + elapsed));
}

function getAutoMixState() {
  const curTrack = autoMix.queue[autoMix.index] || null;
  const nextTrack = autoMix.queue[autoMix.index + 1] || null;
  const deckATime = autoMix.deckA ? getDeckPositionSec(autoMix.deckA) : autoMix.pausedOffsetSec;
  const deckADur = autoMix.deckA?.duration || 30;
  const deckBTime = autoMix.deckB ? getDeckPositionSec(autoMix.deckB) : 0;
  const deckBDur = autoMix.deckB?.duration || 30;

  let crossfadeProgress = 0;
  if (autoMix.phase === 'crossfading' && audioCtx && autoMix.mixDurationSec > 0) {
    crossfadeProgress = Math.max(
      0,
      Math.min(1, (audioCtx.currentTime - autoMix.mixStartCtxTime) / autoMix.mixDurationSec)
    );
  }

  return {
    active: autoMix.active,
    paused: autoMix.paused,
    phase: autoMix.phase,
    queueIndex: autoMix.index,
    total: autoMix.queue.length,
    currentTrack: curTrack,
    nextTrack,
    currentTime: deckATime,
    duration: deckADur,
    nextCurrentTime: deckBTime,
    nextDuration: deckBDur,
    crossfadeProgress,
    crossfadeSec: autoMix.crossfadeSec,
    bassSwap: autoMix.bassSwap,
    autoBpmMatch: autoMix.autoBpmMatch,
    deckBRate: autoMix.deckB?.rate || 1.0
  };
}

function emitAutoMixState(force = false) {
  const now = Date.now();
  if (!force && now - autoMix.lastEmit < 120) return;
  autoMix.lastEmit = now;

  chrome.runtime.sendMessage({
    target: 'background',
    type: 'AUTOMIX_STATE',
    payload: getAutoMixState()
  }).catch(() => {});
}

function stopAutoMix(shouldEmit = true) {
  autoMix.seq += 1;
  stopAutoMixTimer();
  disposeAutoMixDeck(autoMix.deckA);
  disposeAutoMixDeck(autoMix.deckB);
  autoMix.deckA = null;
  autoMix.deckB = null;
  autoMix.active = false;
  autoMix.paused = false;
  autoMix.phase = 'idle';
  autoMix.queue = [];
  autoMix.index = 0;
  autoMix.mixStartCtxTime = 0;
  autoMix.mixDurationSec = 0;
  autoMix.pausedOffsetSec = 0;
  autoMix.crossfadingLock = false;
  if (shouldEmit) {
    emitAutoMixState(true);
  }
}

function preloadAutoMixTrack(index) {
  const item = autoMix.queue[index];
  if (!item || !item.previewUrl) return;
  getDecodedBuffer(item.previewUrl).catch(() => {});
}

function createAutoMixDeckNode(buffer, track, index, offsetSec, rate = 1.0, initialGain = 1.0, initialLowDb = 0) {
  const ctx = ensureAudioContext();
  const master = ensureWebAudioGain();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.setValueAtTime(rate, ctx.currentTime);

  const lowEq = ctx.createBiquadFilter();
  lowEq.type = 'lowshelf';
  lowEq.frequency.setValueAtTime(250, ctx.currentTime);
  lowEq.gain.setValueAtTime(initialLowDb, ctx.currentTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(initialGain, ctx.currentTime);

  source.connect(lowEq);
  lowEq.connect(gain);
  gain.connect(master);

  const dur = Number.isFinite(buffer?.duration) && buffer.duration > 0 ? buffer.duration : 30;
  const clampedOffset = Math.max(0, Math.min(Math.max(0, dur - 0.1), Number(offsetSec) || 0));

  return {
    index,
    track,
    buffer,
    source,
    lowEq,
    gain,
    startedAtCtx: ctx.currentTime,
    offsetSec: clampedOffset,
    rate,
    duration: dur
  };
}

async function startAutoMixCrossfade(expectedSeq) {
  if (expectedSeq !== autoMix.seq || !autoMix.active || autoMix.paused) return;
  if (autoMix.phase === 'crossfading' || autoMix.crossfadingLock) return;
  const nextIdx = autoMix.index + 1;
  const nextTrack = autoMix.queue[nextIdx];
  if (!nextTrack || !nextTrack.previewUrl || !autoMix.deckA) return;

  autoMix.crossfadingLock = true;
  try {
    const nextBuffer = await getDecodedBuffer(nextTrack.previewUrl);
    if (expectedSeq !== autoMix.seq || !autoMix.active || autoMix.paused || !autoMix.deckA) return;

    const ctx = ensureAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (expectedSeq !== autoMix.seq || !autoMix.active || autoMix.paused || !autoMix.deckA) return;

    const now = ctx.currentTime;
    const posA = getDeckPositionSec(autoMix.deckA);
    const remA = Math.max(0.5, autoMix.deckA.duration - posA);
    const durB = Number.isFinite(nextBuffer.duration) && nextBuffer.duration > 0 ? nextBuffer.duration : 30;
    const mixDur = Math.max(1.2, Math.min(autoMix.crossfadeSec, remA - 0.08, durB * 0.48));

    const rateB = autoMix.autoBpmMatch
      ? calcAutoMixRate(autoMix.deckA.track?.bpm, nextTrack.bpm)
      : 1.0;

    const initLowB = autoMix.bassSwap ? -18 : 0;
    const deckB = createAutoMixDeckNode(nextBuffer, nextTrack, nextIdx, 0, rateB, 0.0001, initLowB);

    // Schedule equal-power crossfade on Deck A (out) & Deck B (in)
    autoMix.deckA.gain.gain.cancelScheduledValues(now);
    autoMix.deckA.gain.gain.setValueAtTime(1.0, now);
    autoMix.deckA.gain.gain.setValueCurveAtTime(EQUAL_POWER_OUT, now, mixDur);

    deckB.gain.gain.cancelScheduledValues(now);
    deckB.gain.gain.setValueAtTime(0.0001, now);
    deckB.gain.gain.setValueCurveAtTime(EQUAL_POWER_IN, now, mixDur);

    // Classic DJ Bass-Swap EQ at the middle of the transition
    if (autoMix.bassSwap) {
      const swapStart = now + mixDur * 0.35;
      const swapEnd = now + mixDur * 0.65;
      autoMix.deckA.lowEq.gain.cancelScheduledValues(now);
      autoMix.deckA.lowEq.gain.setValueAtTime(0, now);
      autoMix.deckA.lowEq.gain.setValueAtTime(0, swapStart);
      autoMix.deckA.lowEq.gain.linearRampToValueAtTime(-18, swapEnd);

      deckB.lowEq.gain.cancelScheduledValues(now);
      deckB.lowEq.gain.setValueAtTime(-18, now);
      deckB.lowEq.gain.setValueAtTime(-18, swapStart);
      deckB.lowEq.gain.linearRampToValueAtTime(0, swapEnd);
    }

    // Smooth BPM glide back to 1.0 after the beatmatched handoff
    if (Math.abs(rateB - 1.0) > 0.002) {
      const glideStart = now + mixDur * 0.72;
      const glideEnd = now + mixDur + 3.5;
      deckB.source.playbackRate.setValueAtTime(rateB, now);
      deckB.source.playbackRate.setValueAtTime(rateB, glideStart);
      deckB.source.playbackRate.linearRampToValueAtTime(1.0, glideEnd);
    }

    deckB.startedAtCtx = now;
    deckB.source.start(now, 0);

    autoMix.deckB = deckB;
    autoMix.mixStartCtxTime = now;
    autoMix.mixDurationSec = mixDur;
    autoMix.phase = 'crossfading';

    // Preload the track after next while crossfading
    preloadAutoMixTrack(nextIdx + 1);
    emitAutoMixState(true);
  } catch {
    // If next track fails to decode, skip forward on track end
    if (expectedSeq === autoMix.seq && autoMix.active) {
      if (nextIdx + 1 < autoMix.queue.length) {
        autoMix.index = nextIdx;
        startAutoMixAt(nextIdx + 1, 0, false, expectedSeq);
      }
    }
  } finally {
    autoMix.crossfadingLock = false;
  }
}

function startAutoMixTick(expectedSeq) {
  stopAutoMixTimer();
  autoMix.timer = setInterval(() => {
    if (expectedSeq !== autoMix.seq || !autoMix.active || autoMix.paused) {
      stopAutoMixTimer();
      return;
    }

    if (autoMix.phase === 'playing' && autoMix.deckA) {
      const posA = getDeckPositionSec(autoMix.deckA);
      const remA = autoMix.deckA.duration - posA;
      const hasNext = autoMix.index + 1 < autoMix.queue.length;
      if (hasNext && remA <= autoMix.crossfadeSec + 0.15) {
        startAutoMixCrossfade(expectedSeq);
      } else if (!hasNext && remA <= 0.08) {
        disposeAutoMixDeck(autoMix.deckA);
        autoMix.deckA = null;
        autoMix.phase = 'ended';
        autoMix.paused = true;
        autoMix.active = false;
        stopAutoMixTimer();
        emitAutoMixState(true);
        return;
      }
      emitAutoMixState(false);
    } else if (autoMix.phase === 'crossfading' && autoMix.deckB && audioCtx) {
      const elapsed = audioCtx.currentTime - autoMix.mixStartCtxTime;
      if (elapsed >= autoMix.mixDurationSec) {
        const prevA = autoMix.deckA;
        const promoted = autoMix.deckB;
        autoMix.deckA = promoted;
        autoMix.deckB = null;
        autoMix.index = promoted.index;
        autoMix.phase = 'playing';
        autoMix.mixStartCtxTime = 0;
        autoMix.mixDurationSec = 0;
        // Reset promoted deck rate tracking cleanly once glide completes
        promoted.rate = 1.0;
        disposeAutoMixDeck(prevA);
        preloadAutoMixTrack(autoMix.index + 1);
        emitAutoMixState(true);
        return;
      }
      emitAutoMixState(false);
    }
  }, 120);
}

async function startAutoMixAt(index, offsetSec = 0, startNearEnd = false, expectedSeq = null) {
  const seq = expectedSeq !== null ? expectedSeq : ++autoMix.seq;
  const clampedIdx = Math.max(0, Math.min(autoMix.queue.length - 1, Number(index) || 0));
  const track = autoMix.queue[clampedIdx];
  if (!track || !track.previewUrl) {
    stopAutoMix(true);
    return { ok: false, error: 'No playable track' };
  }

  stopAutoMixTimer();
  disposeAutoMixDeck(autoMix.deckA);
  disposeAutoMixDeck(autoMix.deckB);
  autoMix.deckA = null;
  autoMix.deckB = null;
  autoMix.crossfadingLock = false;
  autoMix.active = true;
  autoMix.paused = false;
  autoMix.index = clampedIdx;
  autoMix.phase = 'loading';
  autoMix.mixStartCtxTime = 0;
  autoMix.mixDurationSec = 0;
  emitAutoMixState(true);

  try {
    const buffer = await getDecodedBuffer(track.previewUrl);
    if (seq !== autoMix.seq) return { ok: true };

    const ctx = ensureAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (seq !== autoMix.seq) return { ok: true };

    const dur = Number.isFinite(buffer.duration) && buffer.duration > 0 ? buffer.duration : 30;
    let startOffset = Math.max(0, Math.min(Math.max(0, dur - 0.5), Number(offsetSec) || 0));
    if (startNearEnd && clampedIdx + 1 < autoMix.queue.length) {
      startOffset = Math.max(0, dur - autoMix.crossfadeSec - 2.5);
    }

    const deckA = createAutoMixDeckNode(buffer, track, clampedIdx, startOffset, 1.0, 1.0, 0);
    deckA.startedAtCtx = ctx.currentTime;
    deckA.source.start(ctx.currentTime, startOffset);

    autoMix.deckA = deckA;
    autoMix.phase = 'playing';
    preloadAutoMixTrack(clampedIdx + 1);
    startAutoMixTick(seq);
    emitAutoMixState(true);
    return { ok: true };
  } catch (err) {
    if (seq !== autoMix.seq) return { ok: true };
    if (clampedIdx + 1 < autoMix.queue.length) {
      return startAutoMixAt(clampedIdx + 1, 0, false, seq);
    }
    stopAutoMix(true);
    return { ok: false, error: err?.message || 'Auto-Mix decode failed' };
  }
}

const decodedBufferCache = new Map();
const transposedBufferCache = new Map();
const pendingDecodes = new Map();

function clampPlaybackRate(rate) {
  const num = Number(rate);
  if (!Number.isFinite(num)) return 1.0;
  return Math.max(0.85, Math.min(1.15, num));
}

function clampTranspose(semitones) {
  const num = Math.round(Number(semitones));
  if (!Number.isFinite(num)) return 0;
  return Math.max(-6, Math.min(6, num));
}

function cacheGet(map, key) {
  if (!map.has(key)) return undefined;
  const value = map.get(key);
  map.delete(key);
  map.set(key, value);
  return value;
}

function cacheSet(map, key, value, maxEntries) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > maxEntries) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
}

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

function ensureWebAudioGain() {
  const ctx = ensureAudioContext();
  if (!waGain) {
    waGain = ctx.createGain();
    waGain.connect(ctx.destination);
  }
  waGain.gain.value = currentMuted ? 0 : currentVolume;
  return waGain;
}

function applyWebAudioGain() {
  if (waGain) {
    waGain.gain.value = currentMuted ? 0 : currentVolume;
  }
}

function getWebAudioDuration() {
  if (waBuffer && Number.isFinite(waBuffer.duration) && waBuffer.duration > 0) {
    return waBuffer.duration;
  }
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    return audio.duration;
  }
  return 30;
}

function getWebAudioCurrentTime() {
  const dur = getWebAudioDuration();
  if (!waPlaying || !audioCtx) {
    return Math.max(0, Math.min(dur, waOffset));
  }
  const elapsed = Math.max(0, audioCtx.currentTime - waStartCtxTime) * currentPlaybackRate;
  return Math.max(0, Math.min(dur, waOffset + elapsed));
}

function stopWaTimer() {
  if (waTimer !== null) {
    clearInterval(waTimer);
    waTimer = null;
  }
}

function startWaTimer() {
  stopWaTimer();
  waTimer = setInterval(() => {
    if (!waActive || !waPlaying) {
      stopWaTimer();
      return;
    }
    emitState(false);
  }, 150);
}

function stopWebAudioSource() {
  if (waSource) {
    const prev = waSource;
    waSource = null;
    prev.onended = null;
    try {
      prev.stop();
    } catch {
      // Ignore if already stopped
    }
    try {
      prev.disconnect();
    } catch {
      // Ignore disconnect errors
    }
  }
  stopWaTimer();
}

function resetWebAudioState() {
  stopWebAudioSource();
  waActive = false;
  waPlaying = false;
  waEnded = false;
  waBuffer = null;
  waOffset = 0;
  waStartCtxTime = 0;
}

async function getDecodedBuffer(url) {
  const cached = cacheGet(decodedBufferCache, url);
  if (cached) return cached;

  if (pendingDecodes.has(url)) {
    return pendingDecodes.get(url);
  }

  const decodePromise = (async () => {
    const ctx = ensureAudioContext();
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Audio fetch failed (${res.status})`);
    }
    const arrayBuffer = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    cacheSet(decodedBufferCache, url, decoded, MAX_DECODED_CACHE);
    return decoded;
  })();

  pendingDecodes.set(url, decodePromise);
  try {
    return await decodePromise;
  } finally {
    if (pendingDecodes.get(url) === decodePromise) {
      pendingDecodes.delete(url);
    }
  }
}

async function getTransposedBuffer(url, semitones) {
  const semi = clampTranspose(semitones);
  const cacheKey = `${url}::${semi}`;
  const cached = cacheGet(transposedBufferCache, cacheKey);
  if (cached) return cached;

  if (!window.QmpPitchShifter || typeof window.QmpPitchShifter.transposeAudioBuffer !== 'function') {
    throw new Error('Pitch shifter engine not loaded');
  }

  const decoded = await getDecodedBuffer(url);
  const transposed = window.QmpPitchShifter.transposeAudioBuffer(decoded, semi, {
    preserveTempo: true
  });
  cacheSet(transposedBufferCache, cacheKey, transposed, MAX_TRANSPOSED_CACHE);
  return transposed;
}

async function startWebAudioFrom(buffer, offsetSec, expectedOp) {
  const ctx = ensureAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  if (expectedOp !== undefined && expectedOp !== opSeq) return false;

  stopWebAudioSource();

  const dur = Number.isFinite(buffer?.duration) ? buffer.duration : 0;
  const startOffset = Math.max(0, Math.min(dur, Number(offsetSec) || 0));
  if (dur > 0 && startOffset >= dur - 0.01) {
    waPlaying = false;
    waEnded = true;
    waOffset = dur;
    return false;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = currentPlaybackRate;

  const gain = ensureWebAudioGain();
  gain.gain.value = currentMuted ? 0 : currentVolume;
  source.connect(gain);

  waSource = source;
  waOffset = startOffset;
  waStartCtxTime = ctx.currentTime;
  waPlaying = true;
  waEnded = false;

  source.onended = () => {
    if (waSource !== source) return;
    waSource = null;
    waPlaying = false;
    waEnded = true;
    waOffset = dur;
    stopWaTimer();
    emitState(true);
  };

  source.start(0, startOffset);
  startWaTimer();
  return true;
}

function waitForAudioMetadata(timeoutMs = 2000) {
  if (audio.readyState >= 1) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      audio.removeEventListener('loadedmetadata', finish);
      audio.removeEventListener('canplay', finish);
      audio.removeEventListener('error', finish);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    audio.addEventListener('loadedmetadata', finish, { once: true });
    audio.addEventListener('canplay', finish, { once: true });
    audio.addEventListener('error', finish, { once: true });
  });
}

function applyPitchSettings() {
  audio.defaultPlaybackRate = currentPlaybackRate;
  audio.playbackRate = currentPlaybackRate;
  if ('preservesPitch' in audio) {
    audio.preservesPitch = currentPreservesPitch;
  }
  if ('webkitPreservesPitch' in audio) {
    audio.webkitPreservesPitch = currentPreservesPitch;
  }
  if (waSource) {
    waSource.playbackRate.value = currentPlaybackRate;
  }
}

applyPitchSettings();

function getPlaybackState() {
  if (waActive) {
    return {
      trackId: currentTrackId,
      paused: !waPlaying,
      ended: waEnded,
      currentTime: getWebAudioCurrentTime(),
      duration: getWebAudioDuration(),
      volume: currentVolume,
      muted: currentMuted,
      playbackRate: currentPlaybackRate,
      preservesPitch: currentPreservesPitch,
      transpose: currentTranspose
    };
  }
  return {
    trackId: currentTrackId,
    paused: audio.paused,
    ended: audio.ended,
    currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
    duration: Number.isFinite(audio.duration) ? audio.duration : 30,
    volume: audio.volume,
    muted: audio.muted,
    playbackRate: Number.isFinite(audio.playbackRate) ? audio.playbackRate : currentPlaybackRate,
    preservesPitch: typeof audio.preservesPitch === 'boolean' ? audio.preservesPitch : currentPreservesPitch,
    transpose: currentTranspose
  };
}

function emitState(force = false) {
  const now = Date.now();
  if (!force && now - lastEmitTime < 150) return;
  lastEmitTime = now;

  chrome.runtime.sendMessage({
    target: 'background',
    type: 'AUDIO_STATE',
    payload: getPlaybackState()
  }).catch(() => {});
}

audio.addEventListener('play', () => {
  if (!waActive) emitState(true);
});
audio.addEventListener('pause', () => {
  if (!waActive) emitState(true);
});
audio.addEventListener('ended', () => {
  if (!waActive) emitState(true);
});
audio.addEventListener('loadedmetadata', () => {
  applyPitchSettings();
  if (!waActive) emitState(true);
});
audio.addEventListener('timeupdate', () => {
  if (!waActive) emitState(false);
});
audio.addEventListener('error', () => {
  if (waActive || !audio.getAttribute('src')) return;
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
    if (autoMix.active) stopAutoMix(true);
    const myOp = ++opSeq;
    const { url, trackId, volume, playbackRate, preservesPitch, resetTranspose } = payload || {};
    if (resetTranspose === true) {
      currentTranspose = 0;
    }
    if (typeof volume === 'number' && Number.isFinite(volume)) {
      currentVolume = Math.max(0, Math.min(1, volume));
      currentMuted = currentVolume === 0;
      audio.volume = currentVolume;
      audio.muted = currentMuted;
      applyWebAudioGain();
    }
    if (typeof playbackRate === 'number' && Number.isFinite(playbackRate)) {
      currentPlaybackRate = clampPlaybackRate(playbackRate);
    }
    if (typeof preservesPitch === 'boolean') {
      currentPreservesPitch = preservesPitch;
    }

    const nextUrl = url || '';
    const isNewTrack = currentTrackId !== trackId || currentUrl !== nextUrl;
    currentTrackId = trackId;
    currentUrl = nextUrl;

    if (currentTranspose === 0) {
      resetWebAudioState();
      if (isNewTrack || audio.src !== nextUrl) {
        audio.src = nextUrl;
        audio.currentTime = 0;
      }
      applyPitchSettings();
      audio.play()
        .then(() => {
          if (myOp !== opSeq) {
            sendResponse({ ok: true });
            return;
          }
          applyPitchSettings();
          emitState(true);
          sendResponse({ ok: true });
        })
        .catch((err) => {
          sendResponse({ ok: false, error: err?.message || 'Playback failed' });
        });
      return true;
    }

    // Play with active transposition via Web Audio
    waActive = true;
    if (!audio.paused) audio.pause();
    if (isNewTrack) {
      audio.src = nextUrl;
      audio.currentTime = 0;
      waOffset = 0;
      waEnded = false;
      waBuffer = null;
    }
    stopWebAudioSource();
    waPlaying = false;

    (async () => {
      try {
        const buffer = await getTransposedBuffer(nextUrl, currentTranspose);
        if (myOp !== opSeq) {
          sendResponse({ ok: true });
          return;
        }
        waBuffer = buffer;
        const startOffset = waEnded ? 0 : Math.max(0, Math.min(buffer.duration, waOffset));
        await startWebAudioFrom(buffer, startOffset, myOp);
        if (myOp !== opSeq) {
          sendResponse({ ok: true });
          return;
        }
        emitState(true);
        sendResponse({ ok: true });
      } catch (err) {
        if (myOp !== opSeq) {
          sendResponse({ ok: true });
          return;
        }
        // Fallback to native playback at original pitch if transposition fails
        currentTranspose = 0;
        resetWebAudioState();
        if (audio.src !== nextUrl) {
          audio.src = nextUrl;
          audio.currentTime = 0;
        }
        applyPitchSettings();
        try {
          await audio.play();
          applyPitchSettings();
          emitState(true);
          sendResponse({ ok: true, transpose: 0 });
        } catch (playErr) {
          sendResponse({ ok: false, error: playErr?.message || err?.message || 'Playback failed' });
        }
      }
    })();
    return true;
  }

  if (type === 'PAUSE') {
    if (waActive) {
      if (waPlaying) {
        waOffset = getWebAudioCurrentTime();
        waPlaying = false;
        stopWebAudioSource();
      }
      emitState(true);
      sendResponse({ ok: true });
      return false;
    }
    audio.pause();
    emitState(true);
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'TOGGLE') {
    if (autoMix.active) stopAutoMix(true);
    if (waActive) {
      if (waPlaying) {
        waOffset = getWebAudioCurrentTime();
        waPlaying = false;
        stopWebAudioSource();
        emitState(true);
        sendResponse({ ok: true });
        return false;
      }

      const myOp = ++opSeq;
      (async () => {
        try {
          let buffer = waBuffer;
          if (!buffer) {
            if (!currentUrl) {
              sendResponse({ ok: false, error: 'No audio loaded' });
              return;
            }
            buffer = await getTransposedBuffer(currentUrl, currentTranspose);
            if (myOp !== opSeq) {
              sendResponse({ ok: true });
              return;
            }
            waBuffer = buffer;
          }
          const dur = buffer.duration || 0;
          const startAt = (waEnded || (dur > 0 && waOffset >= dur - 0.05)) ? 0 : waOffset;
          await startWebAudioFrom(buffer, startAt, myOp);
          if (myOp !== opSeq) {
            sendResponse({ ok: true });
            return;
          }
          emitState(true);
          sendResponse({ ok: true });
        } catch (err) {
          sendResponse({ ok: false, error: err?.message || 'Playback failed' });
        }
      })();
      return true;
    }

    if (audio.paused) {
      applyPitchSettings();
      audio.play().then(() => {
        applyPitchSettings();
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
    const ratio = Math.max(0, Math.min(1, Number(payload?.ratio) || 0));
    if (waActive) {
      const dur = getWebAudioDuration();
      const targetTime = ratio * dur;
      waOffset = targetTime;
      waEnded = dur > 0 && targetTime >= dur - 0.01;
      if (waPlaying && waBuffer) {
        const myOp = ++opSeq;
        startWebAudioFrom(waBuffer, targetTime, myOp)
          .then(() => {
            emitState(true);
            sendResponse({ ok: true });
          })
          .catch((err) => {
            sendResponse({ ok: false, error: err?.message || 'Seek failed' });
          });
        return true;
      }
      emitState(true);
      sendResponse({ ok: true });
      return false;
    }

    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = ratio * audio.duration;
      emitState(true);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'SET_VOLUME') {
    const vol = Math.max(0, Math.min(1, Number(payload?.volume)));
    if (Number.isFinite(vol)) {
      currentVolume = vol;
      currentMuted = vol === 0;
      audio.volume = currentVolume;
      audio.muted = currentMuted;
      applyWebAudioGain();
      emitState(true);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'SET_PLAYBACK_RATE') {
    const { rate, preservesPitch } = payload || {};
    if (waActive && waPlaying && audioCtx) {
      waOffset = getWebAudioCurrentTime();
      waStartCtxTime = audioCtx.currentTime;
    }
    if (rate !== undefined) {
      currentPlaybackRate = clampPlaybackRate(rate);
    }
    if (typeof preservesPitch === 'boolean') {
      currentPreservesPitch = preservesPitch;
    }
    applyPitchSettings();
    emitState(true);
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'SET_TRANSPOSE') {
    const targetTranspose = clampTranspose(payload?.semitones);
    const prevTranspose = currentTranspose;

    if (
      targetTranspose === currentTranspose &&
      ((targetTranspose === 0 && !waActive) || (targetTranspose !== 0 && waActive && waBuffer))
    ) {
      emitState(true);
      sendResponse({ ok: true, transpose: currentTranspose });
      return false;
    }

    const myOp = ++opSeq;
    (async () => {
      if (targetTranspose === 0) {
        const wasPlaying = waActive ? waPlaying : (!audio.paused && !audio.ended);
        const wasEnded = waActive ? waEnded : audio.ended;
        const resumeTime = waActive
          ? getWebAudioCurrentTime()
          : (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);

        currentTranspose = 0;
        resetWebAudioState();

        if (currentUrl) {
          if (audio.src !== currentUrl) {
            audio.src = currentUrl;
          }
          await waitForAudioMetadata();
          if (myOp !== opSeq) {
            sendResponse({ ok: true, transpose: currentTranspose });
            return;
          }
          const nativeDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
          audio.currentTime = Math.max(0, Math.min(nativeDur, resumeTime));
          audio.volume = currentVolume;
          audio.muted = currentMuted;
          applyPitchSettings();

          if (wasPlaying && !wasEnded) {
            try {
              await audio.play();
              if (myOp !== opSeq) {
                sendResponse({ ok: true, transpose: currentTranspose });
                return;
              }
              applyPitchSettings();
            } catch (err) {
              emitState(true);
              sendResponse({ ok: false, error: err?.message || 'Resume playback failed', transpose: currentTranspose });
              return;
            }
          } else {
            audio.pause();
          }
        }

        emitState(true);
        sendResponse({ ok: true, transpose: currentTranspose });
        return;
      }

      if (!currentUrl) {
        currentTranspose = targetTranspose;
        emitState(true);
        sendResponse({ ok: true, transpose: currentTranspose });
        return;
      }

      try {
        const buffer = await getTransposedBuffer(currentUrl, targetTranspose);
        if (myOp !== opSeq) {
          sendResponse({ ok: true, transpose: currentTranspose });
          return;
        }

        // Capture live playback state right at handoff for seamless transition
        const wasPlaying = waActive ? waPlaying : (!audio.paused && !audio.ended);
        const wasEnded = waActive ? waEnded : audio.ended;
        const liveTime = waActive
          ? getWebAudioCurrentTime()
          : (Number.isFinite(audio.currentTime) ? audio.currentTime : 0);

        currentTranspose = targetTranspose;
        waActive = true;
        if (!audio.paused) {
          audio.pause();
        }
        stopWebAudioSource();
        waBuffer = buffer;

        const dur = Number.isFinite(buffer.duration) ? buffer.duration : 30;
        const clampedTime = Math.max(0, Math.min(dur, liveTime));
        waOffset = clampedTime;
        waEnded = wasEnded || (dur > 0 && clampedTime >= dur - 0.01);

        if (wasPlaying && !waEnded) {
          await startWebAudioFrom(buffer, clampedTime, myOp);
        } else {
          waPlaying = false;
        }

        if (myOp !== opSeq) {
          sendResponse({ ok: true, transpose: currentTranspose });
          return;
        }

        emitState(true);
        sendResponse({ ok: true, transpose: currentTranspose });
      } catch (err) {
        if (myOp === opSeq) {
          currentTranspose = prevTranspose;
          emitState(true);
        }
        sendResponse({
          ok: false,
          error: err?.message || '转调处理失败',
          transpose: currentTranspose
        });
      }
    })();
    return true;
  }

  if (type === 'SKIP') {
    const deltaSec = Number(payload?.deltaSec);
    if (waActive) {
      if (Number.isFinite(deltaSec)) {
        const dur = getWebAudioDuration();
        const baseTime = getWebAudioCurrentTime();
        const targetTime = Math.max(0, Math.min(dur, baseTime + deltaSec));
        waOffset = targetTime;
        waEnded = dur > 0 && targetTime >= dur - 0.01;
        if (waPlaying && waBuffer) {
          if (waEnded) {
            waPlaying = false;
            stopWebAudioSource();
            emitState(true);
            sendResponse({ ok: true });
            return false;
          }
          const myOp = ++opSeq;
          startWebAudioFrom(waBuffer, targetTime, myOp)
            .then(() => {
              emitState(true);
              sendResponse({ ok: true });
            })
            .catch((err) => {
              sendResponse({ ok: false, error: err?.message || 'Skip failed' });
            });
          return true;
        }
        emitState(true);
      }
      sendResponse({ ok: true });
      return false;
    }

    if (Number.isFinite(deltaSec)) {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
      const baseTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      audio.currentTime = Math.max(0, Math.min(duration, baseTime + deltaSec));
      emitState(true);
    }
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'GET_STATE') {
    sendResponse({
      ok: true,
      state: getPlaybackState(),
      autoMix: getAutoMixState()
    });
    return false;
  }

  if (type === 'AUTOMIX_START') {
    const {
      queue,
      startIndex = 0,
      startNearEnd = false,
      crossfadeSec,
      bassSwap,
      autoBpmMatch,
      volume
    } = payload || {};

    const validQueue = Array.isArray(queue) ? queue.filter((q) => q && q.previewUrl) : [];
    if (validQueue.length === 0) {
      sendResponse({ ok: false, error: 'No playable tracks in queue' });
      return false;
    }

    // Stop single-track playback cleanly
    opSeq += 1;
    currentTranspose = 0;
    resetWebAudioState();
    if (!audio.paused) audio.pause();
    currentTrackId = null;
    currentUrl = '';
    emitState(true);

    if (typeof volume === 'number' && Number.isFinite(volume)) {
      currentVolume = Math.max(0, Math.min(1, volume));
      currentMuted = currentVolume === 0;
      audio.volume = currentVolume;
      audio.muted = currentMuted;
      applyWebAudioGain();
    }

    autoMix.queue = validQueue;
    if (crossfadeSec !== undefined) autoMix.crossfadeSec = clampCrossfadeSec(crossfadeSec);
    if (typeof bassSwap === 'boolean') autoMix.bassSwap = bassSwap;
    if (typeof autoBpmMatch === 'boolean') autoMix.autoBpmMatch = autoBpmMatch;

    startAutoMixAt(startIndex, 0, Boolean(startNearEnd))
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Auto-Mix failed' }));
    return true;
  }

  if (type === 'AUTOMIX_PAUSE_TOGGLE') {
    if (!autoMix.active) {
      sendResponse({ ok: true });
      return false;
    }
    if (!autoMix.paused) {
      // Pause: remember clean offset (if mid-crossfade, resume cleanly on incoming Deck B)
      const resumeIdx = autoMix.phase === 'crossfading' && autoMix.deckB ? autoMix.deckB.index : autoMix.index;
      const resumePos = autoMix.phase === 'crossfading' && autoMix.deckB
        ? getDeckPositionSec(autoMix.deckB)
        : getDeckPositionSec(autoMix.deckA);
      autoMix.seq += 1;
      stopAutoMixTimer();
      disposeAutoMixDeck(autoMix.deckA);
      disposeAutoMixDeck(autoMix.deckB);
      autoMix.deckA = null;
      autoMix.deckB = null;
      autoMix.index = resumeIdx;
      autoMix.pausedOffsetSec = resumePos;
      autoMix.paused = true;
      autoMix.phase = 'playing';
      autoMix.mixStartCtxTime = 0;
      autoMix.mixDurationSec = 0;
      emitAutoMixState(true);
      sendResponse({ ok: true });
      return false;
    }

    startAutoMixAt(autoMix.index, autoMix.pausedOffsetSec, false)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Resume failed' }));
    return true;
  }

  if (type === 'AUTOMIX_MIX_NOW') {
    if (!autoMix.active || autoMix.index + 1 >= autoMix.queue.length) {
      sendResponse({ ok: true });
      return false;
    }
    if (autoMix.phase === 'crossfading') {
      sendResponse({ ok: true });
      return false;
    }
    if (autoMix.paused || !autoMix.deckA) {
      startAutoMixAt(autoMix.index, 0, true)
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: err?.message || 'Mix now failed' }));
      return true;
    }
    const posA = getDeckPositionSec(autoMix.deckA);
    const leadIn = Math.max(0, autoMix.deckA.duration - autoMix.crossfadeSec - 2.5);
    if (posA < leadIn - 0.6) {
      startAutoMixAt(autoMix.index, leadIn, false)
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ ok: false, error: err?.message || 'Mix now failed' }));
      return true;
    }
    startAutoMixCrossfade(autoMix.seq)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Crossfade failed' }));
    return true;
  }

  if (type === 'AUTOMIX_NEXT') {
    if (!autoMix.active) {
      sendResponse({ ok: true });
      return false;
    }
    const nextIdx = Math.min(autoMix.queue.length - 1, autoMix.index + 1);
    startAutoMixAt(nextIdx, 0, false)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Next failed' }));
    return true;
  }

  if (type === 'AUTOMIX_PREV') {
    if (!autoMix.active) {
      sendResponse({ ok: true });
      return false;
    }
    const prevIdx = Math.max(0, autoMix.index - 1);
    startAutoMixAt(prevIdx, 0, false)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Prev failed' }));
    return true;
  }

  if (type === 'AUTOMIX_SET_OPTIONS') {
    if (payload?.crossfadeSec !== undefined) autoMix.crossfadeSec = clampCrossfadeSec(payload.crossfadeSec);
    if (typeof payload?.bassSwap === 'boolean') autoMix.bassSwap = payload.bassSwap;
    if (typeof payload?.autoBpmMatch === 'boolean') autoMix.autoBpmMatch = payload.autoBpmMatch;
    emitAutoMixState(true);
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'AUTOMIX_STOP') {
    stopAutoMix(true);
    sendResponse({ ok: true });
    return false;
  }

  if (type === 'ANALYZE_URL') {
    const { url, meta } = payload || {};
    if (!url || !window.QmpAudioAnalyzer) {
      sendResponse({ ok: false, error: 'Missing url or analyzer' });
      return false;
    }
    window.QmpAudioAnalyzer.analyzeAudioUrl(url, meta || {})
      .then((analysis) => sendResponse({ ok: true, analysis }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Analysis failed' }));
    return true;
  }

  if (type === 'STOP') {
    if (autoMix.active) stopAutoMix(true);
    opSeq += 1;
    currentTranspose = 0;
    resetWebAudioState();
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    currentTrackId = null;
    currentUrl = '';
    emitState(true);
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
