// Reusable Interactive DJ Waveform UI component (Rekordbox / SoundCloud-inspired)
// Pure inline SVG + self-contained inline styling for both Shadow DOM and standard DOM.
(function (global) {
  const VIEWBOX_WIDTH = 240;
  const BASS_THRESHOLD = 58;

  const COLORS = {
    playedBass: '#38bdf8',
    playedHigh: '#818cf8',
    unplayedBass: 'rgba(56, 189, 248, 0.32)',
    unplayedHigh: 'rgba(148, 163, 184, 0.28)',
    playhead: 'rgba(248, 250, 252, 0.94)'
  };

  function clamp(value, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function fmtNum(n) {
    return Number(n.toFixed(2)).toString();
  }

  function escapeXmlAttr(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getBarFill(lowVal, isPlayed) {
    const isBass = Number(lowVal) >= BASS_THRESHOLD;
    if (isPlayed) {
      return isBass ? COLORS.playedBass : COLORS.playedHigh;
    }
    return isBass ? COLORS.unplayedBass : COLORS.unplayedHigh;
  }

  function resolveWrapper(el) {
    if (!el) return null;
    if (el.classList && el.classList.contains('qmp-wf-wrap')) return el;
    if (typeof el.querySelector === 'function') {
      return el.querySelector('.qmp-wf-wrap') || el;
    }
    return el;
  }

  /**
   * Render an interactive mirrored DJ waveform strip as strict inline SVG/HTML.
   * @param {number[]} waveform - Array of peak amplitudes in [0..100] (typically 48 bars)
   * @param {number[]} [waveformLow] - Array of low-end bass dominance in [0..100]
   * @param {number} [progressRatio=0] - Current playback progress in [0..1]
   * @param {object} [options] - { compact, height, id, trackId, interactive, title }
   * @returns {string} HTML string
   */
  function renderWaveformHtml(waveform, waveformLow, progressRatio = 0, options = {}) {
    if (!Array.isArray(waveform) || waveform.length === 0) {
      return '';
    }

    const opts = options && typeof options === 'object' ? options : {};
    const compact = Boolean(opts.compact);
    const hasExplicitHeight =
      opts.height !== undefined &&
      opts.height !== null &&
      Number.isFinite(Number(opts.height)) &&
      Number(opts.height) > 0;
    const height = hasExplicitHeight ? Math.round(Number(opts.height)) : (compact ? 22 : 34);
    const id = typeof opts.id === 'string' ? opts.id.trim() : '';
    const trackId = opts.trackId !== undefined && opts.trackId !== null ? String(opts.trackId) : '';
    const interactive = opts.interactive !== false;
    const title = typeof opts.title === 'string' ? opts.title : '';

    const ratio = clamp(progressRatio, 0, 1);
    const count = waveform.length;
    const slotWidth = VIEWBOX_WIDTH / count;
    const barWidth = Math.max(1, slotWidth * (compact ? 0.62 : 0.66));
    const xPad = (slotWidth - barWidth) / 2;
    const rx = Math.min(barWidth / 2, 1.4);

    const padY = compact ? 1.5 : 2;
    const maxBarH = Math.max(4, height - padY * 2);
    const minActiveH = compact ? 2.2 : 2.8;
    const silentH = compact ? 1.4 : 1.8;

    const hasLow = Array.isArray(waveformLow) && waveformLow.length > 0;
    const rects = new Array(count);

    for (let i = 0; i < count; i++) {
      const peakVal = clamp(waveform[i], 0, 100);
      const lowVal = hasLow ? Math.round(clamp(waveformLow[i], 0, 100)) : 0;
      const barCenter = (i + 0.5) / count;
      const isPlayed = ratio > 0 && barCenter <= ratio;

      const barH = peakVal > 0 ? Math.max(minActiveH, (peakVal / 100) * maxBarH) : silentH;
      const x = i * slotWidth + xPad;
      const y = (height - barH) / 2;
      const fill = getBarFill(lowVal, isPlayed);

      rects[i] =
        `<rect class="qmp-wf-bar" x="${fmtNum(x)}" y="${fmtNum(y)}" width="${fmtNum(barWidth)}" height="${fmtNum(barH)}" rx="${fmtNum(rx)}" ry="${fmtNum(rx)}" fill="${fill}" data-low="${lowVal}" data-pos="${barCenter.toFixed(4)}" />`;
    }

    const playheadX = fmtNum(ratio * VIEWBOX_WIDTH);
    const playheadStrokeWidth = compact ? '1.5' : '1.8';
    const playheadOpacity = ratio > 0 ? '1' : '0';

    const classNames = [
      'qmp-wf-wrap',
      compact ? 'qmp-wf-compact' : 'qmp-wf-hero',
      interactive ? 'qmp-wf-interactive' : 'qmp-wf-static'
    ].join(' ');

    const wrapStyle = [
      'position:relative',
      'display:flex',
      'align-items:center',
      'width:100%',
      `height:${height}px`,
      'box-sizing:border-box',
      `border-radius:${compact ? 5 : 7}px`,
      `background:${compact ? 'rgba(15, 23, 42, 0.42)' : 'rgba(15, 23, 42, 0.58)'}`,
      'border:1px solid rgba(148, 163, 184, 0.14)',
      `padding:2px ${compact ? 4 : 6}px`,
      'overflow:hidden',
      'user-select:none',
      '-webkit-user-select:none',
      interactive ? 'cursor:pointer' : 'cursor:default'
    ].join(';');

    const attrs = [`class="${classNames}"`];
    if (id) attrs.push(`id="${escapeXmlAttr(id)}"`);
    attrs.push(`data-wf-track="${escapeXmlAttr(trackId)}"`);
    attrs.push(`data-wf-progress="${ratio.toFixed(4)}"`);
    attrs.push(`data-wf-interactive="${interactive ? 'true' : 'false'}"`);
    if (title) attrs.push(`title="${escapeXmlAttr(title)}"`);
    if (interactive) {
      attrs.push('role="slider"');
      attrs.push('aria-valuemin="0"');
      attrs.push('aria-valuemax="100"');
      attrs.push(`aria-valuenow="${Math.round(ratio * 100)}"`);
    }
    attrs.push(`style="${wrapStyle}"`);

    const svgStyle = 'display:block;width:100%;height:100%;overflow:visible;pointer-events:none;';
    const playheadLine = `<line class="qmp-wf-playhead" x1="${playheadX}" y1="0" x2="${playheadX}" y2="${height}" stroke="${COLORS.playhead}" stroke-width="${playheadStrokeWidth}" stroke-linecap="round" opacity="${playheadOpacity}" />`;

    return `<div ${attrs.join(' ')}><svg class="qmp-wf-svg" viewBox="0 0 ${VIEWBOX_WIDTH} ${height}" preserveAspectRatio="none" style="${svgStyle}">${rects.join('')}${playheadLine}</svg></div>`;
  }

  /**
   * Fast DOM-only update for playback progress (no innerHTML re-render).
   * @param {Element} wrapperEl - The `.qmp-wf-wrap` element (or parent container)
   * @param {number} progressRatio - Playback progress in [0..1]
   */
  function updateWaveformProgress(wrapperEl, progressRatio) {
    const root = resolveWrapper(wrapperEl);
    if (!root) return;

    const ratio = clamp(progressRatio, 0, 1);
    if (typeof root.setAttribute === 'function') {
      root.setAttribute('data-wf-progress', ratio.toFixed(4));
      if (typeof root.hasAttribute === 'function' && root.hasAttribute('aria-valuenow')) {
        root.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      }
    }

    if (typeof root.querySelectorAll === 'function') {
      const bars = root.querySelectorAll('.qmp-wf-bar');
      for (let i = 0; i < bars.length; i++) {
        const bar = bars[i];
        const pos = parseFloat(bar.getAttribute('data-pos') || '0');
        const low = parseFloat(bar.getAttribute('data-low') || '0');
        const isPlayed = ratio > 0 && pos <= ratio;
        const nextFill = getBarFill(low, isPlayed);
        if (bar.getAttribute('fill') !== nextFill) {
          bar.setAttribute('fill', nextFill);
        }
      }
    }

    if (typeof root.querySelector === 'function') {
      const playhead = root.querySelector('.qmp-wf-playhead');
      if (playhead) {
        const x = fmtNum(ratio * VIEWBOX_WIDTH);
        playhead.setAttribute('x1', x);
        playhead.setAttribute('x2', x);
        playhead.setAttribute('opacity', ratio > 0 ? '1' : '0');
      }
    }
  }

  /**
   * Bind click-to-seek on a rendered waveform element.
   * @param {Element} wrapperEl - The `.qmp-wf-wrap` element (or parent container)
   * @param {(ratio: number) => void} onSeekRatio - Callback invoked with clamped [0..1] ratio
   * @returns {() => void} Cleanup function to unbind listener
   */
  function bindWaveformSeek(wrapperEl, onSeekRatio) {
    const root = resolveWrapper(wrapperEl);
    if (!root || typeof root.addEventListener !== 'function' || typeof onSeekRatio !== 'function') {
      return () => {};
    }

    if (typeof root.__qmpWfUnbind === 'function') {
      root.__qmpWfUnbind();
    }

    const handleClick = (e) => {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation();
      }
      const target =
        (typeof root.querySelector === 'function' && root.querySelector('svg.qmp-wf-svg')) || root;
      const rect = typeof target.getBoundingClientRect === 'function' ? target.getBoundingClientRect() : null;
      if (!rect || !Number.isFinite(rect.width) || rect.width <= 0) return;

      const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      updateWaveformProgress(root, ratio);
      onSeekRatio(ratio);
    };

    root.addEventListener('click', handleClick);

    const unbind = () => {
      if (typeof root.removeEventListener === 'function') {
        root.removeEventListener('click', handleClick);
      }
      if (root.__qmpWfUnbind === unbind) {
        delete root.__qmpWfUnbind;
      }
    };
    root.__qmpWfUnbind = unbind;
    return unbind;
  }

  global.QmpWaveformUI = {
    renderWaveformHtml,
    updateWaveformProgress,
    bindWaveformSeek
  };
})(typeof window !== 'undefined' ? window : globalThis);
