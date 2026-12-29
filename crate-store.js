// Multi-Crate Storage Model + DJ Energy (1-5) + Tags & Cue Notes
// 100% backward compatible with existing chrome.storage.local `likedTracks`
(function (global) {
  const DEFAULT_CRATE_ID = 'default';
  const DEFAULT_CRATE_NAME = '默认收藏';
  const PRESET_TAGS = [
    'Intro',
    'Warm-up',
    'Groovy',
    'Vocal',
    'Acid',
    'Hypnotic',
    'Peak',
    'Closing',
    '待购'
  ];

  function dedupeNonEmptyStrings(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const val = String(raw ?? '').trim();
      if (!val || seen.has(val)) continue;
      seen.add(val);
      out.push(val);
    }
    return out;
  }

  function clampEnergy(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    const rounded = Math.round(n);
    if (rounded < 0) return 0;
    if (rounded > 5) return 5;
    return rounded;
  }

  function normalizeTrack(track) {
    const base = track && typeof track === 'object' ? track : {};
    const crateIds = dedupeNonEmptyStrings(base.crateIds).filter((id) => id !== 'all');
    const tags = dedupeNonEmptyStrings(base.tags);
    const note = typeof base.note === 'string' ? base.note : '';

    return {
      ...base,
      crateIds: crateIds.length > 0 ? crateIds : [DEFAULT_CRATE_ID],
      energy: clampEnergy(base.energy),
      tags,
      note
    };
  }

  function normalizeCrates(crates) {
    const list = Array.isArray(crates) ? crates : [];
    const seen = new Set();
    let defaultCrate = null;
    const others = [];

    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const id = String(raw.id ?? '').trim();
      if (!id || id === 'all' || seen.has(id)) continue;
      seen.add(id);

      const name = String(raw.name ?? '').trim();
      const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0;

      if (id === DEFAULT_CRATE_ID) {
        defaultCrate = {
          id: DEFAULT_CRATE_ID,
          name: name || DEFAULT_CRATE_NAME,
          createdAt: 0
        };
      } else {
        others.push({
          id,
          name: name || '未命名 Crate',
          createdAt
        });
      }
    }

    if (!defaultCrate) {
      defaultCrate = {
        id: DEFAULT_CRATE_ID,
        name: DEFAULT_CRATE_NAME,
        createdAt: 0
      };
    }

    return [defaultCrate, ...others];
  }

  function getTracksInCrate(tracks, crateId) {
    if (!Array.isArray(tracks)) return [];
    const id = String(crateId ?? '').trim();
    if (!id || id === 'all') {
      return tracks.slice();
    }
    return tracks.filter((t) => normalizeTrack(t).crateIds.includes(id));
  }

  function getCrateTrackCounts(tracks, crates) {
    const safeTracks = Array.isArray(tracks) ? tracks : [];
    const safeCrates = normalizeCrates(crates);
    const counts = { all: safeTracks.length };
    for (const c of safeCrates) {
      counts[c.id] = 0;
    }
    for (const t of safeTracks) {
      const norm = normalizeTrack(t);
      for (const cid of norm.crateIds) {
        counts[cid] = (counts[cid] || 0) + 1;
      }
    }
    return counts;
  }

  function createCrate(crates, name) {
    const normalized = normalizeCrates(crates);
    const cleanName = String(name ?? '').trim();
    if (!cleanName) {
      return { crates: normalized, created: null };
    }

    const existingIds = new Set(normalized.map((c) => c.id));
    let id = '';
    do {
      id = `crate_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    } while (existingIds.has(id) || id === DEFAULT_CRATE_ID || id === 'all');

    const created = {
      id,
      name: cleanName,
      createdAt: Date.now()
    };

    return {
      crates: [...normalized, created],
      created
    };
  }

  function renameCrate(crates, crateId, newName) {
    const normalized = normalizeCrates(crates);
    const targetId = String(crateId ?? '').trim();
    const cleanName = String(newName ?? '').trim();
    if (!targetId || !cleanName) return normalized;

    return normalized.map((c) => (c.id === targetId ? { ...c, name: cleanName } : c));
  }

  function deleteCrate(crates, tracks, crateId) {
    const normalized = normalizeCrates(crates);
    const safeTracks = Array.isArray(tracks) ? tracks : [];
    const targetId = String(crateId ?? '').trim();

    if (!targetId || targetId === DEFAULT_CRATE_ID) {
      return {
        crates: normalized,
        tracks: safeTracks.slice()
      };
    }

    const nextCrates = normalized.filter((c) => c.id !== targetId);
    const nextTracks = safeTracks.map((t) => {
      const norm = normalizeTrack(t);
      if (!norm.crateIds.includes(targetId)) return norm;
      const remaining = norm.crateIds.filter((id) => id !== targetId);
      return {
        ...norm,
        crateIds: remaining.length > 0 ? remaining : [DEFAULT_CRATE_ID]
      };
    });

    return {
      crates: nextCrates,
      tracks: nextTracks
    };
  }

  function setTrackCrates(tracks, trackId, crateIds) {
    if (!Array.isArray(tracks)) return [];
    const cleaned = dedupeNonEmptyStrings(crateIds).filter((id) => id !== 'all');
    const nextIds = cleaned.length > 0 ? cleaned : [DEFAULT_CRATE_ID];

    return tracks.map((t) => {
      if (!t || t.id !== trackId) return t;
      return {
        ...normalizeTrack(t),
        crateIds: nextIds
      };
    });
  }

  function toggleTrackInCrate(tracks, trackId, crateId) {
    if (!Array.isArray(tracks)) return [];
    const cid = String(crateId ?? '').trim();
    if (!cid || cid === 'all') return tracks.slice();

    return tracks.map((t) => {
      if (!t || t.id !== trackId) return t;
      const norm = normalizeTrack(t);
      let nextIds;
      if (norm.crateIds.includes(cid)) {
        nextIds = norm.crateIds.filter((id) => id !== cid);
        if (nextIds.length === 0) nextIds = [DEFAULT_CRATE_ID];
      } else {
        nextIds = [...norm.crateIds, cid];
      }
      return {
        ...norm,
        crateIds: nextIds
      };
    });
  }

  function batchAssignTracksToCrate(tracks, trackIds, targetCrateId, { removeFromCrateId = null } = {}) {
    if (!Array.isArray(tracks)) return [];
    const targetId = String(targetCrateId ?? '').trim();
    if (!targetId || targetId === 'all') return tracks.slice();
    const idSet = new Set(Array.isArray(trackIds) ? trackIds : []);
    if (idSet.size === 0) return tracks.slice();

    const removeId = removeFromCrateId != null ? String(removeFromCrateId).trim() : '';
    const removeAllOthers = removeId === 'all_other';
    const canRemoveSource = Boolean(
      !removeAllOthers &&
      removeId &&
      removeId !== 'all' &&
      removeId !== targetId
    );

    return tracks.map((t) => {
      if (!t || !idSet.has(t.id)) return t;
      const norm = normalizeTrack(t);
      let nextIds;
      if (removeAllOthers) {
        nextIds = [targetId];
      } else {
        nextIds = canRemoveSource
          ? norm.crateIds.filter((id) => id !== removeId)
          : norm.crateIds.slice();
        if (!nextIds.includes(targetId)) {
          nextIds.push(targetId);
        }
      }
      if (nextIds.length === 0) {
        nextIds = [DEFAULT_CRATE_ID];
      }
      return {
        ...norm,
        crateIds: nextIds
      };
    });
  }

  function batchRemoveFromCrate(tracks, trackIds, crateId) {
    if (!Array.isArray(tracks)) {
      return { tracks: [], removedCount: 0, skippedCount: 0 };
    }
    const cid = String(crateId ?? '').trim();
    const idSet = new Set(Array.isArray(trackIds) ? trackIds : []);
    if (!cid || cid === 'all' || idSet.size === 0) {
      return { tracks: tracks.slice(), removedCount: 0, skippedCount: 0 };
    }

    let removedCount = 0;
    let skippedCount = 0;

    const nextTracks = tracks.map((t) => {
      if (!t || !idSet.has(t.id)) return t;
      const norm = normalizeTrack(t);
      if (!norm.crateIds.includes(cid)) {
        skippedCount++;
        return norm;
      }
      const remaining = norm.crateIds.filter((id) => id !== cid);
      if (remaining.length === 0) {
        skippedCount++;
        return norm;
      }
      removedCount++;
      return {
        ...norm,
        crateIds: remaining
      };
    });

    return {
      tracks: nextTracks,
      removedCount,
      skippedCount
    };
  }

  function setTrackEnergy(tracks, trackId, energy) {
    if (!Array.isArray(tracks)) return [];
    const clamped = clampEnergy(energy);

    return tracks.map((t) => {
      if (!t || t.id !== trackId) return t;
      return {
        ...normalizeTrack(t),
        energy: clamped
      };
    });
  }

  function toggleTrackTag(tracks, trackId, tag) {
    if (!Array.isArray(tracks)) return [];
    const cleanTag = String(tag ?? '').trim();
    if (!cleanTag) return tracks.slice();

    return tracks.map((t) => {
      if (!t || t.id !== trackId) return t;
      const norm = normalizeTrack(t);
      const exists = norm.tags.includes(cleanTag);
      const nextTags = exists
        ? norm.tags.filter((x) => x !== cleanTag)
        : [...norm.tags, cleanTag];
      return {
        ...norm,
        tags: nextTags
      };
    });
  }

  function setTrackNote(tracks, trackId, note) {
    if (!Array.isArray(tracks)) return [];
    const cleanNote = String(note ?? '').trim();

    return tracks.map((t) => {
      if (!t || t.id !== trackId) return t;
      return {
        ...normalizeTrack(t),
        note: cleanNote
      };
    });
  }

  function loadCrateState() {
    if (typeof chrome === 'undefined' || !chrome?.storage?.local) {
      return Promise.resolve({
        crates: normalizeCrates([]),
        likedTracks: []
      });
    }
    return new Promise((resolve) => {
      chrome.storage.local.get({ crates: [], likedTracks: [] }, (stored) => {
        const crates = normalizeCrates(stored?.crates);
        const likedTracks = Array.isArray(stored?.likedTracks)
          ? stored.likedTracks.map(normalizeTrack)
          : [];
        resolve({ crates, likedTracks });
      });
    });
  }

  function saveCrateState(patch) {
    if (typeof chrome === 'undefined' || !chrome?.storage?.local || !patch) {
      return Promise.resolve();
    }
    const payload = {};
    if (patch.crates !== undefined) {
      payload.crates = normalizeCrates(patch.crates);
    }
    if (patch.likedTracks !== undefined) {
      payload.likedTracks = Array.isArray(patch.likedTracks)
        ? patch.likedTracks.map(normalizeTrack)
        : [];
    }
    if (Object.keys(payload).length === 0) return Promise.resolve();

    return new Promise((resolve) => {
      chrome.storage.local.set(payload, () => resolve());
    });
  }

  global.QmpCrateStore = {
    DEFAULT_CRATE_ID,
    DEFAULT_CRATE_NAME,
    PRESET_TAGS,
    normalizeTrack,
    normalizeCrates,
    getTracksInCrate,
    getCrateTrackCounts,
    createCrate,
    renameCrate,
    deleteCrate,
    setTrackCrates,
    toggleTrackInCrate,
    batchAssignTracksToCrate,
    batchRemoveFromCrate,
    setTrackEnergy,
    toggleTrackTag,
    setTrackNote,
    loadCrateState,
    saveCrateState
  };
})(typeof window !== 'undefined' ? window : globalThis);
