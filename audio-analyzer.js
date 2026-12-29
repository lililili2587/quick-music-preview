// Local Web Audio DSP Analyzer for DJs: BPM + Musical Key + Camelot Wheel
// Zero external API keys required; runs directly on decoded AudioBuffer.
(function (global) {
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // Camelot Wheel mapping indexed by pitch class (0=C .. 11=B)
  const CAMELOT_MAJOR = ['8B', '3B', '10B', '5B', '12B', '7B', '2B', '9B', '4B', '11B', '6B', '1B'];
  const CAMELOT_MINOR = ['5A', '12A', '7A', '2A', '9A', '4A', '11A', '6A', '1A', '8A', '3A', '10A'];

  // Temperley / Krumhansl key profiles (strong for pop, house, techno, electronic)
  const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  function toMono(audioBuffer) {
    const numChannels = audioBuffer.numberOfChannels;
    const len = audioBuffer.length;
    if (numChannels === 1) {
      return audioBuffer.getChannelData(0);
    }
    const mono = new Float32Array(len);
    for (let ch = 0; ch < numChannels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        mono[i] += data[i];
      }
    }
    const inv = 1 / numChannels;
    for (let i = 0; i < len; i++) mono[i] *= inv;
    return mono;
  }

  // Downsample mono Float32Array to ~22050 Hz for fast, clean DSP
  function downsample(samples, srcRate, targetRate = 22050) {
    if (srcRate <= targetRate) {
      return { data: samples, sampleRate: srcRate };
    }
    const ratio = Math.round(srcRate / targetRate);
    const outLen = Math.floor(samples.length / ratio);
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      let sum = 0;
      const base = i * ratio;
      for (let j = 0; j < ratio; j++) sum += samples[base + j];
      out[i] = sum / ratio;
    }
    return { data: out, sampleRate: srcRate / ratio };
  }

  // Detect BPM using kick/low-mid onset envelope + autocorrelation comb filter
  function detectBpm(samples, sampleRate) {
    // 1-pole lowpass (~220 Hz) to emphasize kick/bass pulse, plus fullband transient blend
    const rc = 1 / (2 * Math.PI * 220);
    const dt = 1 / sampleRate;
    const alpha = dt / (rc + dt);

    const hop = Math.max(1, Math.round(sampleRate / 100)); // ~100 frames/sec (10ms hop)
    const numFrames = Math.floor(samples.length / hop);
    if (numFrames < 150) return null;

    const frameRate = sampleRate / hop;
    const energy = new Float32Array(numFrames);

    let lp = 0;
    for (let f = 0; f < numFrames; f++) {
      const start = f * hop;
      let sumLow = 0;
      let sumFull = 0;
      for (let i = 0; i < hop; i++) {
        const s = samples[start + i];
        lp += alpha * (s - lp);
        sumLow += lp * lp;
        sumFull += s * s;
      }
      // Weight low-end punch 70% + fullband transient 30%
      energy[f] = Math.sqrt(sumLow / hop) * 0.7 + Math.sqrt(sumFull / hop) * 0.3;
    }

    // Positive onset strength (half-wave rectified derivative)
    const onset = new Float32Array(numFrames);
    for (let i = 1; i < numFrames; i++) {
      const diff = energy[i] - energy[i - 1];
      onset[i] = diff > 0 ? diff : 0;
    }

    // Adaptive local mean subtraction to sharpen beats
    const win = 15;
    const cleanOnset = new Float32Array(numFrames);
    for (let i = 0; i < numFrames; i++) {
      let sum = 0;
      let cnt = 0;
      const a = Math.max(0, i - win);
      const b = Math.min(numFrames - 1, i + win);
      for (let j = a; j <= b; j++) {
        sum += onset[j];
        cnt++;
      }
      const v = onset[i] - (sum / cnt) * 0.85;
      cleanOnset[i] = v > 0 ? v : 0;
    }

    // Autocorrelation over BPM range 60..200
    const minBpm = 60;
    const maxBpm = 200;
    const minLag = Math.max(1, Math.floor((frameRate * 60) / maxBpm));
    const maxLag = Math.min(numFrames - 1, Math.ceil((frameRate * 60) / minBpm));
    const acf = new Float32Array(maxLag + 1);

    for (let lag = minLag; lag <= maxLag; lag++) {
      let sum = 0;
      const limit = numFrames - lag;
      for (let i = 0; i < limit; i++) {
        sum += cleanOnset[i] * cleanOnset[i + lag];
      }
      acf[lag] = sum / limit;
    }

    const acfAt = (lagFloat) => {
      const lo = Math.floor(lagFloat);
      const hi = Math.ceil(lagFloat);
      if (lo < minLag || hi > maxLag) return 0;
      if (lo === hi) return acf[lo];
      const frac = lagFloat - lo;
      return acf[lo] * (1 - frac) + acf[hi] * frac;
    };

    // Score each candidate BPM with harmonic comb (lag + 2*lag + 0.5*lag) + DJ tempo prior
    let bestBpm = null;
    let bestScore = -1;

    for (let bpm = 72; bpm <= 176; bpm += 0.5) {
      const lag = (frameRate * 60) / bpm;
      if (lag < minLag || lag > maxLag) continue;

      let score = acfAt(lag);
      // Add 2x beat period (half-time bar reinforcement)
      if (lag * 2 <= maxLag) score += acfAt(lag * 2) * 0.55;
      // Add 0.5x beat period (eighth-note subdivision)
      if (lag * 0.5 >= minLag) score += acfAt(lag * 0.5) * 0.35;

      // Gentle Gaussian prior centered around 124 BPM (covers 90..155 naturally, avoids octave errors)
      const z = (bpm - 124) / 36;
      const prior = 0.85 + 0.25 * Math.exp(-0.5 * z * z);
      score *= prior;

      if (score > bestScore) {
        bestScore = score;
        bestBpm = bpm;
      }
    }

    if (!bestBpm || bestScore <= 0) return null;
    return Math.round(bestBpm);
  }

  // Goertzel magnitude squared at a specific frequency over a slice of samples
  function goertzelEnergy(samples, start, len, freq, sampleRate) {
    const omega = (2 * Math.PI * freq) / sampleRate;
    const coeff = 2 * Math.cos(omega);
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    const end = start + len;
    for (let i = start; i < end; i++) {
      s0 = samples[i] + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    return s1 * s1 + s2 * s2 - coeff * s1 * s2;
  }

  function pearsonCorrelation(a, b) {
    let meanA = 0;
    let meanB = 0;
    for (let i = 0; i < 12; i++) {
      meanA += a[i];
      meanB += b[i];
    }
    meanA /= 12;
    meanB /= 12;
    let num = 0;
    let denA = 0;
    let denB = 0;
    for (let i = 0; i < 12; i++) {
      const da = a[i] - meanA;
      const db = b[i] - meanB;
      num += da * db;
      denA += da * da;
      denB += db * db;
    }
    const den = Math.sqrt(denA * denB);
    return den > 0 ? num / den : -1;
  }

  // Detect Musical Key + Camelot Wheel code via multi-window Goertzel Chromagram
  function detectKey(samples, sampleRate) {
    const totalSamples = samples.length;
    const frameSize = Math.min(4096, totalSamples);
    if (frameSize < 1024) return null;

    // Sample up to 28 evenly spaced analysis windows from the middle 80% of the clip
    const startOffset = Math.floor(totalSamples * 0.1);
    const usableLen = Math.max(frameSize, Math.floor(totalSamples * 0.8));
    const numWindows = Math.min(28, Math.max(4, Math.floor(usableLen / frameSize)));
    const step = numWindows > 1 ? Math.floor((usableLen - frameSize) / (numWindows - 1)) : 0;

    // Precompute Hann window
    const hann = new Float32Array(frameSize);
    for (let i = 0; i < frameSize; i++) {
      hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (frameSize - 1)));
    }
    const windowed = new Float32Array(frameSize);

    // Precompute MIDI note frequencies from C2 (36) to B5 (83) — 4 octaves covering bass + harmony
    const noteFreqs = [];
    for (let midi = 36; midi <= 83; midi++) {
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      if (freq < sampleRate * 0.45) {
        noteFreqs.push({ pc: midi % 12, freq });
      }
    }

    const chroma = new Float64Array(12);
    for (let w = 0; w < numWindows; w++) {
      const offset = startOffset + w * step;
      if (offset + frameSize > totalSamples) break;

      let rms = 0;
      for (let i = 0; i < frameSize; i++) {
        const v = samples[offset + i] * hann[i];
        windowed[i] = v;
        rms += v * v;
      }
      if (rms < 1e-6) continue; // Skip silent windows

      for (let n = 0; n < noteFreqs.length; n++) {
        const { pc, freq } = noteFreqs[n];
        const e = goertzelEnergy(windowed, 0, frameSize, freq, sampleRate);
        chroma[pc] += Math.sqrt(Math.max(0, e));
      }
    }

    let chromaSum = 0;
    for (let i = 0; i < 12; i++) chromaSum += chroma[i];
    if (chromaSum <= 0) return null;
    for (let i = 0; i < 12; i++) chroma[i] /= chromaSum;

    let bestScore = -2;
    let bestKey = null;

    for (let root = 0; root < 12; root++) {
      const rotated = new Float64Array(12);
      for (let i = 0; i < 12; i++) {
        rotated[i] = chroma[(root + i) % 12];
      }

      const majScore = pearsonCorrelation(rotated, MAJOR_PROFILE);
      if (majScore > bestScore) {
        bestScore = majScore;
        bestKey = {
          root: NOTE_NAMES[root],
          mode: 'maj',
          key: `${NOTE_NAMES[root]} maj`,
          camelot: CAMELOT_MAJOR[root],
          confidence: Number(majScore.toFixed(2))
        };
      }

      const minScore = pearsonCorrelation(rotated, MINOR_PROFILE);
      if (minScore > bestScore) {
        bestScore = minScore;
        bestKey = {
          root: NOTE_NAMES[root],
          mode: 'min',
          key: `${NOTE_NAMES[root]} min`,
          camelot: CAMELOT_MINOR[root],
          confidence: Number(minScore.toFixed(2))
        };
      }
    }

    return bestKey;
  }

  // Compute acoustic DJ Energy (1..5) and spectral/timbre cues directly from decoded audio
  function detectEnergyAndTimbre(samples, sampleRate, bpm) {
    const len = samples.length;
    if (len < 1024) {
      return { energy: 3, energyScore: 0.5, rmsDb: -16, lowRatio: 0.4, highRatio: 0.2, onsetDensity: 0.3 };
    }

    // Analyze middle 80% of clip to skip intro/outro fade-ins
    const start = Math.floor(len * 0.1);
    const end = Math.floor(len * 0.9);
    const span = Math.max(1, end - start);

    const dt = 1 / sampleRate;
    const lpAlpha = dt / (1 / (2 * Math.PI * 220) + dt);    // Low-end < 220 Hz
    const hpRc = 1 / (2 * Math.PI * 2400);                  // Brightness > 2.4 kHz
    const hpAlpha = hpRc / (hpRc + dt);

    let sumSq = 0;
    let sumLowSq = 0;
    let sumHighSq = 0;
    let lp = 0;
    let hp = 0;
    let prevSample = samples[start] || 0;

    // Frame-level onset energy for percussive drive
    const hop = Math.max(1, Math.round(sampleRate / 50)); // 20ms frames
    let prevFrameRms = 0;
    let onsetSum = 0;
    let activeFrames = 0;
    let frameSq = 0;
    let frameCount = 0;

    for (let i = start; i < end; i++) {
      const s = samples[i];
      sumSq += s * s;

      lp += lpAlpha * (s - lp);
      sumLowSq += lp * lp;

      hp = hpAlpha * (hp + s - prevSample);
      prevSample = s;
      sumHighSq += hp * hp;

      frameSq += s * s;
      frameCount++;
      if (frameCount >= hop) {
        const frameRms = Math.sqrt(frameSq / frameCount);
        const diff = frameRms - prevFrameRms;
        if (diff > 0) onsetSum += diff;
        if (frameRms > 0.02) activeFrames++;
        prevFrameRms = frameRms;
        frameSq = 0;
        frameCount = 0;
      }
    }

    const rms = Math.sqrt(sumSq / span);
    const rmsDb = 20 * Math.log10(Math.max(rms, 1e-6));
    const lowRatio = Math.sqrt(sumLowSq / (sumSq + 1e-12));
    const highRatio = Math.sqrt(sumHighSq / (sumSq + 1e-12));
    const totalFrames = Math.max(1, Math.floor(span / hop));
    const onsetDensity = onsetSum / (totalFrames * Math.max(rms, 0.03));
    const activityRatio = activeFrames / totalFrames;

    // Normalize components to [0, 1]
    const loudnessNorm = Math.max(0, Math.min(1, (rmsDb + 26) / 18));           // -26 dBFS -> 0, -8 dBFS -> 1
    const driveNorm = Math.max(0, Math.min(1, onsetDensity / 0.24));            // transient punch
    const brightNorm = Math.max(0, Math.min(1, highRatio / 0.36));              // hi-hats / synths
    const bpmNorm = bpm ? Math.max(0, Math.min(1, (bpm - 85) / 65)) : 0.45;     // 85 BPM -> 0, 150 BPM -> 1

    const energyScore = Math.max(
      0,
      Math.min(
        1,
        loudnessNorm * 0.40 +
        driveNorm * 0.25 +
        brightNorm * 0.14 +
        bpmNorm * 0.14 +
        activityRatio * 0.07
      )
    );

    let energy = 3;
    if (energyScore < 0.28) energy = 1;
    else if (energyScore < 0.46) energy = 2;
    else if (energyScore < 0.64) energy = 3;
    else if (energyScore < 0.80) energy = 4;
    else energy = 5;

    return {
      energy,
      energyScore: Number(energyScore.toFixed(2)),
      rmsDb: Number(rmsDb.toFixed(1)),
      lowRatio: Number(lowRatio.toFixed(2)),
      highRatio: Number(highRatio.toFixed(2)),
      onsetDensity: Number(onsetDensity.toFixed(3))
    };
  }

  // Infer 1..3 DJ-friendly style/genre tags from API genre + title cues + audio DSP
  function classifyStyleTags({ bpm, keyInfo, energy, timbre, meta = {} }) {
    const tags = [];
    const seen = new Set();
    const addTag = (tag) => {
      const clean = String(tag || '').trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key) && tags.length < 3) {
        seen.add(key);
        tags.push(clean);
      }
    };

    const rawGenres = [
      meta.genre || '',
      ...(Array.isArray(meta.genres) ? meta.genres : [])
    ].join(' ').toLowerCase();
    const textHaystack = `${meta.title || ''} ${meta.album || ''} ${meta.artist || ''}`.toLowerCase();

    // 1. Direct keyword hints in track/album/genre text
    const keywordRules = [
      [/\b(tech\s*house)\b/, 'Tech House'],
      [/\b(deep\s*house)\b/, 'Deep House'],
      [/\b(afro\s*house|afrobeat)\b/, 'Afro House'],
      [/\b(acid)\b/, 'Acid'],
      [/\b(minimal)\b/, 'Minimal'],
      [/\b(hard\s*techno|industrial)\b/, 'Hard Techno'],
      [/\b(techno)\b/, 'Techno'],
      [/\b(house)\b/, 'House'],
      [/\b(drum\s*(&|and|n)?\s*bass|dnb|jungle)\b/, 'DnB'],
      [/\b(uk\s*garage|ukg|2-?step|garage)\b/, 'UK Garage'],
      [/\b(breakbeat|breaks)\b/, 'Breaks'],
      [/\b(trance|psytrance)\b/, 'Trance'],
      [/\b(dubstep|dub)\b/, 'Dub'],
      [/\b(disco|nu-?disco)\b/, 'Disco'],
      [/\b(funk)\b/, 'Funk'],
      [/\b(hip[\s-]?hop|rap|trap)\b/, 'Hip-Hop'],
      [/\b(r&b|rnb|soul)\b/, 'R&B'],
      [/\b(lo[\s-]?fi)\b/, 'Lo-Fi'],
      [/\b(ambient|downtempo|chillout)\b/, 'Ambient'],
      [/\b(jazz)\b/, 'Jazz'],
      [/\b(reggae|dancehall)\b/, 'Reggae'],
      [/\b(vocal|feat\.?|ft\.?)\b/, 'Vocal'],
      [/\b(indie)\b/, 'Indie'],
      [/\b(rock|punk|metal)\b/, 'Rock'],
      [/\b(pop|mandopop|cantopop|j-?pop|k-?pop)\b/, 'Pop']
    ];

    const combinedText = `${rawGenres} ${textHaystack}`;
    for (const [regex, label] of keywordRules) {
      if (regex.test(combinedText)) {
        addTag(label);
      }
    }

    // 2. Acoustic DSP + BPM + Mode classification (especially strong for Electronic/Dance/untagged tracks)
    const isBroadOrElectronic =
      tags.length === 0 ||
      /\b(electronic|dance|club|edm)\b/.test(rawGenres) ||
      (tags.length === 1 && tags[0] === 'Vocal');

    if (isBroadOrElectronic && bpm) {
      const mode = keyInfo?.mode || '';
      const lowRatio = timbre?.lowRatio ?? 0.4;
      const highRatio = timbre?.highRatio ?? 0.2;

      if (bpm >= 158) {
        addTag('DnB');
      } else if (bpm >= 145) {
        addTag(energy >= 4 ? 'Hard Techno' : 'Techno');
      } else if (bpm >= 131) {
        if (mode === 'min' && energy >= 4) addTag('Techno');
        else if (energy <= 2) addTag('Deep');
        else if (highRatio >= 0.28) addTag('Trance');
        else addTag('Techno');
      } else if (bpm >= 118) {
        if (energy <= 2) addTag('Deep House');
        else if (energy >= 4 && lowRatio >= 0.40) addTag('Tech House');
        else if (mode === 'maj' && highRatio >= 0.25) addTag('Disco');
        else addTag('House');
      } else if (bpm >= 106) {
        addTag(energy <= 2 ? 'Deep' : 'Groovy');
      } else if (bpm >= 82) {
        if (lowRatio >= 0.44 && energy >= 3) addTag('Hip-Hop');
        else if (energy <= 2) addTag('Lo-Fi');
        else addTag('Groovy');
      } else {
        addTag('Ambient');
      }
    }

    // 3. Add one DJ set-role vibe tag based on acoustic energy
    if (tags.length < 3) {
      if (energy >= 5) addTag('Peak');
      else if (energy <= 2) addTag('Warm-up');
      else if (energy === 3 && (timbre?.lowRatio ?? 0) >= 0.35) addTag('Groovy');
      else if (energy === 4 && keyInfo?.mode === 'min') addTag('Hypnotic');
    }

    return tags;
  }

  // Extract compact DJ waveform envelope + low-end bass dominance per bar (Rekordbox-style)
  function extractWaveform(samples, sampleRate = 22050, numBars = 48) {
    const bars = Math.max(1, Math.round(Number(numBars) || 48));
    if (!samples || !samples.length) {
      return {
        waveform: new Array(bars).fill(0),
        waveformLow: new Array(bars).fill(0)
      };
    }

    const sr = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 22050;
    const len = samples.length;
    const dt = 1 / sr;
    const rc = 1 / (2 * Math.PI * 220); // 1-pole low-pass ~220 Hz for bass/kick dominance
    const lpAlpha = dt / (rc + dt);

    const rawAmp = new Float64Array(bars);
    const rawLow = new Float64Array(bars);
    let maxAmp = 0;
    let maxLow = 0;
    let lp = 0;

    if (len >= bars) {
      for (let b = 0; b < bars; b++) {
        const start = Math.floor((b * len) / bars);
        const end = Math.floor(((b + 1) * len) / bars);
        const count = Math.max(1, end - start);

        let sumSq = 0;
        let sumLowSq = 0;
        let peak = 0;

        for (let i = start; i < end; i++) {
          const s = samples[i];
          const abs = s < 0 ? -s : s;
          if (abs > peak) peak = abs;
          sumSq += s * s;

          lp += lpAlpha * (s - lp);
          sumLowSq += lp * lp;
        }

        const rms = Math.sqrt(sumSq / count);
        const amp = 0.65 * rms + 0.35 * peak;
        rawAmp[b] = amp;
        if (amp > maxAmp) maxAmp = amp;

        const lowRatio = sumSq > 1e-12 ? Math.sqrt(sumLowSq / (sumSq + 1e-12)) : 0;
        rawLow[b] = lowRatio;
        if (amp > 1e-6 && lowRatio > maxLow) maxLow = lowRatio;
      }
    } else {
      // Edge case: fewer samples than bars
      const lpSamples = new Float64Array(len);
      for (let i = 0; i < len; i++) {
        lp += lpAlpha * (samples[i] - lp);
        lpSamples[i] = lp;
      }
      for (let b = 0; b < bars; b++) {
        const idx = Math.min(len - 1, Math.floor((b * len) / bars));
        const s = samples[idx];
        const abs = s < 0 ? -s : s;
        rawAmp[b] = abs;
        if (abs > maxAmp) maxAmp = abs;

        const lowVal = Math.abs(lpSamples[idx]);
        const lowRatio = abs > 1e-6 ? Math.min(1, lowVal / (abs + 1e-12)) : 0;
        rawLow[b] = lowRatio;
        if (abs > 1e-6 && lowRatio > maxLow) maxLow = lowRatio;
      }
    }

    const peaks = new Array(bars);
    const lows = new Array(bars);

    if (maxAmp <= 1e-6) {
      peaks.fill(0);
      lows.fill(0);
      return { waveform: peaks, waveformLow: lows };
    }

    const lowDenom = Math.max(maxLow, 0.75);
    for (let b = 0; b < bars; b++) {
      if (rawAmp[b] <= 1e-6) {
        peaks[b] = 0;
        lows[b] = 0;
      } else {
        const normAmp = Math.round((rawAmp[b] / maxAmp) * 100);
        peaks[b] = Math.max(8, Math.min(100, normAmp));
        const normLow = Math.round((rawLow[b] / lowDenom) * 100);
        lows[b] = Math.max(0, Math.min(100, normLow));
      }
    }

    return { waveform: peaks, waveformLow: lows };
  }

  function analyzeAudioBuffer(audioBuffer, meta = {}) {
    const mono = toMono(audioBuffer);
    const { data, sampleRate } = downsample(mono, audioBuffer.sampleRate, 22050);
    const bpm = detectBpm(data, sampleRate);
    const keyInfo = detectKey(data, sampleRate);
    const timbre = detectEnergyAndTimbre(data, sampleRate, bpm);
    const wf = extractWaveform(data, sampleRate, 48);
    const suggestedTags = classifyStyleTags({
      bpm,
      keyInfo,
      energy: timbre.energy,
      timbre,
      meta
    });
    return {
      bpm,
      key: keyInfo ? keyInfo.key : null,
      camelot: keyInfo ? keyInfo.camelot : null,
      confidence: keyInfo ? keyInfo.confidence : 0,
      energy: timbre.energy,
      energyScore: timbre.energyScore,
      suggestedTags,
      waveform: wf.waveform,
      waveformLow: wf.waveformLow
    };
  }

  async function analyzeArrayBuffer(arrayBuffer, meta = {}) {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    const ctx = new AudioCtx();
    try {
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
      return analyzeAudioBuffer(audioBuffer, meta);
    } finally {
      ctx.close().catch(() => {});
    }
  }

  async function analyzeAudioUrl(url, meta = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      return await analyzeArrayBuffer(buf, meta);
    } finally {
      clearTimeout(timer);
    }
  }

  global.QmpAudioAnalyzer = {
    analyzeAudioBuffer,
    analyzeArrayBuffer,
    analyzeAudioUrl,
    detectBpm,
    detectKey,
    detectEnergyAndTimbre,
    classifyStyleTags,
    extractWaveform
  };
})(typeof window !== 'undefined' ? window : globalThis);
