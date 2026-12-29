// Standalone Local Audio File Transposer & WAV Exporter Studio Panel
// Browser DOM + Node-safe IIFE attaching global.QmpTransposerUI
(function (global) {
  const STYLE_ID = 'qmp-transposer-ui-styles';
  const MIN_SEMITONES = -6;
  const MAX_SEMITONES = 6;
  const MAX_RENDER_CACHE = 8;

  // Fallback Camelot table (used only if QmpDjHarmony.transposeCamelot is not yet loaded)
  const FALLBACK_CAMELOT_TO_KEY = {
    '1A': { root: 'G#', mode: 'min', key: 'G# min' },
    '2A': { root: 'D#', mode: 'min', key: 'D# min' },
    '3A': { root: 'A#', mode: 'min', key: 'A# min' },
    '4A': { root: 'F', mode: 'min', key: 'F min' },
    '5A': { root: 'C', mode: 'min', key: 'C min' },
    '6A': { root: 'G', mode: 'min', key: 'G min' },
    '7A': { root: 'D', mode: 'min', key: 'D min' },
    '8A': { root: 'A', mode: 'min', key: 'A min' },
    '9A': { root: 'E', mode: 'min', key: 'E min' },
    '10A': { root: 'B', mode: 'min', key: 'B min' },
    '11A': { root: 'F#', mode: 'min', key: 'F# min' },
    '12A': { root: 'C#', mode: 'min', key: 'C# min' },
    '1B': { root: 'B', mode: 'maj', key: 'B maj' },
    '2B': { root: 'F#', mode: 'maj', key: 'F# maj' },
    '3B': { root: 'C#', mode: 'maj', key: 'C# maj' },
    '4B': { root: 'G#', mode: 'maj', key: 'G# maj' },
    '5B': { root: 'D#', mode: 'maj', key: 'D# maj' },
    '6B': { root: 'A#', mode: 'maj', key: 'A# maj' },
    '7B': { root: 'F', mode: 'maj', key: 'F maj' },
    '8B': { root: 'C', mode: 'maj', key: 'C maj' },
    '9B': { root: 'G', mode: 'maj', key: 'G maj' },
    '10B': { root: 'D', mode: 'maj', key: 'D maj' },
    '11B': { root: 'A', mode: 'maj', key: 'A maj' },
    '12B': { root: 'E', mode: 'maj', key: 'E maj' }
  };

  function clampSemitones(val) {
    const n = Math.round(Number(val) || 0);
    if (n < MIN_SEMITONES) return MIN_SEMITONES;
    if (n > MAX_SEMITONES) return MAX_SEMITONES;
    return n;
  }

  function formatTime(seconds) {
    const s = Number(seconds);
    if (!Number.isFinite(s) || s <= 0) return '0:00';
    const total = Math.floor(s);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function formatSemitones(semitones) {
    const n = clampSemitones(semitones);
    if (n === 0) return '0';
    return n > 0 ? `+${n}` : `${n}`;
  }

  function computeVarispeedBpm(origBpm, semitones) {
    const bpm = Number(origBpm);
    if (!Number.isFinite(bpm) || bpm <= 0) return null;
    const factor = Math.pow(2, clampSemitones(semitones) / 12);
    return Number((bpm * factor).toFixed(1));
  }

  function formatBpmNumber(bpm) {
    const n = Number(bpm);
    if (!Number.isFinite(n) || n <= 0) return '--';
    return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1);
  }

  function extractFileStem(filename) {
    const raw = String(filename || 'audio').trim();
    const withoutExt = raw.replace(/\.[^./\\]+$/, '');
    return withoutExt || 'audio';
  }

  function sanitizeFilenamePart(str) {
    return String(str || '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildExportFilename(stem, semitones, targetCamelot) {
    const cleanStem = sanitizeFilenamePart(stem) || 'transposed_audio';
    const semiTag = `${formatSemitones(semitones)}st`;
    const camTag = targetCamelot ? `_${sanitizeFilenamePart(targetCamelot)}` : '';
    return `${cleanStem}_${semiTag}${camTag}.wav`;
  }

  function transposeCamelotSafe(camelotCode, semitones) {
    const harmony = global.QmpDjHarmony;
    if (harmony && typeof harmony.transposeCamelot === 'function') {
      return harmony.transposeCamelot(camelotCode, semitones);
    }
    const m = String(camelotCode || '').trim().toUpperCase().match(/^(1[0-2]|[1-9])([AB])$/);
    if (!m) return null;
    const num = Number(m[1]);
    const letter = m[2];
    const semi = Math.round(Number(semitones) || 0);
    const shiftedNum = (((num - 1) + semi * 7) % 12 + 12) % 12 + 1;
    const camelot = `${shiftedNum}${letter}`;
    const info = FALLBACK_CAMELOT_TO_KEY[camelot];
    if (!info) return null;
    return {
      camelot,
      key: info.key,
      root: info.root,
      mode: info.mode,
      semitones: semi
    };
  }

  function getTransposeOptionsSafe(camelotCode, minSemi = MIN_SEMITONES, maxSemi = MAX_SEMITONES) {
    const harmony = global.QmpDjHarmony;
    if (harmony && typeof harmony.getTransposeOptions === 'function') {
      const opts = harmony.getTransposeOptions(camelotCode, minSemi, maxSemi);
      if (Array.isArray(opts) && opts.length > 0) return opts;
    }
    if (!transposeCamelotSafe(camelotCode, 0)) return [];
    const options = [];
    for (let s = minSemi; s <= maxSemi; s++) {
      const res = transposeCamelotSafe(camelotCode, s);
      if (!res) continue;
      const semiLabel = s === 0 ? '原调 0' : `${s > 0 ? '+' : ''}${s} 半音`;
      options.push({
        semitones: s,
        camelot: res.camelot,
        key: res.key,
        label: `${res.camelot} · ${res.key} (${semiLabel})`
      });
    }
    return options;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractMonoSamples(audioBuffer) {
    if (!audioBuffer || !audioBuffer.numberOfChannels || !audioBuffer.length) return null;
    const chCount = audioBuffer.numberOfChannels;
    const len = audioBuffer.length;
    if (chCount === 1) return audioBuffer.getChannelData(0);
    const mono = new Float32Array(len);
    for (let ch = 0; ch < chCount; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        mono[i] += data[i] / chCount;
      }
    }
    return mono;
  }

  function ensureWaveformData(decoded, detected) {
    if (detected && Array.isArray(detected.waveform) && detected.waveform.length > 0) {
      return {
        waveform: detected.waveform,
        waveformLow: Array.isArray(detected.waveformLow) ? detected.waveformLow : null
      };
    }
    const analyzer = global.QmpAudioAnalyzer;
    if (decoded && analyzer && typeof analyzer.extractWaveform === 'function') {
      try {
        const mono = extractMonoSamples(decoded);
        if (mono && mono.length > 0) {
          const extracted = analyzer.extractWaveform(mono, decoded.sampleRate, 48);
          if (extracted && Array.isArray(extracted.waveform) && extracted.waveform.length > 0) {
            return {
              waveform: extracted.waveform,
              waveformLow: Array.isArray(extracted.waveformLow) ? extracted.waveformLow : null
            };
          }
        }
      } catch (_) {}
    }
    return null;
  }

  function nextFrame() {
    return new Promise((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => setTimeout(resolve, 16));
      } else {
        setTimeout(resolve, 16);
      }
    });
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .qmp-tp-root {
        display: flex;
        flex-direction: column;
        gap: 10px;
        color: #f1f5f9;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "PingFang SC", sans-serif;
      }
      .qmp-tp-shell {
        background: linear-gradient(160deg, rgba(22, 27, 40, 0.88), rgba(15, 19, 30, 0.94));
        border: 1px solid rgba(56, 189, 248, 0.22);
        border-radius: 13px;
        padding: 13px;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.05);
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .qmp-tp-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .qmp-tp-title-wrap {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }
      .qmp-tp-title {
        font-size: 13.5px;
        font-weight: 700;
        color: #f8fafc;
        letter-spacing: 0.01em;
      }
      .qmp-tp-subtitle {
        font-size: 10.5px;
        color: #94a3b8;
      }
      .qmp-tp-local-badge {
        font-size: 10px;
        font-weight: 600;
        color: #6ee7b7;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.34);
        padding: 2px 7px;
        border-radius: 99px;
        white-space: nowrap;
      }
      .qmp-tp-dropzone {
        position: relative;
        border: 1.5px dashed rgba(56, 189, 248, 0.36);
        border-radius: 11px;
        background: rgba(15, 23, 42, 0.56);
        padding: 15px 12px;
        text-align: center;
        cursor: pointer;
        transition: border-color 0.16s ease, background 0.16s ease, transform 0.12s ease, box-shadow 0.16s ease;
      }
      .qmp-tp-dropzone:hover {
        border-color: rgba(56, 189, 248, 0.72);
        background: rgba(56, 189, 248, 0.08);
      }
      .qmp-tp-dropzone.dragover {
        border-color: #10b981;
        background: rgba(16, 185, 129, 0.14);
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.18);
        transform: scale(1.005);
      }
      .qmp-tp-dropzone.compact {
        padding: 9px 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        text-align: left;
        gap: 10px;
      }
      .qmp-tp-drop-icon {
        font-size: 22px;
        line-height: 1;
        margin-bottom: 5px;
      }
      .qmp-tp-dropzone.compact .qmp-tp-drop-icon {
        display: none;
      }
      .qmp-tp-drop-main {
        font-size: 12.5px;
        font-weight: 600;
        color: #e2e8f0;
      }
      .qmp-tp-drop-sub {
        margin-top: 3px;
        font-size: 10.5px;
        color: #94a3b8;
      }
      .qmp-tp-file-input {
        display: none;
      }
      .qmp-tp-pick-btn {
        margin-top: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 29px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid rgba(56, 189, 248, 0.55);
        background: rgba(56, 189, 248, 0.16);
        color: #e0f2fe;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .qmp-tp-dropzone.compact .qmp-tp-pick-btn {
        margin-top: 0;
        flex-shrink: 0;
      }
      .qmp-tp-pick-btn:hover {
        background: rgba(56, 189, 248, 0.28);
        border-color: #7dd3fc;
      }
      .qmp-tp-expand-btn {
        width: 100%;
        height: 32px;
        border-radius: 9px;
        border: 1px solid rgba(56, 189, 248, 0.45);
        background: linear-gradient(135deg, rgba(14, 165, 233, 0.2), rgba(99, 102, 241, 0.24));
        color: #e0f2fe;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
      }
      .qmp-tp-expand-btn:hover {
        background: linear-gradient(135deg, rgba(14, 165, 233, 0.34), rgba(99, 102, 241, 0.38));
        border-color: #7dd3fc;
        transform: translateY(-1px);
      }
      body.full-view .qmp-tp-expand-btn {
        display: none;
      }
      .qmp-tp-status {
        display: none;
        padding: 8px 10px;
        border-radius: 8px;
        font-size: 11.5px;
        line-height: 1.4;
        border: 1px solid rgba(56, 189, 248, 0.32);
        background: rgba(56, 189, 248, 0.11);
        color: #bae6fd;
      }
      .qmp-tp-status.visible {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .qmp-tp-status.error {
        border-color: rgba(248, 113, 113, 0.45);
        background: rgba(239, 68, 68, 0.14);
        color: #fecaca;
      }
      .qmp-tp-status.success {
        border-color: rgba(16, 185, 129, 0.45);
        background: rgba(16, 185, 129, 0.14);
        color: #a7f3d0;
      }
      .qmp-tp-workspace {
        display: none;
        flex-direction: column;
        gap: 10px;
      }
      .qmp-tp-workspace.visible {
        display: flex;
      }
      .qmp-tp-card {
        background: rgba(255, 255, 255, 0.035);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 10px 11px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .qmp-tp-track-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }
      .qmp-tp-track-name {
        font-size: 13px;
        font-weight: 700;
        color: #f8fafc;
        word-break: break-all;
      }
      .qmp-tp-track-tech {
        margin-top: 2px;
        font-size: 10.5px;
        color: #94a3b8;
        font-variant-numeric: tabular-nums;
      }
      .qmp-tp-pills {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .qmp-tp-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 7px;
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.05);
        color: #e2e8f0;
      }
      .qmp-tp-pill.bpm {
        border-color: rgba(56, 189, 248, 0.35);
        background: rgba(56, 189, 248, 0.12);
        color: #7dd3fc;
      }
      .qmp-tp-pill.key {
        border-color: rgba(16, 185, 129, 0.38);
        background: rgba(16, 185, 129, 0.13);
        color: #6ee7b7;
      }
      .qmp-tp-pill.energy {
        border-color: rgba(245, 158, 11, 0.38);
        background: rgba(245, 158, 11, 0.13);
        color: #fcd34d;
      }
      .qmp-tp-pill.tag {
        font-size: 10px;
        padding: 2px 7px;
        border-color: rgba(129, 140, 248, 0.35);
        background: rgba(99, 102, 241, 0.16);
        color: #c7d2fe;
      }
      .qmp-tp-section-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .qmp-tp-label {
        font-size: 11px;
        font-weight: 600;
        color: #94a3b8;
      }
      .qmp-tp-semi-badge {
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        padding: 2px 9px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
      }
      .qmp-tp-semi-badge.shifted {
        background: rgba(56, 189, 248, 0.18);
        border-color: rgba(56, 189, 248, 0.55);
        color: #7dd3fc;
      }
      .qmp-tp-stepper {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .qmp-tp-step-btn {
        min-width: 34px;
        height: 29px;
        padding: 0 8px;
        border-radius: 7px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.06);
        color: #f1f5f9;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.12s ease, border-color 0.12s ease;
      }
      .qmp-tp-step-btn:hover:not(:disabled) {
        background: rgba(56, 189, 248, 0.22);
        border-color: rgba(56, 189, 248, 0.6);
        color: #fff;
      }
      .qmp-tp-step-btn:disabled {
        opacity: 0.36;
        cursor: not-allowed;
      }
      .qmp-tp-reset-btn {
        min-width: 52px;
        font-size: 11px;
        font-weight: 600;
      }
      .qmp-tp-slider-wrap {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .qmp-tp-range {
        width: 100%;
        accent-color: #38bdf8;
        cursor: pointer;
      }
      .qmp-tp-ticks {
        display: flex;
        justify-content: space-between;
        font-size: 9.5px;
        color: #64748b;
        font-variant-numeric: tabular-nums;
        padding: 0 2px;
      }
      .qmp-tp-select-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .qmp-tp-select {
        flex: 1;
        height: 31px;
        padding: 0 9px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: #171c29;
        color: #f1f5f9;
        font-size: 11.5px;
        outline: none;
        cursor: pointer;
      }
      .qmp-tp-select:focus {
        border-color: #38bdf8;
      }
      .qmp-tp-select:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .qmp-tp-mode-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .qmp-tp-mode-btn {
        padding: 7px 8px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.11);
        background: rgba(255, 255, 255, 0.03);
        color: #94a3b8;
        font-size: 11px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
        line-height: 1.35;
        transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
      }
      .qmp-tp-mode-btn:hover {
        background: rgba(255, 255, 255, 0.07);
        color: #e2e8f0;
      }
      .qmp-tp-mode-btn.active {
        border-color: rgba(56, 189, 248, 0.62);
        background: rgba(56, 189, 248, 0.14);
        color: #e0f2fe;
      }
      .qmp-tp-mode-btn.active.varispeed {
        border-color: rgba(16, 185, 129, 0.62);
        background: rgba(16, 185, 129, 0.15);
        color: #d1fae5;
      }
      .qmp-tp-mode-sub {
        display: block;
        margin-top: 2px;
        font-size: 9.5px;
        font-weight: 500;
        opacity: 0.78;
      }
      .qmp-tp-readout {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 9px 10px;
        border-radius: 9px;
        background: linear-gradient(135deg, rgba(14, 165, 233, 0.09), rgba(16, 185, 129, 0.09));
        border: 1px solid rgba(56, 189, 248, 0.24);
      }
      .qmp-tp-readout-line {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.5px;
        flex-wrap: wrap;
      }
      .qmp-tp-readout-val {
        font-weight: 700;
        color: #f8fafc;
        font-variant-numeric: tabular-nums;
      }
      .qmp-tp-readout-target {
        color: #34d399;
      }
      .qmp-tp-readout-target.neutral {
        color: #cbd5e1;
      }
      .qmp-tp-player-row {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .qmp-tp-play-btn {
        height: 33px;
        padding: 0 13px;
        border-radius: 8px;
        border: 1px solid rgba(56, 189, 248, 0.62);
        background: linear-gradient(135deg, #0ea5e9, #2563eb);
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        white-space: nowrap;
        transition: filter 0.14s ease, transform 0.12s ease;
      }
      .qmp-tp-play-btn:hover:not(:disabled) {
        filter: brightness(1.12);
      }
      .qmp-tp-play-btn.playing {
        background: linear-gradient(135deg, #10b981, #059669);
        border-color: rgba(52, 211, 153, 0.7);
      }
      .qmp-tp-play-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .qmp-tp-jump-btn {
        height: 31px;
        padding: 0 8px;
        border-radius: 7px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        white-space: nowrap;
      }
      .qmp-tp-jump-btn:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.12);
        color: #fff;
      }
      .qmp-tp-jump-btn:disabled {
        opacity: 0.36;
        cursor: not-allowed;
      }
      .qmp-tp-vol-wrap {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 5px;
        min-width: 98px;
      }
      .qmp-tp-vol-icon {
        font-size: 12px;
        color: #94a3b8;
      }
      .qmp-tp-vol-range {
        width: 68px;
        accent-color: #10b981;
        cursor: pointer;
      }
      .qmp-tp-waveform-wrap {
        width: 100%;
      }
      .qmp-tp-waveform-wrap.hidden,
      .qmp-tp-seek-range.hidden {
        display: none;
      }
      .qmp-tp-seek-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .qmp-tp-seek-row.wf-active {
        justify-content: flex-end;
      }
      .qmp-tp-seek-range {
        flex: 1;
        accent-color: #38bdf8;
        cursor: pointer;
      }
      .qmp-tp-time {
        font-size: 11px;
        color: #94a3b8;
        font-variant-numeric: tabular-nums;
        min-width: 78px;
        text-align: right;
      }
      .qmp-tp-cache-hint {
        font-size: 10px;
        color: #64748b;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .qmp-tp-export-wrap {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .qmp-tp-export-btn {
        width: 100%;
        height: 38px;
        border-radius: 10px;
        border: 1px solid rgba(52, 211, 153, 0.58);
        background: linear-gradient(135deg, #10b981, #059669);
        color: #032219;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        box-shadow: 0 4px 16px rgba(16, 185, 129, 0.24);
        transition: filter 0.14s ease, transform 0.12s ease;
      }
      .qmp-tp-export-btn:hover:not(:disabled) {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }
      .qmp-tp-export-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
        transform: none;
      }
      .qmp-tp-export-filename {
        font-size: 10.5px;
        color: #94a3b8;
        text-align: center;
        word-break: break-all;
      }
      body.full-view .qmp-tp-shell {
        padding: 16px 18px;
        gap: 13px;
      }
      body.full-view .qmp-tp-controls-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
    `;
    document.head.appendChild(style);
  }

  function openFullViewTransposer() {
    const targetPath = 'popup.html?full=1&tab=transposer';
    if (typeof chrome !== 'undefined' && chrome?.tabs?.create && chrome?.runtime?.getURL) {
      const p = chrome.tabs.create({ url: chrome.runtime.getURL(targetPath) });
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return;
    }
    if (typeof window !== 'undefined' && typeof window.open === 'function') {
      window.open(targetPath, '_blank');
    }
  }

  function mount(containerEl) {
    if (!containerEl || typeof document === 'undefined') {
      return {
        unmount: () => {},
        destroy: () => {},
        loadFile: async () => false,
        refreshLanguage: () => {},
        getState: () => null
      };
    }

    // Clean up previous mounted instance on the same container if any
    if (typeof containerEl.__qmpTransposerCleanup === 'function') {
      try {
        containerEl.__qmpTransposerCleanup();
      } catch (_) {}
    }

    injectStyles();

    const isCompactPopup = !document.body || !document.body.classList.contains('full-view');
    let currentLang = (global.QmpI18n && typeof global.QmpI18n.getLang === 'function')
      ? global.QmpI18n.getLang()
      : 'zh';

    function getCurrentLang() {
      if (global.QmpI18n && typeof global.QmpI18n.getLang === 'function') {
        return global.QmpI18n.getLang();
      }
      return currentLang === 'en' ? 'en' : 'zh';
    }

    function tr(key, zhFallback, enFallback, vars = {}) {
      const lang = getCurrentLang();
      if (key && global.QmpI18n && typeof global.QmpI18n.t === 'function') {
        const translated = global.QmpI18n.t(key, vars, lang);
        if (translated && translated !== key && !/\{[a-zA-Z0-9_]+\}/.test(translated)) {
          return translated;
        }
      }
      const tpl = lang === 'en' ? enFallback : zhFallback;
      return String(tpl).replace(/\{(\w+)\}/g, (_m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''));
    }

    const root = document.createElement('div');
    root.className = 'qmp-tp-root';
    root.innerHTML = `
      <div class="qmp-tp-shell">
        <div class="qmp-tp-header">
          <div class="qmp-tp-title-wrap">
            <span class="qmp-tp-title" data-tp="title">🎹 音频转调台</span>
            <span class="qmp-tp-subtitle" data-tp="subtitle">本地文件转调 &amp; 导出 WAV</span>
          </div>
          <span class="qmp-tp-local-badge" data-tp="local-badge">100% 本地处理 · 零上传</span>
        </div>

        <div class="qmp-tp-dropzone" data-tp="dropzone" tabindex="0" role="button" aria-label="选择或拖拽本地音频文件">
          <input class="qmp-tp-file-input" data-tp="file-input" type="file" accept="audio/*,.mp3,.wav,.flac,.m4a,.aiff,.aif,.ogg" />
          <div class="qmp-tp-drop-icon">🎚️</div>
          <div class="qmp-tp-drop-copy">
            <div class="qmp-tp-drop-main" data-tp="drop-main">拖拽本地音频文件到此处，或点击选择</div>
            <div class="qmp-tp-drop-sub" data-tp="drop-sub">支持 MP3 / WAV / FLAC / M4A / AIFF / OGG · 浏览器内纯本地 DSP 解码转调</div>
          </div>
          <button type="button" class="qmp-tp-pick-btn" data-tp="pick-btn">📂 选择音频文件</button>
        </div>

        ${isCompactPopup ? `<button type="button" class="qmp-tp-expand-btn" data-tp="expand-btn">⛶ 在大窗口打开转调台（推荐，避免文件窗关闭弹窗）</button>` : ''}

        <div class="qmp-tp-status" data-tp="status" role="status" aria-live="polite"></div>

        <div class="qmp-tp-workspace" data-tp="workspace">
          <div class="qmp-tp-card">
            <div class="qmp-tp-track-top">
              <div>
                <div class="qmp-tp-track-name" data-tp="track-name">--</div>
                <div class="qmp-tp-track-tech" data-tp="track-tech">--</div>
              </div>
            </div>
            <div class="qmp-tp-pills" data-tp="analysis-pills"></div>
          </div>

          <div class="qmp-tp-card">
            <div class="qmp-tp-section-row">
              <span class="qmp-tp-label" data-tp="semi-label">半音转调控制 (-6 ~ +6)</span>
              <span class="qmp-tp-semi-badge" data-tp="semi-badge">原调 (0)</span>
            </div>

            <div class="qmp-tp-stepper">
              <button type="button" class="qmp-tp-step-btn" data-tp="semi-down" title="降 1 半音">-1</button>
              <div class="qmp-tp-slider-wrap">
                <input type="range" class="qmp-tp-range" data-tp="semi-slider" min="${MIN_SEMITONES}" max="${MAX_SEMITONES}" step="1" value="0" />
                <div class="qmp-tp-ticks">
                  <span>-6</span><span>-3</span><span>0</span><span>+3</span><span>+6</span>
                </div>
              </div>
              <button type="button" class="qmp-tp-step-btn" data-tp="semi-up" title="升 1 半音">+1</button>
              <button type="button" class="qmp-tp-step-btn qmp-tp-reset-btn" data-tp="semi-reset" disabled>0 复位</button>
            </div>

            <div class="qmp-tp-select-row">
              <span class="qmp-tp-label" data-tp="target-key-label">目标调性</span>
              <select class="qmp-tp-select" data-tp="camelot-select" disabled>
                <option value="0">未检测到调性，请使用半音滑块</option>
              </select>
            </div>

            <div class="qmp-tp-mode-grid">
              <button type="button" class="qmp-tp-mode-btn active" data-tp="mode-wsola">
                <span data-tp="mode-wsola-title">保速转调（WSOLA）</span>
                <span class="qmp-tp-mode-sub" data-tp="mode-wsola-sub">保持原 BPM 与时长</span>
              </button>
              <button type="button" class="qmp-tp-mode-btn" data-tp="mode-varispeed">
                <span data-tp="mode-vari-title">变速转调（Varispeed）</span>
                <span class="qmp-tp-mode-sub" data-tp="mode-vari-sub">黑胶手感 · 无伪影</span>
              </button>
            </div>

            <div class="qmp-tp-readout">
              <div class="qmp-tp-readout-line">
                <span class="qmp-tp-label" data-tp="key-shift-label">调性变化</span>
                <span class="qmp-tp-readout-val" data-tp="key-readout">--</span>
              </div>
              <div class="qmp-tp-readout-line">
                <span class="qmp-tp-label" data-tp="bpm-shift-label">速度 / 时长</span>
                <span class="qmp-tp-readout-val" data-tp="bpm-readout">--</span>
              </div>
            </div>
          </div>

          <div class="qmp-tp-card">
            <div class="qmp-tp-player-row">
              <button type="button" class="qmp-tp-play-btn" data-tp="play-btn">▶ 试听转调</button>
              <button type="button" class="qmp-tp-jump-btn" data-tp="jump-back" title="快退 10 秒">-10s</button>
              <button type="button" class="qmp-tp-jump-btn" data-tp="jump-fwd" title="快进 10 秒">+10s</button>
              <div class="qmp-tp-vol-wrap">
                <span class="qmp-tp-vol-icon">🔊</span>
                <input type="range" class="qmp-tp-vol-range" data-tp="vol-slider" min="0" max="100" value="85" aria-label="试听音量" />
              </div>
            </div>
            <div class="qmp-tp-waveform-wrap hidden" data-tp="waveform-slot"></div>
            <div class="qmp-tp-seek-row" data-tp="seek-row">
              <input type="range" class="qmp-tp-seek-range" data-tp="seek-slider" min="0" max="1000" value="0" aria-label="试听进度" />
              <span class="qmp-tp-time" data-tp="time-label">0:00 / 0:00</span>
            </div>
            <div class="qmp-tp-cache-hint">
              <span data-tp="preview-hint">点击「试听转调」按需渲染并播放</span>
            </div>
          </div>

          <div class="qmp-tp-export-wrap">
            <button type="button" class="qmp-tp-export-btn" data-tp="export-btn">💾 导出转调音频 (.wav)</button>
            <div class="qmp-tp-export-filename" data-tp="export-filename"></div>
          </div>
        </div>
      </div>
    `;

    containerEl.innerHTML = '';
    containerEl.appendChild(root);

    const $ = (sel) => root.querySelector(`[data-tp="${sel}"]`);
    const titleEl = $('title');
    const subtitleEl = $('subtitle');
    const localBadgeEl = $('local-badge');
    const dropzoneEl = $('dropzone');
    const fileInputEl = $('file-input');
    const dropMainEl = $('drop-main');
    const dropSubEl = $('drop-sub');
    const pickBtnEl = $('pick-btn');
    const expandBtnEl = $('expand-btn');
    const statusEl = $('status');
    const workspaceEl = $('workspace');
    const trackNameEl = $('track-name');
    const trackTechEl = $('track-tech');
    const analysisPillsEl = $('analysis-pills');
    const semiLabelEl = $('semi-label');
    const semiBadgeEl = $('semi-badge');
    const semiDownEl = $('semi-down');
    const semiSliderEl = $('semi-slider');
    const semiUpEl = $('semi-up');
    const semiResetEl = $('semi-reset');
    const targetKeyLabelEl = $('target-key-label');
    const camelotSelectEl = $('camelot-select');
    const modeWsolaEl = $('mode-wsola');
    const modeWsolaTitleEl = $('mode-wsola-title');
    const modeWsolaSubEl = $('mode-wsola-sub');
    const modeVarispeedEl = $('mode-varispeed');
    const modeVariTitleEl = $('mode-vari-title');
    const modeVariSubEl = $('mode-vari-sub');
    const keyShiftLabelEl = $('key-shift-label');
    const bpmShiftLabelEl = $('bpm-shift-label');
    const keyReadoutEl = $('key-readout');
    const bpmReadoutEl = $('bpm-readout');
    const playBtnEl = $('play-btn');
    const jumpBackEl = $('jump-back');
    const jumpFwdEl = $('jump-fwd');
    const volSliderEl = $('vol-slider');
    const waveformSlotEl = $('waveform-slot');
    const seekRowEl = $('seek-row');
    const seekSliderEl = $('seek-slider');
    const timeLabelEl = $('time-label');
    const previewHintEl = $('preview-hint');
    const exportBtnEl = $('export-btn');
    const exportFilenameEl = $('export-filename');

    // Internal studio state
    let disposed = false;
    let loadToken = 0;
    let playToken = 0;
    let fileName = '';
    let fileStem = '';
    let originalBuffer = null;
    let analysis = null;
    let waveformData = null;
    let waveformEl = null;
    let semitones = 0;
    let preserveTempo = true;
    let isBusy = false;
    let isExporting = false;
    let lastStatusSpec = null;

    // Transposed buffer LRU cache keyed by `${semitones}:${preserveTempo ? 'wsola' : 'vari'}`
    const renderCache = new Map();

    // Web Audio preview player state
    let audioCtx = null;
    let gainNode = null;
    let sourceNode = null;
    let activeBuffer = null;
    let isPlaying = false;
    let playOffset = 0;
    let startedAt = 0;
    let volume = 0.85;
    let isSeeking = false;
    let rafId = null;

    function getCacheKey(semi = semitones, keepTempo = preserveTempo) {
      return `${clampSemitones(semi)}:${keepTempo ? 'wsola' : 'vari'}`;
    }

    function getExpectedDuration() {
      if (!originalBuffer) return 0;
      if (preserveTempo || semitones === 0) return originalBuffer.duration;
      const factor = Math.pow(2, semitones / 12);
      return originalBuffer.duration / factor;
    }

    function ensureAudioContext() {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) {
        throw new Error(tr('', '当前浏览器不支持 Web Audio API', 'Web Audio API is not supported in this browser'));
      }
      if (!audioCtx || audioCtx.state === 'closed') {
        audioCtx = new AudioCtx();
        gainNode = audioCtx.createGain();
        gainNode.gain.value = volume;
        gainNode.connect(audioCtx.destination);
      }
      return audioCtx;
    }

    function setStatus(message, type = 'info', spec = null) {
      if (!message) {
        lastStatusSpec = null;
        statusEl.textContent = '';
        statusEl.className = 'qmp-tp-status';
        return;
      }
      lastStatusSpec = spec ? { ...spec, type } : null;
      statusEl.textContent = message;
      statusEl.className = `qmp-tp-status visible${type === 'error' ? ' error' : type === 'success' ? ' success' : ''}`;
    }

    function renderWaveformBar(initialRatio = 0) {
      const wfUI = global.QmpWaveformUI;
      if (
        waveformData &&
        Array.isArray(waveformData.waveform) &&
        waveformData.waveform.length > 0 &&
        wfUI &&
        typeof wfUI.renderWaveformHtml === 'function'
      ) {
        waveformSlotEl.innerHTML = wfUI.renderWaveformHtml(
          waveformData.waveform,
          waveformData.waveformLow,
          Math.max(0, Math.min(1, Number(initialRatio) || 0)),
          {
            id: 'qmp-tp-waveform',
            height: 42,
            trackId: fileStem || 'local-audio',
            interactive: true,
            title: tr('', '点击波形跳转试听位置', 'Click waveform to seek')
          }
        );
        waveformEl = waveformSlotEl.querySelector('#qmp-tp-waveform') || waveformSlotEl.querySelector('.qmp-wf-wrap');
        waveformSlotEl.classList.remove('hidden');
        seekSliderEl.classList.add('hidden');
        if (seekRowEl) seekRowEl.classList.add('wf-active');

        if (waveformEl && typeof wfUI.bindWaveformSeek === 'function') {
          wfUI.bindWaveformSeek(waveformEl, (ratio) => {
            if (!originalBuffer || isBusy || disposed) return;
            const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
            const dur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
            const target = clamped * dur;
            if (isPlaying) {
              startPlaybackAt(target);
            } else {
              playOffset = target;
              updatePlayerUI();
            }
          });
        }
      } else {
        waveformEl = null;
        waveformSlotEl.innerHTML = '';
        waveformSlotEl.classList.add('hidden');
        seekSliderEl.classList.remove('hidden');
        if (seekRowEl) seekRowEl.classList.remove('wf-active');
      }
    }

    function cancelRaf() {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
    }

    function getCurrentPlaybackTime() {
      const dur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
      if (!isPlaying || !audioCtx) {
        return Math.max(0, Math.min(dur, playOffset));
      }
      const elapsed = audioCtx.currentTime - startedAt;
      return Math.max(0, Math.min(dur, playOffset + elapsed));
    }

    function stopSourceOnly() {
      playToken++;
      cancelRaf();
      if (sourceNode) {
        const node = sourceNode;
        sourceNode = null;
        try {
          node.onended = null;
          node.stop();
        } catch (_) {}
        try {
          node.disconnect();
        } catch (_) {}
      }
      isPlaying = false;
    }

    function pausePlayback() {
      if (isPlaying) {
        playOffset = getCurrentPlaybackTime();
      }
      stopSourceOnly();
      updatePlayerUI();
    }

    function stopAndResetPlayback() {
      stopSourceOnly();
      playOffset = 0;
      activeBuffer = null;
      updatePlayerUI();
    }

    function putCache(key, buffer) {
      if (renderCache.has(key)) {
        renderCache.delete(key);
      }
      renderCache.set(key, buffer);
      while (renderCache.size > MAX_RENDER_CACHE) {
        const oldestKey = renderCache.keys().next().value;
        renderCache.delete(oldestKey);
      }
    }

    async function getOrRenderTransposedBuffer(semi, keepTempo, statusText) {
      if (!originalBuffer) return null;
      const clamped = clampSemitones(semi);
      if (clamped === 0) {
        return originalBuffer;
      }

      const key = getCacheKey(clamped, keepTempo);
      if (renderCache.has(key)) {
        const cached = renderCache.get(key);
        putCache(key, cached); // Refresh LRU
        return cached;
      }

      const shifter = global.QmpPitchShifter;
      if (!shifter || typeof shifter.transposeAudioBuffer !== 'function') {
        throw new Error(tr('', '转调引擎 (pitch-shifter.js) 未加载', 'Pitch shift engine (pitch-shifter.js) not loaded'));
      }

      if (statusText) {
        setStatus(statusText, 'info');
      }
      await nextFrame();
      if (disposed) return null;

      const result = shifter.transposeAudioBuffer(originalBuffer, clamped, {
        preserveTempo: Boolean(keepTempo)
      });
      if (!result) {
        throw new Error(tr('', '转调渲染失败', 'Transpose rendering failed'));
      }
      putCache(key, result);
      return result;
    }

    function updatePlayerUI() {
      const dur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
      const cur = isSeeking ? (Number(seekSliderEl.value) / 1000) * dur : getCurrentPlaybackTime();
      const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;

      if (!isSeeking) {
        seekSliderEl.value = String(Math.round(ratio * 1000));
      }
      if (waveformEl && global.QmpWaveformUI && typeof global.QmpWaveformUI.updateWaveformProgress === 'function') {
        global.QmpWaveformUI.updateWaveformProgress(waveformEl, ratio);
      }
      timeLabelEl.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;

      playBtnEl.disabled = !originalBuffer || isBusy;
      jumpBackEl.disabled = !originalBuffer || isBusy;
      jumpFwdEl.disabled = !originalBuffer || isBusy;
      seekSliderEl.disabled = !originalBuffer || isBusy;

      if (isPlaying) {
        playBtnEl.textContent = `⏸ ${tr('auditionPause', '暂停试听', 'Pause Preview')}`;
        playBtnEl.classList.add('playing');
      } else {
        playBtnEl.textContent = semitones === 0
          ? `▶ ${tr('auditionOriginal', '试听原曲', 'Preview Original')}`
          : `▶ ${tr('auditionPlay', '试听转调', 'Preview Shift')}`;
        playBtnEl.classList.remove('playing');
      }

      const key = getCacheKey();
      const modeName = preserveTempo
        ? tr('', 'WSOLA 保速', 'WSOLA Keep BPM')
        : tr('', 'Varispeed 变速', 'Varispeed');
      const semiUnit = tr('semitoneUnit', '半音', 'st');
      if (!originalBuffer) {
        previewHintEl.textContent = tr('', '选择音频文件后可实时试听转调效果', 'Select an audio file to audition transposition');
      } else if (semitones === 0) {
        previewHintEl.textContent = tr('', '当前为原调 (0 半音)，无需重新渲染', 'Original key (0 st) — plays directly without re-rendering');
      } else if (renderCache.has(key)) {
        previewHintEl.textContent = tr(
          '',
          '✓ 已缓存当前 {semi} {unit} ({mode}) 试听',
          '✓ Cached {semi} {unit} ({mode}) preview',
          { semi: formatSemitones(semitones), unit: semiUnit, mode: modeName }
        );
      } else {
        previewHintEl.textContent = tr(
          '',
          '点击「试听转调」将按需渲染 {semi} {unit} ({mode})',
          'Click Audition to render {semi} {unit} ({mode}) on demand',
          { semi: formatSemitones(semitones), unit: semiUnit, mode: modeName }
        );
      }
    }

    function startProgressLoop() {
      cancelRaf();
      const tick = () => {
        if (disposed || !containerEl.isConnected) {
          unmount();
          return;
        }
        if (!isPlaying) return;
        updatePlayerUI();
        rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(tick) : null;
      };
      if (typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(tick);
      }
    }

    async function startPlaybackAt(offsetSeconds) {
      if (!originalBuffer || isBusy || disposed) return;
      const myToken = ++playToken;

      isBusy = true;
      updateActionButtons();
      try {
        const ctx = ensureAudioContext();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (disposed || myToken !== playToken) return;

        const targetKey = getCacheKey();
        const needsRender = semitones !== 0 && !renderCache.has(targetKey);
        if (needsRender) {
          playBtnEl.textContent = tr('', '⏳ 渲染试听…', '⏳ Rendering…');
        }
        const semiUnit = tr('semitoneUnit', '半音', 'st');
        const buf = await getOrRenderTransposedBuffer(
          semitones,
          preserveTempo,
          needsRender
            ? tr('', '正在渲染 {semi} {unit}试听音频…', 'Rendering {semi} {unit} audition audio…', { semi: formatSemitones(semitones), unit: semiUnit })
            : ''
        );
        if (!buf || disposed || myToken !== playToken) return;
        if (needsRender) {
          setStatus('');
        }

        // Stop any existing source without advancing playToken past myToken
        if (sourceNode) {
          const old = sourceNode;
          sourceNode = null;
          try {
            old.onended = null;
            old.stop();
            old.disconnect();
          } catch (_) {}
        }

        activeBuffer = buf;
        const clampedOffset = Math.max(0, Math.min(Math.max(0, buf.duration - 0.02), offsetSeconds));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(gainNode);
        src.onended = () => {
          if (disposed || myToken !== playToken) return;
          sourceNode = null;
          isPlaying = false;
          playOffset = 0;
          cancelRaf();
          updatePlayerUI();
        };

        sourceNode = src;
        playOffset = clampedOffset;
        startedAt = ctx.currentTime;
        isPlaying = true;
        src.start(0, clampedOffset);
        startProgressLoop();
      } catch (err) {
        if (!disposed) {
          setStatus(tr('', '试听失败：{error}', 'Audition failed: {error}', { error: err?.message || err }), 'error');
        }
      } finally {
        isBusy = false;
        if (!disposed) {
          updateActionButtons();
          updatePlayerUI();
        }
      }
    }

    function updateActionButtons() {
      exportBtnEl.disabled = !originalBuffer || isBusy;
      semiDownEl.disabled = !originalBuffer || isBusy || semitones <= MIN_SEMITONES;
      semiUpEl.disabled = !originalBuffer || isBusy || semitones >= MAX_SEMITONES;
      semiSliderEl.disabled = !originalBuffer || isBusy;
      semiResetEl.disabled = !originalBuffer || isBusy || semitones === 0;
      camelotSelectEl.disabled = !originalBuffer || isBusy || !analysis?.camelot;
      modeWsolaEl.disabled = !originalBuffer || isBusy;
      modeVarispeedEl.disabled = !originalBuffer || isBusy;
    }

    function renderAnalysisHeader() {
      if (!originalBuffer) return;
      trackNameEl.textContent = fileName || tr('', '本地音频', 'Local Audio');
      const chText = originalBuffer.numberOfChannels === 1
        ? tr('', '单声道', 'Mono')
        : originalBuffer.numberOfChannels === 2
          ? tr('', '立体声', 'Stereo')
          : tr('', '{n} 声道', '{n} ch', { n: originalBuffer.numberOfChannels });
      const srKhz = (originalBuffer.sampleRate / 1000).toFixed(1);
      trackTechEl.textContent = tr(
        '',
        '时长 {dur} · {ch} · {sr} kHz',
        'Duration {dur} · {ch} · {sr} kHz',
        { dur: formatTime(originalBuffer.duration), ch: chText, sr: srKhz }
      );

      const pills = [];
      if (analysis?.bpm) {
        pills.push(`<span class="qmp-tp-pill bpm">⚡ ${escapeHtml(String(analysis.bpm))} BPM</span>`);
      } else {
        pills.push(`<span class="qmp-tp-pill">⚡ -- BPM</span>`);
      }
      if (analysis?.camelot) {
        const keyPart = analysis.key ? ` · ${escapeHtml(analysis.key)}` : '';
        pills.push(`<span class="qmp-tp-pill key">🎹 ${escapeHtml(analysis.camelot)}${keyPart}</span>`);
      } else {
        pills.push(`<span class="qmp-tp-pill">🎹 ${escapeHtml(tr('', '调性未检出', 'Key N/A'))}</span>`);
      }
      if (analysis?.energy) {
        pills.push(`<span class="qmp-tp-pill energy">🔥 E${escapeHtml(String(analysis.energy))}</span>`);
      }
      if (Array.isArray(analysis?.suggestedTags)) {
        for (const tag of analysis.suggestedTags.slice(0, 2)) {
          pills.push(`<span class="qmp-tp-pill tag">${escapeHtml(tag)}</span>`);
        }
      }
      analysisPillsEl.innerHTML = pills.join('');
    }

    function populateCamelotSelect() {
      const origCamelot = analysis?.camelot || null;
      if (!origCamelot) {
        camelotSelectEl.innerHTML = `<option value="0">${escapeHtml(tr('noKeyDetected', '未检测到调性，请使用半音滑块', 'Key not detected — use semitone slider'))}</option>`;
        camelotSelectEl.value = '0';
        camelotSelectEl.disabled = true;
        return;
      }

      const opts = getTransposeOptionsSafe(origCamelot, MIN_SEMITONES, MAX_SEMITONES);
      if (opts.length === 0) {
        camelotSelectEl.innerHTML = `<option value="0">${escapeHtml(tr('', '暂无可用调性选项', 'No key options available'))}</option>`;
        camelotSelectEl.disabled = true;
        return;
      }

      const origLabel = tr('originalKey', '原调', 'Orig');
      const semiUnit = tr('semitoneUnit', '半音', 'st');
      camelotSelectEl.innerHTML = opts.map((opt) => {
        const semiText = opt.semitones === 0 ? `${origLabel} 0` : `${formatSemitones(opt.semitones)} ${semiUnit}`;
        const text = `${opt.camelot}${opt.key ? ` · ${opt.key}` : ''} (${semiText})`;
        return `<option value="${opt.semitones}">${escapeHtml(text)}</option>`;
      }).join('');
      camelotSelectEl.value = String(semitones);
      camelotSelectEl.disabled = isBusy;
    }

    function updateTransposeReadout() {
      const origLabel = tr('originalKey', '原调', 'Orig');
      const semiUnit = tr('semitoneUnit', '半音', 'st');
      semiSliderEl.value = String(semitones);
      if (semitones === 0) {
        semiBadgeEl.textContent = `${origLabel} (0)`;
        semiBadgeEl.classList.remove('shifted');
      } else {
        semiBadgeEl.textContent = `${formatSemitones(semitones)} ${semiUnit}`;
        semiBadgeEl.classList.add('shifted');
      }

      if (analysis?.camelot) {
        camelotSelectEl.value = String(semitones);
      }

      modeWsolaEl.classList.toggle('active', preserveTempo);
      modeVarispeedEl.classList.toggle('active', !preserveTempo);
      modeVarispeedEl.classList.toggle('varispeed', !preserveTempo);

      const origCamelot = analysis?.camelot || null;
      const origKey = analysis?.key || '';
      const shifted = origCamelot ? transposeCamelotSafe(origCamelot, semitones) : null;
      const targetWord = tr('', '目标', 'Target');

      if (origCamelot && shifted) {
        const origText = origKey ? `${origCamelot} (${origKey})` : origCamelot;
        const targetText = shifted.key ? `${shifted.camelot} (${shifted.key})` : shifted.camelot;
        keyReadoutEl.innerHTML = `${escapeHtml(origLabel)} ${escapeHtml(origText)} → ${escapeHtml(targetWord)} <span class="qmp-tp-readout-target${semitones === 0 ? ' neutral' : ''}">${escapeHtml(targetText)}</span>`;
      } else {
        const shiftText = semitones === 0
          ? tr('', '保持原调 (0 半音)', 'Original Key (0 st)')
          : `${formatSemitones(semitones)} ${semiUnit}`;
        keyReadoutEl.innerHTML = `${escapeHtml(origLabel)} ${escapeHtml(tr('', '未检出', 'N/A'))} → <span class="qmp-tp-readout-target${semitones === 0 ? ' neutral' : ''}">${escapeHtml(shiftText)}</span>`;
      }

      const origBpm = analysis?.bpm || null;
      const origDur = originalBuffer ? originalBuffer.duration : 0;
      const keepSpeedWord = tr('', '保持原速', 'Tempo preserved');
      if (preserveTempo || semitones === 0) {
        if (origBpm) {
          bpmReadoutEl.innerHTML = `${formatBpmNumber(origBpm)} BPM → <span class="qmp-tp-readout-target neutral">${formatBpmNumber(origBpm)} BPM</span> (${escapeHtml(keepSpeedWord)} · ${formatTime(origDur)})`;
        } else {
          bpmReadoutEl.textContent = tr('', '保持原速 · 时长 {dur}', 'Tempo preserved · {dur}', { dur: formatTime(origDur) });
        }
      } else {
        const factor = Math.pow(2, semitones / 12);
        const newDur = origDur / factor;
        if (origBpm) {
          const newBpm = computeVarispeedBpm(origBpm, semitones);
          bpmReadoutEl.innerHTML = `${formatBpmNumber(origBpm)} BPM → <span class="qmp-tp-readout-target">${formatBpmNumber(newBpm)} BPM</span> (×${factor.toFixed(3)} · ${formatTime(newDur)})`;
        } else {
          bpmReadoutEl.innerHTML = `${escapeHtml(tr('', '变速', 'Varispeed'))} ×${factor.toFixed(3)} · <span class="qmp-tp-readout-target">${formatTime(origDur)} → ${formatTime(newDur)}</span>`;
        }
      }

      const outName = buildExportFilename(fileStem, semitones, shifted ? shifted.camelot : null);
      exportFilenameEl.textContent = originalBuffer
        ? tr('exportFileLabel', '导出文件：{name}', 'Output: {name}', { name: outName })
        : '';

      updateActionButtons();
      updatePlayerUI();
    }

    function refreshLanguage(langOverride) {
      if (disposed) return;
      if (langOverride === 'zh' || langOverride === 'en') {
        currentLang = langOverride;
        if (global.QmpI18n && typeof global.QmpI18n.setLang === 'function') {
          global.QmpI18n.setLang(currentLang);
        }
      } else if (global.QmpI18n && typeof global.QmpI18n.getLang === 'function') {
        currentLang = global.QmpI18n.getLang();
      }

      if (titleEl) titleEl.textContent = `🎹 ${tr('transposerTitle', '音频转调台', 'Audio Transposer')}`;
      if (subtitleEl) subtitleEl.textContent = tr('transposerSub', '本地文件转调 & 导出 WAV', 'Local Pitch Shift & WAV Export');
      if (localBadgeEl) localBadgeEl.textContent = tr('localOnlyBadge', '100% 本地处理 · 零上传', '100% Local · No Upload');

      dropzoneEl.setAttribute('aria-label', tr('', '选择或拖拽本地音频文件', 'Drop or choose a local audio file'));
      if (originalBuffer && fileName) {
        dropMainEl.textContent = tr('loadedAudio', '已加载：{name}', 'Loaded: {name}', { name: fileName });
        pickBtnEl.textContent = `📂 ${tr('changeAudioBtn', '更换音频', 'Change Audio')}`;
      } else {
        dropMainEl.textContent = tr('dropAudioTitle', '拖拽本地音频文件到此处，或点击选择', 'Drop a local audio file here, or click to browse');
        pickBtnEl.textContent = `📂 ${tr('pickAudioBtn', '选择音频文件', 'Choose Audio File')}`;
      }
      if (dropSubEl) {
        dropSubEl.textContent = tr('dropAudioSub', '支持 MP3 / WAV / FLAC / M4A / AIFF / OGG · 浏览器内纯本地 DSP 解码转调', 'MP3 / WAV / FLAC / M4A / AIFF / OGG · 100% local in-browser DSP');
      }
      if (expandBtnEl) {
        expandBtnEl.textContent = `⛶ ${tr('openInWorkbench', '在大窗口打开转调台（推荐，避免文件窗关闭弹窗）', 'Open in Workbench (recommended so file picker stays open)')}`;
      }

      if (semiLabelEl) semiLabelEl.textContent = tr('semitoneControlLabel', '半音转调控制 (-6 ~ +6)', 'Semitone Shift (-6 to +6)');
      semiDownEl.title = tr('', '降 1 半音', 'Down 1 semitone');
      semiUpEl.title = tr('', '升 1 半音', 'Up 1 semitone');
      semiResetEl.textContent = `0 ${tr('reset', '复位', 'Reset')}`;

      if (targetKeyLabelEl) targetKeyLabelEl.textContent = tr('targetKeyLabel', '目标调性', 'Target Key');
      if (modeWsolaTitleEl) modeWsolaTitleEl.textContent = tr('preserveTempoMode', '保速转调（WSOLA）', 'Preserve Tempo (WSOLA)');
      if (modeWsolaSubEl) modeWsolaSubEl.textContent = tr('preserveTempoSub', '保持原 BPM 与时长', 'Keep original BPM & length');
      if (modeVariTitleEl) modeVariTitleEl.textContent = tr('varispeedMode', '变速转调（Varispeed）', 'Varispeed (Vinyl)');
      if (modeVariSubEl) modeVariSubEl.textContent = tr('varispeedSub', '黑胶手感 · 无伪影', 'Vinyl feel · zero artifacts');

      if (keyShiftLabelEl) keyShiftLabelEl.textContent = tr('keyChangeLabel', '调性变化', 'Key Change');
      if (bpmShiftLabelEl) bpmShiftLabelEl.textContent = tr('tempoDurationLabel', '速度 / 时长', 'BPM / Duration');

      jumpBackEl.title = tr('skipBack', '快退 10 秒', 'Back 10s', { n: 10 });
      jumpFwdEl.title = tr('skipFwd', '快进 10 秒', 'Fwd 10s', { n: 10 });
      volSliderEl.setAttribute('aria-label', tr('', '试听音量', 'Audition volume'));
      seekSliderEl.setAttribute('aria-label', tr('', '试听进度', 'Audition seek'));
      if (waveformEl) {
        waveformEl.title = tr('', '点击波形跳转试听位置', 'Click waveform to seek');
      }

      if (isExporting) {
        exportBtnEl.textContent = `⏳ ${tr('renderingWav', '正在渲染转调 WAV…', 'Rendering WAV…')}`;
      } else {
        exportBtnEl.textContent = `💾 ${tr('exportWavBtn', '导出转调音频 (.wav)', 'Export Transposed (.wav)')}`;
      }

      if (originalBuffer) {
        renderAnalysisHeader();
        populateCamelotSelect();
        updateTransposeReadout();
      } else {
        populateCamelotSelect();
        updatePlayerUI();
      }

      if (lastStatusSpec && typeof lastStatusSpec.render === 'function') {
        statusEl.textContent = lastStatusSpec.render();
      }
    }

    function applyTransposeParams(nextSemitones, nextPreserveTempo) {
      const clamped = clampSemitones(nextSemitones);
      const nextKeep = Boolean(nextPreserveTempo);
      if (clamped === semitones && nextKeep === preserveTempo) return;

      // Preserve relative timeline ratio if user switches key/mode mid-audition
      const prevDur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
      const prevTime = getCurrentPlaybackTime();
      const progressRatio = prevDur > 0 ? Math.max(0, Math.min(1, prevTime / prevDur)) : 0;

      if (isPlaying) {
        stopSourceOnly();
      }
      activeBuffer = null;

      semitones = clamped;
      preserveTempo = nextKeep;

      const nextDur = getExpectedDuration();
      playOffset = progressRatio * nextDur;

      updateTransposeReadout();
    }

    async function loadFile(file) {
      if (!file || disposed) return false;
      const myLoad = ++loadToken;
      stopAndResetPlayback();
      renderCache.clear();

      isBusy = true;
      updateActionButtons();
      setStatus(tr('decodingFile', '正在解码并分析「{name}」…', 'Decoding & analyzing "{name}"…', { name: file.name }), 'info');

      try {
        await nextFrame();
        if (disposed || myLoad !== loadToken) return false;

        const arrayBuf = await file.arrayBuffer();
        if (disposed || myLoad !== loadToken) return false;

        const ctx = ensureAudioContext();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        if (disposed || myLoad !== loadToken) return false;

        fileName = file.name || 'local-audio';
        fileStem = extractFileStem(fileName);
        originalBuffer = decoded;
        semitones = 0;
        preserveTempo = true;
        playOffset = 0;
        activeBuffer = decoded;

        let detected = null;
        if (global.QmpAudioAnalyzer && typeof global.QmpAudioAnalyzer.analyzeAudioBuffer === 'function') {
          try {
            detected = global.QmpAudioAnalyzer.analyzeAudioBuffer(decoded, { title: fileStem });
          } catch (_) {
            detected = null;
          }
        }
        if (disposed || myLoad !== loadToken) return false;

        waveformData = ensureWaveformData(decoded, detected);
        if (detected && waveformData && !detected.waveform) {
          detected = { ...detected, waveform: waveformData.waveform, waveformLow: waveformData.waveformLow };
        }
        analysis = detected;

        dropzoneEl.classList.add('compact');
        dropMainEl.textContent = tr('loadedAudio', '已加载：{name}', 'Loaded: {name}', { name: fileName });
        pickBtnEl.textContent = `📂 ${tr('changeAudioBtn', '更换音频', 'Change Audio')}`;
        workspaceEl.classList.add('visible');

        renderAnalysisHeader();
        populateCamelotSelect();
        renderWaveformBar(0);
        isBusy = false;
        updateTransposeReadout();
        setStatus('');
        return true;
      } catch (err) {
        isBusy = false;
        if (!disposed && myLoad === loadToken) {
          updateActionButtons();
          const detail = err?.message || tr('', '格式不支持或文件损坏', 'Unsupported format or corrupted file');
          setStatus(tr('', '无法解码该音频文件：{error}', 'Failed to decode audio file: {error}', { error: detail }), 'error');
        }
        return false;
      }
    }

    async function handleExportWav() {
      if (!originalBuffer || isBusy || disposed) return;

      const shifter = global.QmpPitchShifter;
      if (!shifter || typeof shifter.encodeWavBlob !== 'function') {
        setStatus(tr('', '导出失败：WAV 编码器 (pitch-shifter.js) 未加载', 'Export failed: WAV encoder (pitch-shifter.js) not loaded'), 'error');
        return;
      }

      isBusy = true;
      isExporting = true;
      exportBtnEl.textContent = `⏳ ${tr('renderingWav', '正在渲染转调 WAV…', 'Rendering WAV…')}`;
      updateActionButtons();

      try {
        setStatus(tr('', '正在渲染转调 WAV…（纯本地处理，请稍候）', 'Rendering transposed WAV locally… please wait'), 'info');
        await nextFrame();
        if (disposed) return;

        const transposed = await getOrRenderTransposedBuffer(semitones, preserveTempo, '');
        if (!transposed || disposed) return;

        await nextFrame();
        const wavBlob = shifter.encodeWavBlob(transposed);
        const shifted = analysis?.camelot ? transposeCamelotSafe(analysis.camelot, semitones) : null;
        const outFilename = buildExportFilename(fileStem, semitones, shifted ? shifted.camelot : null);

        const url = URL.createObjectURL(wavBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = outFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);

        const sizeMb = (wavBlob.size / (1024 * 1024)).toFixed(1);
        const renderExportDone = () => `✓ ${tr('exportedToast', '已导出 {name} ({size} MB)', 'Exported {name} ({size} MB)', { name: outFilename, size: sizeMb })}`;
        setStatus(renderExportDone(), 'success', { render: renderExportDone });
      } catch (err) {
        if (!disposed) {
          setStatus(tr('', '导出 WAV 失败：{error}', 'WAV export failed: {error}', { error: err?.message || err }), 'error');
        }
      } finally {
        isBusy = false;
        isExporting = false;
        if (!disposed) {
          exportBtnEl.textContent = `💾 ${tr('exportWavBtn', '导出转调音频 (.wav)', 'Export Transposed (.wav)')}`;
          updateActionButtons();
          updatePlayerUI();
        }
      }
    }

    // Event wiring
    const onPickClick = (e) => {
      e.stopPropagation();
      if (isBusy) return;
      fileInputEl.value = '';
      fileInputEl.click();
    };
    const onFileInputClick = (e) => {
      e.stopPropagation();
    };
    const onDropzoneClick = (e) => {
      if (isBusy || e.target === fileInputEl) return;
      fileInputEl.value = '';
      fileInputEl.click();
    };
    const onDropzoneKeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onDropzoneClick();
      }
    };
    const onDragEnter = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzoneEl.classList.add('dragover');
    };
    const onDragOver = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzoneEl.classList.add('dragover');
    };
    const onDragLeave = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!dropzoneEl.contains(e.relatedTarget)) {
        dropzoneEl.classList.remove('dragover');
      }
    };
    const onDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzoneEl.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        loadFile(file);
      }
    };
    const onFileChange = () => {
      const file = fileInputEl.files?.[0];
      if (file) {
        loadFile(file);
      }
    };

    pickBtnEl.addEventListener('click', onPickClick);
    fileInputEl.addEventListener('click', onFileInputClick);
    dropzoneEl.addEventListener('click', onDropzoneClick);
    dropzoneEl.addEventListener('keydown', onDropzoneKeydown);
    dropzoneEl.addEventListener('dragenter', onDragEnter);
    dropzoneEl.addEventListener('dragover', onDragOver);
    dropzoneEl.addEventListener('dragleave', onDragLeave);
    dropzoneEl.addEventListener('drop', onDrop);
    fileInputEl.addEventListener('change', onFileChange);

    if (expandBtnEl) {
      expandBtnEl.addEventListener('click', openFullViewTransposer);
    }

    semiDownEl.addEventListener('click', () => applyTransposeParams(semitones - 1, preserveTempo));
    semiUpEl.addEventListener('click', () => applyTransposeParams(semitones + 1, preserveTempo));
    semiResetEl.addEventListener('click', () => applyTransposeParams(0, preserveTempo));
    semiSliderEl.addEventListener('input', () => {
      applyTransposeParams(Number(semiSliderEl.value), preserveTempo);
    });
    camelotSelectEl.addEventListener('change', () => {
      applyTransposeParams(Number(camelotSelectEl.value), preserveTempo);
    });
    modeWsolaEl.addEventListener('click', () => applyTransposeParams(semitones, true));
    modeVarispeedEl.addEventListener('click', () => applyTransposeParams(semitones, false));

    playBtnEl.addEventListener('click', () => {
      if (!originalBuffer || isBusy) return;
      if (isPlaying) {
        pausePlayback();
      } else {
        startPlaybackAt(playOffset);
      }
    });

    jumpBackEl.addEventListener('click', () => {
      if (!originalBuffer || isBusy) return;
      const target = Math.max(0, getCurrentPlaybackTime() - 10);
      if (isPlaying) {
        startPlaybackAt(target);
      } else {
        playOffset = target;
        updatePlayerUI();
      }
    });

    jumpFwdEl.addEventListener('click', () => {
      if (!originalBuffer || isBusy) return;
      const dur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
      const target = Math.min(Math.max(0, dur - 0.1), getCurrentPlaybackTime() + 10);
      if (isPlaying) {
        startPlaybackAt(target);
      } else {
        playOffset = target;
        updatePlayerUI();
      }
    });

    volSliderEl.addEventListener('input', () => {
      volume = Math.max(0, Math.min(1, Number(volSliderEl.value) / 100));
      if (gainNode && audioCtx) {
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
      }
    });

    seekSliderEl.addEventListener('pointerdown', () => {
      isSeeking = true;
    });
    const endSeekGesture = () => {
      if (isSeeking) {
        isSeeking = false;
        updatePlayerUI();
      }
    };
    seekSliderEl.addEventListener('pointerup', endSeekGesture);
    seekSliderEl.addEventListener('pointercancel', endSeekGesture);
    seekSliderEl.addEventListener('blur', endSeekGesture);
    seekSliderEl.addEventListener('input', () => {
      const dur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
      const target = (Number(seekSliderEl.value) / 1000) * dur;
      if (!isPlaying) {
        playOffset = target;
      }
      timeLabelEl.textContent = `${formatTime(target)} / ${formatTime(dur)}`;
    });
    seekSliderEl.addEventListener('change', () => {
      const dur = activeBuffer ? activeBuffer.duration : getExpectedDuration();
      const target = (Number(seekSliderEl.value) / 1000) * dur;
      isSeeking = false;
      if (isPlaying) {
        startPlaybackAt(target);
      } else {
        playOffset = target;
        updatePlayerUI();
      }
    });

    exportBtnEl.addEventListener('click', handleExportWav);

    const onPageHide = () => {
      stopSourceOnly();
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', onPageHide);
    }

    const onStorageChanged = (changes, area) => {
      if (area === 'sync' && changes && changes.language) {
        refreshLanguage(changes.language.newValue);
      }
    };
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged?.addListener) {
      chrome.storage.onChanged.addListener(onStorageChanged);
    }
    if (typeof chrome !== 'undefined' && chrome.storage?.sync?.get) {
      try {
        chrome.storage.sync.get({ language: currentLang }, (stored) => {
          if (disposed || chrome.runtime?.lastError) return;
          if (stored && stored.language) {
            refreshLanguage(stored.language);
          }
        });
      } catch (_) {}
    }

    // Apply initial language immediately on mount
    refreshLanguage();

    function unmount() {
      if (disposed) return;
      disposed = true;
      loadToken++;
      stopSourceOnly();
      renderCache.clear();
      originalBuffer = null;
      activeBuffer = null;
      waveformData = null;
      waveformEl = null;
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('pagehide', onPageHide);
      }
      if (typeof chrome !== 'undefined' && chrome.storage?.onChanged?.removeListener) {
        try {
          chrome.storage.onChanged.removeListener(onStorageChanged);
        } catch (_) {}
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
      audioCtx = null;
      gainNode = null;
      if (containerEl.__qmpTransposerCleanup === unmount) {
        delete containerEl.__qmpTransposerCleanup;
      }
    }

    containerEl.__qmpTransposerCleanup = unmount;

    return {
      unmount,
      destroy: unmount,
      loadFile,
      refreshLanguage,
      getState: () => ({
        fileName,
        fileStem,
        semitones,
        preserveTempo,
        isPlaying,
        isBusy,
        analysis,
        language: getCurrentLang()
      })
    };
  }

  global.QmpTransposerUI = {
    mount,
    formatTime,
    formatSemitones,
    computeVarispeedBpm,
    buildExportFilename,
    extractFileStem
  };
})(typeof window !== 'undefined' ? window : globalThis);
