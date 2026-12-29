// Core Audio Pitch-Shifting DSP Engine (WSOLA Time-Stretch + Cubic Resampling) & WAV Encoder
// Compatible with both browser (window) and Node.js (globalThis).
(function (global) {
  const MIN_SEMITONES = -12;
  const MAX_SEMITONES = 12;

  function clamp(val, min, max) {
    if (val < min) return min;
    if (val > max) return max;
    return val;
  }

  function clampSemitones(semitones) {
    const n = Number(semitones);
    if (!Number.isFinite(n)) return 0;
    return clamp(n, MIN_SEMITONES, MAX_SEMITONES);
  }

  // Soft peak limiter: transparent within [-0.95, 0.95], smooth tanh knee into [-1, 1]
  function softLimitSample(x) {
    if (!Number.isFinite(x)) return 0;
    if (x > 0.95) {
      const limited = 0.95 + 0.05 * Math.tanh((x - 0.95) / 0.05);
      return limited > 1 ? 1 : limited;
    }
    if (x < -0.95) {
      const limited = -(0.95 + 0.05 * Math.tanh((-x - 0.95) / 0.05));
      return limited < -1 ? -1 : limited;
    }
    return x;
  }

  function applySoftLimiter(samples) {
    for (let i = 0; i < samples.length; i++) {
      samples[i] = softLimitSample(samples[i]);
    }
    return samples;
  }

  // Build periodic Hann window of even length `winLen` so 50%-overlap COLA sums identically to 1.0
  function buildHannWindow(winLen) {
    const win = new Float32Array(winLen);
    const scale = (2 * Math.PI) / winLen;
    for (let i = 0; i < winLen; i++) {
      win[i] = 0.5 * (1 - Math.cos(scale * i));
    }
    return win;
  }

  // Compute normalized cross-correlation between input[refStart..] and input[candStart..] over `len` samples
  function computeNCC(input, refStart, candStart, len, stride) {
    let dot = 0;
    let eRef = 0;
    let eCand = 0;
    for (let i = 0; i < len; i += stride) {
      const a = input[refStart + i];
      const b = input[candStart + i];
      dot += a * b;
      eRef += a * a;
      eCand += b * b;
    }
    const denom = Math.sqrt(eRef * eCand);
    if (denom < 1e-9) return -2;
    return dot / denom;
  }

  // Compute WSOLA frame source start positions on a mono reference signal.
  // Sharing these positions across stereo channels guarantees locked stereo imaging and 2x speed.
  function computeWsolaPlan(refInput, stretchFactor, sampleRate) {
    const inLen = refInput.length;
    const targetLen = Math.max(1, Math.round(inLen * stretchFactor));

    // Frame ~40ms (even), synthesis hop = winLen / 2 (~20ms), search window ~12ms
    let winLen = Math.round(sampleRate * 0.04);
    if (winLen % 2 !== 0) winLen += 1;
    winLen = Math.max(32, Math.min(winLen, Math.max(32, (inLen >> 1) * 2)));
    if (winLen % 2 !== 0) winLen -= 1;
    const hopSynth = Math.max(16, winLen >> 1);
    const searchRadius = Math.max(8, Math.min(Math.round(sampleRate * 0.012), Math.floor(inLen * 0.25)));

    // Extra padding so downstream cubic resampling never hits trailing silence
    const paddedLen = targetLen + 4;
    const numFrames = Math.max(1, Math.ceil(Math.max(0, paddedLen - hopSynth) / hopSynth) + 1);
    const frameStarts = new Int32Array(numFrames);

    // Coarse-to-fine decimation factor scaled to sampleRate (~4 at 44.1 kHz)
    const coarseStep = Math.max(1, Math.min(4, Math.round(sampleRate / 11025)));
    const fineStride = coarseStep >= 4 ? 2 : 1;
    const maxValidStart = Math.max(0, inLen - winLen);

    frameStarts[0] = 0;

    for (let k = 1; k < numFrames; k++) {
      const outPos = k * hopSynth;
      const nominalIn = clamp(Math.round(outPos / stretchFactor), 0, maxValidStart);
      const naturalPos = frameStarts[k - 1] + hopSynth;

      // If natural continuation or search segment doesn't fit cleanly, fall back to nominal
      if (naturalPos < 0 || naturalPos + hopSynth > inLen || maxValidStart === 0) {
        frameStarts[k] = nominalIn;
        continue;
      }

      // Check template energy first; skip search in silence
      let refEnergy = 0;
      for (let i = 0; i < hopSynth; i += coarseStep) {
        const v = refInput[naturalPos + i];
        refEnergy += v * v;
      }
      if (refEnergy < 1e-10) {
        frameStarts[k] = nominalIn;
        continue;
      }

      const minCand = Math.max(0, nominalIn - searchRadius);
      const maxCand = Math.min(maxValidStart, nominalIn + searchRadius);

      let bestPos = nominalIn;
      let bestScore = -2;

      // Stage 1: Coarse search
      for (let cand = minCand; cand <= maxCand; cand += coarseStep) {
        const score = computeNCC(refInput, naturalPos, cand, hopSynth, coarseStep);
        if (score > bestScore) {
          bestScore = score;
          bestPos = cand;
        }
      }

      // Stage 2: Fine refinement around best coarse match
      if (coarseStep > 1) {
        const fineMin = Math.max(minCand, bestPos - coarseStep);
        const fineMax = Math.min(maxCand, bestPos + coarseStep);
        let fineBestPos = bestPos;
        let fineBestScore = -2;
        for (let cand = fineMin; cand <= fineMax; cand++) {
          const score = computeNCC(refInput, naturalPos, cand, hopSynth, fineStride);
          if (score > fineBestScore) {
            fineBestScore = score;
            fineBestPos = cand;
          }
        }
        bestPos = fineBestPos;
      }

      frameStarts[k] = bestPos;
    }

    return {
      winLen,
      hopSynth,
      paddedLen,
      targetLen,
      frameStarts,
      hann: buildHannWindow(winLen)
    };
  }

  // Synthesize a single channel using a precomputed WSOLA plan
  function synthesizeWsolaChannel(input, plan) {
    const inLen = input.length;
    const { winLen, hopSynth, paddedLen, frameStarts, hann } = plan;
    const out = new Float32Array(paddedLen);
    const norm = new Float32Array(paddedLen);

    for (let k = 0; k < frameStarts.length; k++) {
      const inStart = frameStarts[k];
      const outStart = k * hopSynth;
      if (outStart >= paddedLen) break;

      const limit = Math.min(winLen, paddedLen - outStart);
      for (let j = 0; j < limit; j++) {
        const srcIdx = inStart + j;
        if (srcIdx >= inLen) break;
        // Flat start on the first half of frame 0 so sample 0 does not fade in from zero
        const w = (k === 0 && j < hopSynth) ? 1.0 : hann[j];
        out[outStart + j] += input[srcIdx] * w;
        norm[outStart + j] += w;
      }
    }

    for (let i = 0; i < paddedLen; i++) {
      if (norm[i] > 1e-3) {
        out[i] /= norm[i];
      }
    }

    return out;
  }

  // 4-point Catmull-Rom cubic Hermite resampling
  function resampleCubic(input, outLen, rate) {
    const inLen = input.length;
    const out = new Float32Array(outLen);
    if (inLen === 0 || outLen === 0) return out;
    if (inLen === 1) {
      out.fill(input[0]);
      return out;
    }

    const lastIdx = inLen - 1;
    for (let i = 0; i < outLen; i++) {
      const pos = i * rate;
      const idx = Math.floor(pos);
      const frac = pos - idx;

      const i0 = idx - 1 < 0 ? 0 : (idx - 1 > lastIdx ? lastIdx : idx - 1);
      const i1 = idx < 0 ? 0 : (idx > lastIdx ? lastIdx : idx);
      const i2 = idx + 1 > lastIdx ? lastIdx : idx + 1;
      const i3 = idx + 2 > lastIdx ? lastIdx : idx + 2;

      const y0 = input[i0];
      const y1 = input[i1];
      const y2 = input[i2];
      const y3 = input[i3];

      const c0 = y1;
      const c1 = 0.5 * (y2 - y0);
      const c2 = y0 - 2.5 * y1 + 2.0 * y2 - 0.5 * y3;
      const c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2);

      out[i] = ((c3 * frac + c2) * frac + c1) * frac + c0;
    }
    return out;
  }

  /**
   * Shift pitch of a single Float32Array channel by `semitones` (-12..+12).
   * - preserveTempo = true (default): WSOLA time-stretch + cubic resampling back to exact input length.
   * - preserveTempo = false (Varispeed): direct cubic resampling at pitchFactor (duration changes).
   */
  function pitchShiftChannel(inputFloat32, semitones, sampleRate = 44100, options = {}) {
    if (!inputFloat32 || inputFloat32.length === 0) {
      return new Float32Array(0);
    }

    const input = inputFloat32 instanceof Float32Array
      ? inputFloat32
      : Float32Array.from(inputFloat32);
    const inLen = input.length;
    const clampedSemi = clampSemitones(semitones);
    const preserveTempo = options?.preserveTempo !== false;
    const sr = Number.isFinite(Number(sampleRate)) && Number(sampleRate) > 0
      ? Number(sampleRate)
      : 44100;

    // Fast-path copy when shift is effectively 0
    if (Math.abs(clampedSemi) < 1e-4) {
      const copy = new Float32Array(inLen);
      copy.set(input);
      return applySoftLimiter(copy);
    }

    const pitchFactor = Math.pow(2, clampedSemi / 12);

    // Varispeed vinyl mode: direct resampling without time-stretch
    if (!preserveTempo) {
      const outLen = Math.max(1, Math.round(inLen / pitchFactor));
      const resampled = resampleCubic(input, outLen, pitchFactor);
      return applySoftLimiter(resampled);
    }

    // Very short buffer safeguard (< 64 samples): direct resample to same length
    if (inLen < 64) {
      const resampled = resampleCubic(input, inLen, pitchFactor);
      return applySoftLimiter(resampled);
    }

    // Tempo-preserving WSOLA time-stretch by pitchFactor, then resample at pitchFactor back to inLen
    const plan = computeWsolaPlan(input, pitchFactor, sr);
    const stretched = synthesizeWsolaChannel(input, plan);
    const shifted = resampleCubic(stretched, inLen, pitchFactor);
    return applySoftLimiter(shifted);
  }

  function createAudioBuffer(numChannels, length, sampleRate, channelArrays) {
    // 1. Standard Web Audio API AudioBuffer constructor (Chrome / modern browsers)
    if (typeof global.AudioBuffer === 'function') {
      try {
        const buf = new global.AudioBuffer({
          numberOfChannels: numChannels,
          length,
          sampleRate
        });
        for (let ch = 0; ch < numChannels; ch++) {
          buf.getChannelData(ch).set(channelArrays[ch]);
        }
        return buf;
      } catch (_) {
        // Fall through to OfflineAudioContext or mock buffer
      }
    }

    // 2. OfflineAudioContext fallback (older browsers)
    const OfflineCtx = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    if (typeof OfflineCtx === 'function') {
      try {
        const ctx = new OfflineCtx(numChannels, Math.max(1, length), sampleRate);
        const buf = ctx.createBuffer(numChannels, Math.max(1, length), sampleRate);
        for (let ch = 0; ch < numChannels; ch++) {
          buf.getChannelData(ch).set(channelArrays[ch]);
        }
        return buf;
      } catch (_) {
        // Fall through to Node-compatible buffer object
      }
    }

    // 3. Node.js / headless AudioBuffer-compatible object
    const channels = channelArrays.map((arr) => (
      arr instanceof Float32Array ? arr : Float32Array.from(arr)
    ));
    return {
      numberOfChannels: numChannels,
      sampleRate,
      length,
      duration: length / sampleRate,
      getChannelData(ch) {
        if (ch < 0 || ch >= channels.length) {
          throw new RangeError(`Channel index ${ch} out of range`);
        }
        return channels[ch];
      },
      copyFromChannel(destination, channelNumber, startInChannel = 0) {
        const src = channels[channelNumber];
        destination.set(src.subarray(startInChannel, startInChannel + destination.length));
      },
      copyToChannel(source, channelNumber, startInChannel = 0) {
        channels[channelNumber].set(source, startInChannel);
      }
    };
  }

  /**
   * Transpose all channels of an AudioBuffer by `semitones` (-12..+12).
   * Stereo/multi-channel tempo-preserving mode locks WSOLA frame alignment to the mono sum
   * to avoid stereo phase drift and double processing speed.
   */
  function transposeAudioBuffer(audioBuffer, semitones, options = {}) {
    if (!audioBuffer || typeof audioBuffer.getChannelData !== 'function') {
      throw new TypeError('transposeAudioBuffer expects a valid AudioBuffer');
    }

    const numChannels = Math.max(1, audioBuffer.numberOfChannels || 1);
    const sampleRate = Number(audioBuffer.sampleRate) > 0 ? Number(audioBuffer.sampleRate) : 44100;
    const inLen = audioBuffer.length || 0;
    const clampedSemi = clampSemitones(semitones);
    const preserveTempo = options?.preserveTempo !== false;

    if (inLen === 0) {
      const empty = Array.from({ length: numChannels }, () => new Float32Array(0));
      return createAudioBuffer(numChannels, 0, sampleRate, empty);
    }

    // Fast path: 0 semitones -> clean copy
    if (Math.abs(clampedSemi) < 1e-4) {
      const copies = [];
      for (let ch = 0; ch < numChannels; ch++) {
        const src = audioBuffer.getChannelData(ch);
        const dst = new Float32Array(inLen);
        dst.set(src);
        copies.push(applySoftLimiter(dst));
      }
      return createAudioBuffer(numChannels, inLen, sampleRate, copies);
    }

    // Mono or Varispeed: process channel-by-channel directly
    if (numChannels === 1 || !preserveTempo || inLen < 64) {
      const outChannels = [];
      for (let ch = 0; ch < numChannels; ch++) {
        outChannels.push(
          pitchShiftChannel(audioBuffer.getChannelData(ch), clampedSemi, sampleRate, { preserveTempo })
        );
      }
      return createAudioBuffer(numChannels, outChannels[0].length, sampleRate, outChannels);
    }

    // Multi-channel WSOLA with shared mono phase-alignment plan (phase-coherent stereo)
    const pitchFactor = Math.pow(2, clampedSemi / 12);
    const mono = new Float32Array(inLen);
    const invCh = 1 / numChannels;
    for (let ch = 0; ch < numChannels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < inLen; i++) {
        mono[i] += data[i] * invCh;
      }
    }

    const plan = computeWsolaPlan(mono, pitchFactor, sampleRate);
    const outChannels = [];
    for (let ch = 0; ch < numChannels; ch++) {
      const stretched = synthesizeWsolaChannel(audioBuffer.getChannelData(ch), plan);
      const shifted = resampleCubic(stretched, inLen, pitchFactor);
      outChannels.push(applySoftLimiter(shifted));
    }

    return createAudioBuffer(numChannels, inLen, sampleRate, outChannels);
  }

  function writeAscii(view, offset, str) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  /**
   * Encode an AudioBuffer (or compatible mock) into a standard 16-bit PCM RIFF/WAVE ArrayBuffer.
   */
  function encodeWavArrayBuffer(audioBuffer) {
    if (!audioBuffer || typeof audioBuffer.getChannelData !== 'function') {
      throw new TypeError('encodeWavArrayBuffer expects a valid AudioBuffer');
    }

    const numChannels = Math.max(1, Math.round(audioBuffer.numberOfChannels || 1));
    const sampleRate = Math.max(1, Math.round(audioBuffer.sampleRate || 44100));
    const length = Math.max(0, Math.round(audioBuffer.length || 0));

    const bitsPerSample = 16;
    const bytesPerSample = bitsPerSample / 8;
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = length * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // RIFF header
    writeAscii(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeAscii(view, 8, 'WAVE');

    // fmt subchunk (PCM)
    writeAscii(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);

    // data subchunk
    writeAscii(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    const channels = [];
    for (let ch = 0; ch < numChannels; ch++) {
      channels.push(audioBuffer.getChannelData(ch));
    }

    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        let s = channels[ch][i];
        if (!Number.isFinite(s)) s = 0;
        else if (s > 1) s = 1;
        else if (s < -1) s = -1;
        const pcm = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
        view.setInt16(offset, clamp(pcm, -32768, 32767), true);
        offset += 2;
      }
    }

    return buffer;
  }

  /**
   * Encode an AudioBuffer into a standard audio/wav Blob.
   */
  function encodeWavBlob(audioBuffer) {
    const arrayBuffer = encodeWavArrayBuffer(audioBuffer);
    if (typeof Blob === 'undefined') {
      throw new Error('Blob is not available in this environment');
    }
    return new Blob([arrayBuffer], { type: 'audio/wav' });
  }

  global.QmpPitchShifter = {
    pitchShiftChannel,
    transposeAudioBuffer,
    encodeWavArrayBuffer,
    encodeWavBlob
  };
})(typeof window !== 'undefined' ? window : globalThis);
