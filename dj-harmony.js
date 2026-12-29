// DJ Harmonic Mixing & BPM Compatibility Engine (Camelot Wheel)
(function (global) {
  function parseCamelot(code) {
    const m = String(code || '').trim().toUpperCase().match(/^(1[0-2]|[1-9])([AB])$/);
    if (!m) return null;
    return {
      num: Number(m[1]),
      letter: m[2],
      raw: `${m[1]}${m[2]}`
    };
  }

  function wrapWheel(n) {
    return ((n - 1 + 12) % 12) + 1;
  }

  // All 24 Camelot wheel codes mapped to canonical musical key metadata
  const CAMELOT_TO_KEY = Object.freeze({
    '1A': Object.freeze({ root: 'G#', mode: 'minor', key: 'G# min' }),
    '1B': Object.freeze({ root: 'B', mode: 'major', key: 'B maj' }),
    '2A': Object.freeze({ root: 'D#', mode: 'minor', key: 'D# min' }),
    '2B': Object.freeze({ root: 'F#', mode: 'major', key: 'F# maj' }),
    '3A': Object.freeze({ root: 'A#', mode: 'minor', key: 'A# min' }),
    '3B': Object.freeze({ root: 'C#', mode: 'major', key: 'C# maj' }),
    '4A': Object.freeze({ root: 'F', mode: 'minor', key: 'F min' }),
    '4B': Object.freeze({ root: 'G#', mode: 'major', key: 'G# maj' }),
    '5A': Object.freeze({ root: 'C', mode: 'minor', key: 'C min' }),
    '5B': Object.freeze({ root: 'D#', mode: 'major', key: 'D# maj' }),
    '6A': Object.freeze({ root: 'G', mode: 'minor', key: 'G min' }),
    '6B': Object.freeze({ root: 'A#', mode: 'major', key: 'A# maj' }),
    '7A': Object.freeze({ root: 'D', mode: 'minor', key: 'D min' }),
    '7B': Object.freeze({ root: 'F', mode: 'major', key: 'F maj' }),
    '8A': Object.freeze({ root: 'A', mode: 'minor', key: 'A min' }),
    '8B': Object.freeze({ root: 'C', mode: 'major', key: 'C maj' }),
    '9A': Object.freeze({ root: 'E', mode: 'minor', key: 'E min' }),
    '9B': Object.freeze({ root: 'G', mode: 'major', key: 'G maj' }),
    '10A': Object.freeze({ root: 'B', mode: 'minor', key: 'B min' }),
    '10B': Object.freeze({ root: 'D', mode: 'major', key: 'D maj' }),
    '11A': Object.freeze({ root: 'F#', mode: 'minor', key: 'F# min' }),
    '11B': Object.freeze({ root: 'A', mode: 'major', key: 'A maj' }),
    '12A': Object.freeze({ root: 'C#', mode: 'minor', key: 'C# min' }),
    '12B': Object.freeze({ root: 'E', mode: 'major', key: 'E maj' })
  });

  // Circle-of-fifths transposition law: +1 semitone = +7 steps on Camelot wheel (mod 12)
  function transposeCamelot(camelotCode, semitones) {
    const parsed = parseCamelot(camelotCode);
    const semiNum = Number(semitones);
    if (!parsed || !Number.isFinite(semiNum)) return null;
    const roundedSemi = Math.round(semiNum);
    const wheelDelta = (((roundedSemi * 7) % 12) + 12) % 12;
    const nextNum = wrapWheel(parsed.num + wheelDelta);
    const camelot = `${nextNum}${parsed.letter}`;
    const meta = CAMELOT_TO_KEY[camelot];
    return {
      camelot,
      key: meta.key,
      root: meta.root,
      mode: meta.mode,
      semitones: roundedSemi
    };
  }

  // Shortest semitone shift in [-6, +6] between two same-mode Camelot codes (null if different mode or invalid)
  function semitonesBetweenCamelot(fromCamelot, toCamelot) {
    const from = parseCamelot(fromCamelot);
    const to = parseCamelot(toCamelot);
    if (!from || !to || from.letter !== to.letter) return null;
    const wheelDiff = (to.num - from.num + 12) % 12;
    // 7 is the modular inverse of 7 mod 12 (7 * 7 = 49 ≡ 1 mod 12)
    const rawSemi = (wheelDiff * 7) % 12;
    return rawSemi > 6 ? rawSemi - 12 : rawSemi;
  }

  function getTransposeOptions(camelotCode, minSemi = -6, maxSemi = 6) {
    const parsed = parseCamelot(camelotCode);
    if (!parsed) return [];
    const lo = Math.round(Number.isFinite(Number(minSemi)) ? Number(minSemi) : -6);
    const hi = Math.round(Number.isFinite(Number(maxSemi)) ? Number(maxSemi) : 6);
    const start = Math.min(lo, hi);
    const end = Math.max(lo, hi);
    const options = [];
    for (let s = start; s <= end; s++) {
      const t = transposeCamelot(parsed.raw, s);
      if (!t) continue;
      const semiText = s === 0 ? '原调' : `${s > 0 ? '+' : ''}${s} 半音`;
      options.push({
        semitones: s,
        label: `${t.camelot} · ${t.key} (${semiText})`,
        camelot: t.camelot,
        key: t.key
      });
    }
    return options;
  }

  function getCompatibleCodes(camelotCode) {
    const parsed = parseCamelot(camelotCode);
    if (!parsed) return null;
    const { num, letter } = parsed;
    const other = letter === 'A' ? 'B' : 'A';
    return {
      same: `${num}${letter}`,
      relative: `${num}${other}`,
      plusOne: `${wrapWheel(num + 1)}${letter}`,
      minusOne: `${wrapWheel(num - 1)}${letter}`,
      energyBoost: `${wrapWheel(num + 2)}${letter}`,
      diagonal: [`${wrapWheel(num + 1)}${other}`, `${wrapWheel(num - 1)}${other}`]
    };
  }

  function compareKeys(refCamelot, candCamelot) {
    const ref = parseCamelot(refCamelot);
    const cand = parseCamelot(candCamelot);
    if (!ref || !cand) {
      return {
        code: 'unknown',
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
      return {
        code: 'same',
        compatible: true,
        tier: 'perfect',
        score: 100,
        label: '同调完美匹配',
        shortLabel: '同调',
        arrow
      };
    }
    if (diff === 0 && !sameLetter) {
      return {
        code: 'relative',
        compatible: true,
        tier: 'perfect',
        score: 95,
        label: '关系大小调切换',
        shortLabel: '大小调',
        arrow
      };
    }
    if (diff === 1 && sameLetter) {
      return {
        code: 'up1',
        compatible: true,
        tier: 'harmonic',
        score: 92,
        label: '升能平滑过渡 (+1)',
        shortLabel: '升能 +1',
        arrow
      };
    }
    if (diff === 11 && sameLetter) {
      return {
        code: 'down1',
        compatible: true,
        tier: 'harmonic',
        score: 90,
        label: '降能平滑过渡 (-1)',
        shortLabel: '降能 -1',
        arrow
      };
    }
    if (diff === 2 && sameLetter) {
      return {
        code: 'boost2',
        compatible: true,
        tier: 'boost',
        score: 78,
        label: '双步提能 (+2)',
        shortLabel: '提能 +2',
        arrow
      };
    }
    if ((diff === 1 || diff === 11) && !sameLetter) {
      return {
        code: 'diagonal',
        compatible: true,
        tier: 'boost',
        score: 74,
        label: '氛围斜切 (A↔B)',
        shortLabel: '氛围斜切',
        arrow
      };
    }

    return {
      code: 'clash',
      compatible: false,
      tier: 'clash',
      score: 0,
      label: '调性跨度较大',
      shortLabel: '调性冲突',
      arrow
    };
  }

  function compareBpm(refBpm, candBpm) {
    const r = Number(refBpm);
    const c = Number(candBpm);
    if (!Number.isFinite(r) || r <= 0 || !Number.isFinite(c) || c <= 0) {
      return {
        code: 'unknown',
        compatible: false,
        tier: 'unknown',
        bonus: 0,
        label: '',
        deltaPct: null
      };
    }

    const deltaPct = ((c - r) / r) * 100;
    const absPct = Math.abs(deltaPct);
    const sign = deltaPct > 0.05 ? '+' : '';
    const isExactSame = absPct < 0.4;
    const pctLabel = isExactSame ? '同速' : `${sign}${deltaPct.toFixed(1)}%`;

    if (absPct <= 3.5) {
      return {
        code: isExactSame ? 'exact_same' : 'exact',
        compatible: true,
        tier: 'exact',
        bonus: 25,
        label: pctLabel,
        deltaPct
      };
    }
    if (absPct <= 7.5) {
      return {
        code: 'good',
        compatible: true,
        tier: 'good',
        bonus: 14,
        label: pctLabel,
        deltaPct
      };
    }
    // Half-time / double-time check (±6%)
    const dblErr = Math.abs(c * 2 - r) / r;
    if (dblErr <= 0.06) {
      return {
        code: 'half',
        compatible: true,
        tier: 'halfdouble',
        bonus: 12,
        label: '半速可接 (×2)',
        deltaPct
      };
    }
    const halfErr = Math.abs(c / 2 - r) / r;
    if (halfErr <= 0.06) {
      return {
        code: 'double',
        compatible: true,
        tier: 'halfdouble',
        bonus: 12,
        label: '倍速可接 (÷2)',
        deltaPct
      };
    }

    return {
      code: 'wide',
      compatible: false,
      tier: 'wide',
      bonus: -8,
      label: pctLabel,
      deltaPct
    };
  }

  function evaluateMatch(refAnalysis, candAnalysis) {
    const keyMatch = compareKeys(refAnalysis?.camelot, candAnalysis?.camelot);
    const bpmMatch = compareBpm(refAnalysis?.bpm, candAnalysis?.bpm);

    const hasRefKey = Boolean(parseCamelot(refAnalysis?.camelot));
    const compatible = hasRefKey ? keyMatch.compatible : bpmMatch.compatible;
    const totalScore = keyMatch.score + bpmMatch.bonus;

    return {
      compatible,
      totalScore,
      keyMatch,
      bpmMatch
    };
  }

  function camelotSortValue(camelotCode) {
    const p = parseCamelot(camelotCode);
    if (!p) return 999;
    return p.num * 2 + (p.letter === 'B' ? 1 : 0);
  }

  function normalizeEnergyValue(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    const rounded = Math.round(n);
    return rounded >= 1 && rounded <= 5 ? rounded : 0;
  }

  // Greedy DJ Set Sequencer: balances Camelot harmonic flow + smooth BPM progression (+ optional Energy 1..5 arc)
  function sequenceDjSet(items, getAnalysis, preferredStartId = null, getEnergy = null) {
    if (!Array.isArray(items) || items.length === 0) return [];

    const useEnergy = typeof getEnergy === 'function';
    const withMeta = items.map((item, idx) => ({
      item,
      idx,
      analysis: getAnalysis(item) || {},
      energy: useEnergy ? normalizeEnergyValue(getEnergy(item)) : 0
    }));

    const analyzed = withMeta.filter((x) => Boolean(parseCamelot(x.analysis.camelot)) || Number(x.analysis.bpm) > 0);
    const unanalyzed = withMeta.filter((x) => !parseCamelot(x.analysis.camelot) && !(Number(x.analysis.bpm) > 0));

    if (analyzed.length <= 1) {
      return [...analyzed, ...unanalyzed].map((x, i) => ({
        ...x,
        setIndex: i + 1,
        transitionFromPrev: null
      }));
    }

    const hasAnyEnergy = useEnergy && analyzed.some((x) => x.energy > 0);

    // Choose opening track: preferredStartId if present, else lowest energy + lowest BPM (warm-up -> peak)
    let startIdx = 0;
    if (preferredStartId) {
      const found = analyzed.findIndex((x) => x.item.id === preferredStartId);
      if (found >= 0) startIdx = found;
    } else if (hasAnyEnergy) {
      let bestEnergyRank = Infinity;
      let bestStartBpm = Infinity;
      for (let i = 0; i < analyzed.length; i++) {
        // Tracks with explicit low energy (1..3) open before unset (0 -> 3.5) and peak (4..5)
        const eRank = analyzed[i].energy > 0 ? analyzed[i].energy : 3.5;
        const rawBpm = Number(analyzed[i].analysis.bpm);
        const bpm = Number.isFinite(rawBpm) && rawBpm > 0 ? rawBpm : Infinity;
        if (eRank < bestEnergyRank || (eRank === bestEnergyRank && bpm < bestStartBpm)) {
          bestEnergyRank = eRank;
          bestStartBpm = bpm;
          startIdx = i;
        }
      }
    } else {
      let bestStartBpm = Infinity;
      for (let i = 0; i < analyzed.length; i++) {
        const b = Number(analyzed[i].analysis.bpm);
        if (Number.isFinite(b) && b > 0 && b < bestStartBpm) {
          bestStartBpm = b;
          startIdx = i;
        }
      }
    }

    const used = new Array(analyzed.length).fill(false);
    const ordered = [];
    used[startIdx] = true;
    ordered.push({
      ...analyzed[startIdx],
      setIndex: 1,
      transitionFromPrev: null
    });

    while (ordered.length < analyzed.length) {
      const prev = ordered[ordered.length - 1];
      let bestNext = -1;
      let bestScore = -Infinity;
      let bestEval = null;

      for (let i = 0; i < analyzed.length; i++) {
        if (used[i]) continue;
        const cand = analyzed[i];
        const ev = evaluateMatch(prev.analysis, cand.analysis);

        // Transition score: harmonic compatibility + smooth (preferring gentle upward) BPM flow
        let score = ev.keyMatch.score;
        const prevBpm = Number(prev.analysis.bpm);
        const candBpm = Number(cand.analysis.bpm);
        if (Number.isFinite(prevBpm) && prevBpm > 0 && Number.isFinite(candBpm) && candBpm > 0) {
          const deltaPct = ((candBpm - prevBpm) / prevBpm) * 100;
          const absPct = Math.abs(deltaPct);
          if (deltaPct >= 0 && deltaPct <= 4) {
            score += 36 - deltaPct * 1.5; // Ideal gentle warm-up / energy climb
          } else if (deltaPct < 0 && deltaPct >= -4) {
            score += 30 - absPct * 1.5;
          } else if (absPct <= 8) {
            score += 18 - absPct;
          } else if (ev.bpmMatch.tier === 'halfdouble') {
            score += 14;
          } else {
            score -= Math.min(45, absPct * 1.8);
          }
        }

        // Gentle DJ energy-flow arc bonus when getEnergy is provided and both tracks have energy 1..5
        if (useEnergy && prev.energy > 0 && cand.energy > 0) {
          const energyDiff = cand.energy - prev.energy;
          if (energyDiff === 0) {
            score += 8;
          } else if (energyDiff === 1) {
            score += 12;
          } else if (energyDiff <= -2) {
            score -= 12;
          }
        }

        if (score > bestScore) {
          bestScore = score;
          bestNext = i;
          bestEval = ev;
        }
      }

      if (bestNext === -1) break;
      used[bestNext] = true;
      ordered.push({
        ...analyzed[bestNext],
        setIndex: ordered.length + 1,
        transitionFromPrev: bestEval
      });
    }

    for (const u of unanalyzed) {
      ordered.push({
        ...u,
        setIndex: ordered.length + 1,
        transitionFromPrev: null
      });
    }

    return ordered;
  }

  global.QmpDjHarmony = {
    parseCamelot,
    getCompatibleCodes,
    compareKeys,
    compareBpm,
    evaluateMatch,
    camelotSortValue,
    sequenceDjSet,
    CAMELOT_TO_KEY,
    transposeCamelot,
    semitonesBetweenCamelot,
    getTransposeOptions
  };
})(typeof window !== 'undefined' ? window : globalThis);
