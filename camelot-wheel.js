// Interactive 12-Hour x 2-Ring SVG Camelot Wheel for DJ Harmonic Browsing
(function (global) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEWBOX_SIZE = 280;
  const CENTER = VIEWBOX_SIZE / 2; // 140
  const OUTER_R_OUT = 132;
  const OUTER_R_IN = 90;
  const INNER_R_OUT = 88;
  const INNER_R_IN = 48;
  const HUB_R = 44;
  const SECTOR_GAP_DEG = 0.7;

  // 12-hue Camelot palette tuned for dark #111319 UI
  const HOUR_COLORS = {
    1: '#2dd4bf',
    2: '#34d399',
    3: '#84cc16',
    4: '#eab308',
    5: '#f59e0b',
    6: '#f97316',
    7: '#fb7185',
    8: '#ec4899',
    9: '#c084fc',
    10: '#818cf8',
    11: '#38bdf8',
    12: '#22d3ee'
  };

  // Musical keys aligned with audio-analyzer.js
  const KEY_NAMES = {
    '1A': 'G# min', '1B': 'B maj',
    '2A': 'D# min', '2B': 'F# maj',
    '3A': 'A# min', '3B': 'C# maj',
    '4A': 'F min',  '4B': 'G# maj',
    '5A': 'C min',  '5B': 'D# maj',
    '6A': 'G min',  '6B': 'A# maj',
    '7A': 'D min',  '7B': 'F maj',
    '8A': 'A min',  '8B': 'C maj',
    '9A': 'E min',  '9B': 'G maj',
    '10A': 'B min', '10B': 'D maj',
    '11A': 'F# min','11B': 'A maj',
    '12A': 'C# min','12B': 'E maj'
  };

  const CAMELOT_KEYS = {};
  for (let h = 1; h <= 12; h++) {
    for (const letter of ['A', 'B']) {
      const code = `${h}${letter}`;
      CAMELOT_KEYS[code] = {
        code,
        num: h,
        letter,
        mode: letter === 'A' ? 'min' : 'maj',
        keyName: KEY_NAMES[code],
        color: HOUR_COLORS[h]
      };
    }
  }

  function parseCode(code) {
    const m = String(code || '').trim().toUpperCase().match(/^(1[0-2]|[1-9])([AB])$/);
    if (!m) return null;
    return {
      num: Number(m[1]),
      letter: m[2],
      raw: `${m[1]}${m[2]}`
    };
  }

  function compareKeysFallback(refCode, candCode) {
    const ref = parseCode(refCode);
    const cand = parseCode(candCode);
    if (!ref || !cand) {
      return {
        compatible: false,
        tier: 'unknown',
        score: -10,
        label: '缺少调性',
        shortLabel: '未分析',
        arrow: ''
      };
    }

    const diff = (cand.num - ref.num + 12) % 12;
    const sameLetter = cand.letter === ref.letter;
    const arrow = `${ref.raw}→${cand.raw}`;

    if (diff === 0 && sameLetter) {
      return { compatible: true, tier: 'perfect', score: 100, label: '同调完美匹配', shortLabel: '同调', arrow };
    }
    if (diff === 0 && !sameLetter) {
      return { compatible: true, tier: 'perfect', score: 95, label: '关系大小调切换', shortLabel: '大小调', arrow };
    }
    if (diff === 1 && sameLetter) {
      return { compatible: true, tier: 'harmonic', score: 92, label: '升能平滑过渡 (+1)', shortLabel: '升能 +1', arrow };
    }
    if (diff === 11 && sameLetter) {
      return { compatible: true, tier: 'harmonic', score: 90, label: '降能平滑过渡 (-1)', shortLabel: '降能 -1', arrow };
    }
    if (diff === 2 && sameLetter) {
      return { compatible: true, tier: 'boost', score: 78, label: '双步提能 (+2)', shortLabel: '提能 +2', arrow };
    }
    if ((diff === 1 || diff === 11) && !sameLetter) {
      return { compatible: true, tier: 'boost', score: 74, label: '氛围斜切 (A↔B)', shortLabel: '氛围斜切', arrow };
    }

    return { compatible: false, tier: 'clash', score: 0, label: '调性跨度较大', shortLabel: '调性冲突', arrow };
  }

  function compareCamelotKeys(refCode, candCode) {
    if (global.QmpDjHarmony && typeof global.QmpDjHarmony.compareKeys === 'function') {
      return global.QmpDjHarmony.compareKeys(refCode, candCode);
    }
    return compareKeysFallback(refCode, candCode);
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: Number((cx + r * Math.cos(rad)).toFixed(2)),
      y: Number((cy + r * Math.sin(rad)).toFixed(2))
    };
  }

  function buildSectorPath(cx, cy, rInner, rOuter, startDeg, endDeg) {
    const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
    const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
    const p3 = polarToCartesian(cx, cy, rInner, endDeg);
    const p4 = polarToCartesian(cx, cy, rInner, startDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;

    return [
      `M ${p1.x} ${p1.y}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
      `L ${p3.x} ${p3.y}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
      'Z'
    ].join(' ');
  }

  function countTracksByCamelot(tracks) {
    const counts = {};
    for (const code of Object.keys(CAMELOT_KEYS)) {
      counts[code] = 0;
    }
    const list = Array.isArray(tracks) ? tracks : [];
    let totalAnalyzed = 0;

    for (const t of list) {
      const parsed = parseCode(t?.analysis?.camelot);
      if (parsed) {
        counts[parsed.raw] = (counts[parsed.raw] || 0) + 1;
        totalAnalyzed += 1;
      }
    }

    return {
      counts,
      totalAnalyzed,
      totalTracks: list.length
    };
  }

  function getWheelSectors(tracks, selectedKey = null) {
    const { counts } = countTracksByCamelot(tracks);
    const parsedSel = parseCode(selectedKey);
    const normSelected = parsedSel ? parsedSel.raw : null;
    const sectors = [];

    // Order: hours 12, 1, 2, ..., 11; rings outer (B) then inner (A)
    const hours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

    for (const h of hours) {
      const midDeg = (h % 12) * 30 - 90;
      const startDeg = midDeg - 15 + SECTOR_GAP_DEG;
      const endDeg = midDeg + 15 - SECTOR_GAP_DEG;

      for (const letter of ['B', 'A']) {
        const code = `${h}${letter}`;
        const meta = CAMELOT_KEYS[code];
        const isOuter = letter === 'B';
        const rInner = isOuter ? OUTER_R_IN : INNER_R_IN;
        const rOuter = isOuter ? OUTER_R_OUT : INNER_R_OUT;
        const rMid = (rInner + rOuter) / 2;

        const count = counts[code] || 0;
        const isSelected = normSelected === code;
        const relation = normSelected ? compareCamelotKeys(normSelected, code) : null;
        const tier = isSelected ? 'selected' : (relation ? relation.tier : 'idle');

        // Visual styling driven by count + harmonic tier
        let fillOpacity = count > 0 ? (isOuter ? 0.34 : 0.27) : (isOuter ? 0.12 : 0.09);
        let groupOpacity = count > 0 ? 1 : 0.62;
        let strokeColor = '#111319';
        let strokeWidth = 1.2;

        if (normSelected) {
          if (isSelected) {
            fillOpacity = 0.85;
            groupOpacity = 1;
            strokeColor = '#ffffff';
            strokeWidth = 2.2;
          } else if (tier === 'perfect') {
            fillOpacity = count > 0 ? 0.56 : 0.30;
            groupOpacity = 1;
            strokeColor = '#34d399';
            strokeWidth = 1.8;
          } else if (tier === 'harmonic') {
            fillOpacity = count > 0 ? 0.50 : 0.25;
            groupOpacity = 1;
            strokeColor = '#38bdf8';
            strokeWidth = 1.6;
          } else if (tier === 'boost') {
            fillOpacity = count > 0 ? 0.40 : 0.22;
            groupOpacity = 0.92;
            strokeColor = '#f59e0b';
            strokeWidth = 1.3;
          } else {
            // clash
            fillOpacity = count > 0 ? 0.24 : 0.10;
            groupOpacity = 0.22;
            strokeColor = '#111319';
            strokeWidth = 1.0;
          }
        }

        const labelPos = polarToCartesian(CENTER, CENTER, rMid, midDeg);
        const path = buildSectorPath(CENTER, CENTER, rInner, rOuter, startDeg, endDeg);

        let tooltip = `${code} · ${meta.keyName} — ${count} 首`;
        if (normSelected) {
          if (isSelected) {
            tooltip += ' · 当前选中（点击取消筛选）';
          } else if (relation) {
            tooltip += ` · ${relation.label} (${relation.arrow})`;
          }
        } else {
          tooltip += '（点击按此调性筛选）';
        }

        sectors.push({
          code,
          num: h,
          letter,
          keyName: meta.keyName,
          color: meta.color,
          count,
          isOuter,
          isSelected,
          tier,
          relation,
          path,
          labelPos,
          fillOpacity,
          groupOpacity,
          strokeColor,
          strokeWidth,
          tooltip
        });
      }
    }

    return sectors;
  }

  function escapeAttr(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildWheelSvgMarkup(options = {}) {
    const tracks = Array.isArray(options.tracks) ? options.tracks : [];
    const parsedSel = parseCode(options.selectedKey);
    const normSelected = parsedSel ? parsedSel.raw : null;
    const { counts, totalAnalyzed } = countTracksByCamelot(tracks);
    const sectors = getWheelSectors(tracks, normSelected);

    // Paint non-selected first, then compatible, then selected on top so bright strokes never clip
    const zRank = { clash: 0, idle: 1, boost: 2, harmonic: 3, perfect: 4, selected: 5 };
    const orderedSectors = sectors.slice().sort((a, b) => (zRank[a.tier] || 0) - (zRank[b.tier] || 0));

    const sectorMarkup = orderedSectors.map((s) => {
      const codeY = s.count > 0 ? s.labelPos.y - 3.5 : s.labelPos.y + 3.2;
      const countY = s.labelPos.y + 8.5;
      const textFill = s.isSelected
        ? '#ffffff'
        : (s.count > 0 || (normSelected && s.tier !== 'clash') ? '#f8fafc' : '#94a3b8');

      return `
        <g class="qmp-wheel-sector tier-${s.tier}${s.isSelected ? ' is-selected' : ''}"
           data-camelot="${s.code}"
           role="button"
           tabindex="0"
           aria-label="${escapeAttr(s.tooltip)}"
           style="opacity:${s.groupOpacity};"
           ${s.isSelected ? 'filter="url(#qmp-wheel-glow)"' : ''}>
          <title>${escapeAttr(s.tooltip)}</title>
          <path d="${s.path}"
                fill="${s.color}"
                fill-opacity="${s.fillOpacity}"
                stroke="${s.strokeColor}"
                stroke-width="${s.strokeWidth}"
                stroke-linejoin="round" />
          <text x="${s.labelPos.x}" y="${codeY.toFixed(2)}"
                text-anchor="middle"
                fill="${textFill}"
                font-size="${s.isOuter ? '10' : '9.5'}"
                font-weight="700"
                pointer-events="none">${s.code}</text>
          ${s.count > 0 ? `
          <text x="${s.labelPos.x}" y="${countY.toFixed(2)}"
                text-anchor="middle"
                fill="${s.isSelected ? '#ffffff' : '#e2e8f0'}"
                fill-opacity="${s.isSelected ? '0.96' : '0.88'}"
                font-size="8"
                font-weight="600"
                pointer-events="none">(${s.count})</text>
          ` : ''}
        </g>
      `;
    }).join('');

    const selMeta = normSelected ? CAMELOT_KEYS[normSelected] : null;
    const selCount = normSelected ? (counts[normSelected] || 0) : totalAnalyzed;
    const hubTitle = selMeta ? selMeta.code : 'Camelot';
    const hubSub = selMeta ? selMeta.keyName : '点击筛调';
    const hubFoot = selMeta ? `${selCount} 首 · 点击重置` : `${totalAnalyzed} 首已分析`;
    const hubAccent = selMeta ? selMeta.color : '#38bdf8';

    return `
      <svg class="qmp-camelot-svg" viewBox="0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}" xmlns="${SVG_NS}"
           style="display:block;width:100%;max-width:260px;height:auto;margin:0 auto;user-select:none;">
        <defs>
          <filter id="qmp-wheel-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.8" flood-color="#ffffff" flood-opacity="0.55" />
          </filter>
        </defs>
        <style>
          .qmp-camelot-svg .qmp-wheel-sector {
            cursor: pointer;
            transition: opacity 0.15s ease, filter 0.15s ease;
            outline: none;
          }
          .qmp-camelot-svg .qmp-wheel-sector:hover,
          .qmp-camelot-svg .qmp-wheel-sector:focus-visible {
            opacity: 1 !important;
            filter: brightness(1.18);
          }
          .qmp-camelot-svg .qmp-wheel-hub.clickable {
            cursor: pointer;
          }
          .qmp-camelot-svg .qmp-wheel-hub.clickable:hover circle {
            stroke: #ffffff;
          }
        </style>
        <circle cx="${CENTER}" cy="${CENTER}" r="${OUTER_R_OUT + 3}" fill="#141822" stroke="rgba(255,255,255,0.08)" stroke-width="1" />
        ${sectorMarkup}
        <g class="qmp-wheel-hub${normSelected ? ' clickable' : ''}"
           data-role="hub"
           ${normSelected ? 'role="button" tabindex="0" aria-label="清除调性筛选"' : ''}>
          <title>${normSelected ? '点击清除当前调性筛选' : `Camelot 谐波转盘（外圈大调 B / 内圈小调 A，共 ${totalAnalyzed} 首已分析）`}</title>
          <circle cx="${CENTER}" cy="${CENTER}" r="${HUB_R}"
                  fill="#111319"
                  stroke="${normSelected ? hubAccent : 'rgba(255,255,255,0.14)'}"
                  stroke-width="${normSelected ? '1.6' : '1'}" />
          <text x="${CENTER}" y="${CENTER - 9}"
                text-anchor="middle"
                fill="${normSelected ? hubAccent : '#f1f5f9'}"
                font-size="${normSelected ? '15' : '12.5'}"
                font-weight="800"
                pointer-events="none">${escapeAttr(hubTitle)}</text>
          <text x="${CENTER}" y="${CENTER + 6}"
                text-anchor="middle"
                fill="#cbd5e1"
                font-size="10"
                font-weight="600"
                pointer-events="none">${escapeAttr(hubSub)}</text>
          <text x="${CENTER}" y="${CENTER + 20}"
                text-anchor="middle"
                fill="#64748b"
                font-size="8.2"
                font-weight="500"
                pointer-events="none">${escapeAttr(hubFoot)}</text>
        </g>
      </svg>
    `.trim();
  }

  function renderWheel(containerEl, options = {}) {
    if (!containerEl || typeof containerEl !== 'object') return null;

    const parsedSel = parseCode(options.selectedKey);
    const normSelected = parsedSel ? parsedSel.raw : null;
    const onSelectKey = typeof options.onSelectKey === 'function' ? options.onSelectKey : null;

    containerEl.innerHTML = buildWheelSvgMarkup({
      tracks: options.tracks,
      selectedKey: normSelected
    });

    const svgEl = typeof containerEl.querySelector === 'function'
      ? containerEl.querySelector('.qmp-camelot-svg')
      : null;

    if (svgEl && onSelectKey) {
      const triggerSector = (code) => {
        if (!code) return;
        const next = code === normSelected ? null : code;
        onSelectKey(next);
      };

      svgEl.querySelectorAll('.qmp-wheel-sector').forEach((node) => {
        const code = node.getAttribute('data-camelot');
        node.addEventListener('click', () => triggerSector(code));
        node.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerSector(code);
          }
        });
      });

      const hub = svgEl.querySelector('.qmp-wheel-hub');
      if (hub && normSelected) {
        hub.addEventListener('click', () => onSelectKey(null));
        hub.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectKey(null);
          }
        });
      }
    }

    return svgEl;
  }

  global.QmpCamelotWheel = {
    CAMELOT_KEYS,
    HOUR_COLORS,
    KEY_NAMES,
    countTracksByCamelot,
    buildSectorPath,
    getWheelSectors,
    buildWheelSvgMarkup,
    renderWheel
  };
})(typeof window !== 'undefined' ? window : globalThis);
