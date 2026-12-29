// Local Music Folder Scanner, Fuzzy Track Matcher & Playable Rekordbox / M3U8 Export Engine
(function (global) {
  'use strict';

  const STORAGE_KEY = 'qmpLocalLibrary';

  const SUPPORTED_EXTENSIONS = [
    '.mp3',
    '.wav',
    '.flac',
    '.aiff',
    '.aif',
    '.m4a',
    '.aac',
    '.ogg',
    '.alac'
  ];

  const SUPPORTED_EXT_SET = new Set(SUPPORTED_EXTENSIONS);

  const KIND_BY_EXT = {
    '.mp3': 'MP3 File',
    '.wav': 'WAV File',
    '.flac': 'FLAC File',
    '.aiff': 'AIFF File',
    '.aif': 'AIFF File',
    '.m4a': 'M4A File',
    '.aac': 'AAC File',
    '.ogg': 'OGG File',
    '.alac': 'ALAC File'
  };

  const EXT_REGEX = /\.(mp3|wav|flac|aiff|aif|m4a|aac|ogg|alac)$/i;
  const SKIP_DIR_NAMES = new Set(['$RECYCLE.BIN', 'System Volume Information', '__MACOSX']);

  function getExtension(filename) {
    const name = String(filename || '').trim();
    const dotIdx = name.lastIndexOf('.');
    if (dotIdx <= 0 || dotIdx === name.length - 1) return '';
    return name.slice(dotIdx).toLowerCase();
  }

  function stripAudioExtension(str) {
    return String(str || '').replace(EXT_REGEX, '');
  }

  function isSupportedAudioFile(filename) {
    return SUPPORTED_EXT_SET.has(getExtension(filename));
  }

  function detectKind(ext) {
    const raw = String(ext || '').trim().toLowerCase();
    if (!raw) return 'Audio File';
    const normalized = raw.startsWith('.') ? raw : `.${raw}`;
    return KIND_BY_EXT[normalized] || 'Audio File';
  }

  function normalizeText(str) {
    let s = String(str || '').trim();
    if (!s) return '';

    // Normalize width/compatibility, strip Latin combining diacritics, recompose CJK/Kana cleanly
    s = s
      .normalize('NFKC')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC');

    // Strip audio extension
    s = s.replace(EXT_REGEX, '');

    // Strip bracketed annotations (...) / [...] / （...） / 【...】 (handle light nesting safely)
    for (let i = 0; i < 3; i++) {
      const next = s.replace(/\([^()]*\)|\[[^[\]]*\]|（[^（）]*）|【[^【】]*】/g, ' ');
      if (next === s) break;
      s = next;
    }

    // Strip common tracklist & vinyl-side prefixes (e.g. "01.", "01 -", "1-01 ", "A1 -", "B2.", "CD1 - 01.")
    let prev = '';
    while (s !== prev) {
      prev = s;
      s = s
        .replace(/^\s*(?:disc|cd)\s*\d+\s*[-._\s]+/i, '')
        .replace(/^\s*\d{1,2}\s*-\s*\d{2}\s*[-._)\s]+/, '')
        .replace(/^\s*[a-f]\d\s*[-._)]\s*/i, '')
        .replace(/^\s*[a-f]\d\s+(?=\S)/i, '')
        .replace(/^\s*\d{1,2}\s*[.)]\s*/, '')
        .replace(/^\s*\d{1,2}\s+[-–—_]\s*/, '')
        .replace(/^\s*0\d\s*[-–—_\s]+/, '')
        .replace(/^\s*\d{2}[-_](?=[a-z\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af])/i, '');
    }

    // Remove apostrophes inside contractions (don't -> dont) rather than splitting tokens
    s = s.replace(/['’`]/g, '');

    // Replace punctuation and separators with spaces, keeping ASCII alphanumerics + CJK/Kana/Hangul
    s = s.replace(/[^a-z0-9\u3040-\u309f\u30a0-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]+/g, ' ');

    return s.replace(/\s+/g, ' ').trim();
  }

  function tokenize(str) {
    const normalized = normalizeText(str);
    if (!normalized) return [];

    const tokens = [];
    const seen = new Set();
    const re = /[a-z0-9]{2,}|[\u3040-\u309f\u30a0-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g;
    let m;
    while ((m = re.exec(normalized)) !== null) {
      const tok = m[0];
      if (!seen.has(tok)) {
        seen.add(tok);
        tokens.push(tok);
      }
    }
    return tokens;
  }

  async function scanDirectoryHandle(dirHandle, maxFiles = 20000) {
    const limit = Number.isFinite(Number(maxFiles)) && Number(maxFiles) > 0
      ? Math.floor(Number(maxFiles))
      : 20000;
    const files = [];
    const rootName = String(dirHandle && dirHandle.name ? dirHandle.name : '');

    if (!dirHandle || (typeof dirHandle.entries !== 'function' && typeof dirHandle.values !== 'function')) {
      return {
        rootName,
        scannedAt: Date.now(),
        files
      };
    }

    async function walk(handle, prefixPath) {
      if (files.length >= limit) return;

      let iterator;
      try {
        if (typeof handle.entries === 'function') {
          iterator = handle.entries();
        } else if (typeof handle.values === 'function') {
          iterator = handle.values();
        } else {
          return;
        }
      } catch (_) {
        return;
      }

      try {
        for await (const item of iterator) {
          if (files.length >= limit) break;

          let entryName;
          let entryHandle;
          if (Array.isArray(item)) {
            entryName = item[0];
            entryHandle = item[1];
          } else {
            entryHandle = item;
            entryName = item && item.name;
          }

          if (!entryName || !entryHandle) continue;

          // Skip hidden dot-files/folders (.git, .Spotlight-V100, ._AppleDouble, etc.) and system dirs
          if (entryName.startsWith('.') || SKIP_DIR_NAMES.has(entryName)) {
            continue;
          }

          const relPath = prefixPath ? `${prefixPath}/${entryName}` : entryName;

          if (entryHandle.kind === 'directory') {
            try {
              await walk(entryHandle, relPath);
            } catch (_) {
              // Gracefully skip inaccessible subdirectories
            }
          } else if (entryHandle.kind === 'file') {
            const ext = getExtension(entryName);
            if (!SUPPORTED_EXT_SET.has(ext)) continue;

            let size = 0;
            try {
              if (typeof entryHandle.getFile === 'function') {
                const f = await entryHandle.getFile();
                if (f && Number.isFinite(Number(f.size))) {
                  size = Number(f.size);
                }
              }
            } catch (_) {
              size = 0;
            }

            const stem = stripAudioExtension(entryName);
            files.push({
              name: entryName,
              stem,
              relativePath: relPath,
              ext,
              size,
              tokens: tokenize(stem)
            });
          }
        }
      } catch (_) {
        // Gracefully skip directories whose iteration throws NotAllowedError / NotFoundError
      }
    }

    await walk(dirHandle, '');

    return {
      rootName,
      scannedAt: Date.now(),
      files
    };
  }

  function extractParentFolderText(relativePath) {
    const clean = String(relativePath || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!clean) return '';
    const parts = clean.split('/').filter(Boolean);
    if (parts.length <= 1) return '';
    // Use up to 2 ancestor folder names (supports Artist/Track.flac and Artist/Album/Track.flac)
    return parts.slice(Math.max(0, parts.length - 3), parts.length - 1).join(' ');
  }

  function matchTrack(track, localFiles) {
    if (!track || !Array.isArray(localFiles) || localFiles.length === 0) {
      return null;
    }

    const normTitle = normalizeText(track.title || '');
    const normArtist = normalizeText(track.artist || '');
    const titleTokens = tokenize(normTitle);
    const artistTokens = tokenize(normArtist);

    if (titleTokens.length === 0 && artistTokens.length === 0) {
      return null;
    }

    const compactTitle = normTitle.replace(/\s+/g, '');
    let bestMatch = null;
    let bestScore = -1;
    let bestRawScore = -1;
    let bestPrecision = -1;

    for (let i = 0; i < localFiles.length; i++) {
      const file = localFiles[i];
      if (!file) continue;

      const relPath = String(file.relativePath || file.name || '');
      const stem = file.stem != null ? String(file.stem) : stripAudioExtension(file.name || relPath.split(/[\\/]/).pop() || '');
      const normStem = normalizeText(stem);
      const stemTokens = Array.isArray(file.tokens) && file.tokens.length > 0
        ? file.tokens
        : tokenize(normStem);

      if (stemTokens.length === 0 && !normStem) continue;

      const stemSet = new Set(stemTokens);
      const parentText = extractParentFolderText(relPath);
      const normParent = parentText ? normalizeText(parentText) : '';
      const parentTokens = normParent ? tokenize(normParent) : [];
      const artistSet = parentTokens.length > 0 ? new Set([...stemTokens, ...parentTokens]) : stemSet;

      // Title token coverage against file stem
      let titleMatched = 0;
      for (let t = 0; t < titleTokens.length; t++) {
        if (stemSet.has(titleTokens[t])) titleMatched++;
      }
      let titleCoverage = titleTokens.length > 0 ? titleMatched / titleTokens.length : 0;

      // Also detect concatenated/exact title match (e.g. "bangthebox")
      const compactStem = normStem.replace(/\s+/g, '');
      const hasExactTitleSubstr = normTitle.length >= 2 && (
        normStem.includes(normTitle) ||
        (compactTitle.length >= 4 && compactStem.includes(compactTitle))
      );
      if (hasExactTitleSubstr && titleCoverage < 1) {
        titleCoverage = Math.max(titleCoverage, 0.9);
      }

      // Artist token coverage against stem + parent folder(s)
      let artistMatched = 0;
      let artistMatchedInStem = 0;
      for (let a = 0; a < artistTokens.length; a++) {
        const tok = artistTokens[a];
        if (artistSet.has(tok)) artistMatched++;
        if (stemSet.has(tok)) artistMatchedInStem++;
      }
      const artistCoverage = artistTokens.length > 0 ? artistMatched / artistTokens.length : 0;

      // Prevent artist-only false positives when track has a title that doesn't appear at all
      if (titleTokens.length > 0 && titleCoverage === 0) {
        continue;
      }

      // Exact substring bonus (applied only when title actually matches meaningfully)
      let exactBonus = 0;
      if (hasExactTitleSubstr) {
        exactBonus += normStem === normTitle ? 0.12 : 0.10;
      }
      if (
        normArtist.length >= 2 &&
        (titleTokens.length === 0 || titleCoverage >= 0.5) &&
        (normStem.includes(normArtist) || (normParent && normParent.includes(normArtist)))
      ) {
        exactBonus += 0.05;
      }

      let rawScore = titleCoverage * 0.65 + artistCoverage * 0.35 + exactBonus;

      // Mild bloat penalty if artist didn't match at all and stem has many extra unrelated tokens
      if (
        artistTokens.length > 0 &&
        artistCoverage === 0 &&
        stemTokens.length >= titleTokens.length + 4
      ) {
        rawScore -= 0.08;
      }

      const cappedScore = Math.max(0, Math.min(1, rawScore));

      // Precision tie-breaker: prefer tighter filename matches and direct stem artist hits
      const matchedInStem = titleMatched + artistMatchedInStem;
      const precision = stemTokens.length > 0 ? matchedInStem / stemTokens.length : 0;

      if (
        cappedScore > bestScore + 1e-6 ||
        (Math.abs(cappedScore - bestScore) <= 1e-6 && rawScore > bestRawScore + 1e-6) ||
        (Math.abs(cappedScore - bestScore) <= 1e-6 && Math.abs(rawScore - bestRawScore) <= 1e-6 && precision > bestPrecision)
      ) {
        bestScore = cappedScore;
        bestRawScore = rawScore;
        bestPrecision = precision;
        bestMatch = {
          file,
          relativePath: relPath,
          confidence: Number(cappedScore.toFixed(2))
        };
      }
    }

    if (!bestMatch || bestScore < 0.55) {
      return null;
    }

    return bestMatch;
  }

  function matchTracks(tracks, localFiles) {
    const matches = {};
    if (!Array.isArray(tracks) || !Array.isArray(localFiles) || localFiles.length === 0) {
      return matches;
    }

    for (let i = 0; i < tracks.length; i++) {
      const track = tracks[i];
      if (!track || track.id == null) continue;
      const hit = matchTrack(track, localFiles);
      if (hit) {
        matches[track.id] = hit;
      }
    }
    return matches;
  }

  function isWindowsPath(pathStr) {
    const s = String(pathStr || '').trim();
    if (/^[a-zA-Z]:[\\/]/.test(s) || /^[a-zA-Z]:$/.test(s)) return true;
    if (s.startsWith('\\\\')) return true;
    return s.includes('\\') && !s.startsWith('/');
  }

  function joinLocalPath(rootPath, relativePath) {
    const root = String(rootPath || '').trim();
    const rel = String(relativePath || '').trim();

    if (!root) return rel.replace(/^[/\\]+/, '');
    if (!rel) return root;

    if (isWindowsPath(root)) {
      const cleanRoot = root.replace(/\//g, '\\').replace(/\\+$/, '');
      const cleanRel = rel.replace(/\//g, '\\').replace(/^\\+/, '');
      return `${cleanRoot}\\${cleanRel}`;
    }

    const cleanRoot = root === '/' ? '' : root.replace(/\/+$/, '');
    const cleanRel = rel.replace(/\\/g, '/').replace(/^\/+/, '');
    return `${cleanRoot}/${cleanRel}`;
  }

  function encodePath(pathStr) {
    const cleaned = String(pathStr || '')
      .trim()
      .replace(/^file:\/\/(?:localhost)?/i, '')
      .replace(/\\/g, '/');

    const segments = cleaned.split('/').filter((seg) => seg.length > 0);
    return segments
      .map((seg, idx) => {
        // Preserve Windows drive letter (e.g. "C:") without encoding ":"
        if (idx === 0 && /^[a-zA-Z]:$/.test(seg)) {
          return seg;
        }
        return encodeURIComponent(seg);
      })
      .join('/');
  }

  function toRekordboxFileUri(rootPath, relativePath) {
    const combined = rootPath ? joinLocalPath(rootPath, relativePath) : String(relativePath || '');
    const encoded = encodePath(combined);
    if (!encoded) return '';
    return `file://localhost/${encoded}`;
  }

  function escapeXml(val) {
    return String(val ?? '')
      // Strip characters illegal in XML 1.0
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function energyToRekordboxRating(energy) {
    const n = Math.round(Number(energy));
    if (!Number.isFinite(n) || n < 1) return 0;
    const clamped = Math.min(5, n);
    return clamped * 51;
  }

  function getPrimaryTrackUrl(track) {
    if (!track) return '';
    const candidates = [
      track.externalUrl,
      track.listenUrl,
      track.directLinks && track.directLinks.spotify,
      track.directLinks && track.directLinks.bandcamp,
      track.directLinks && track.directLinks.soundcloud,
      track.directLinks && track.directLinks.netease
    ];
    for (let i = 0; i < candidates.length; i++) {
      const url = String(candidates[i] || '').trim();
      if (/^https?:\/\//i.test(url)) return url;
    }
    return '';
  }

  function buildPlayableRekordboxXml(ds, options = {}) {
    const { localMatches = {}, rootPath = '' } = options || {};
    const rows = Array.isArray(ds && ds.rows) ? ds.rows : [];
    const playlistName = String((ds && ds.playlistName) || 'Quick Music Preview - DJ Crate');
    const cleanRootPath = String(rootPath || '').trim();

    const trackNodes = [];
    const playlistKeys = [];
    let matchedCount = 0;

    for (let idx = 0; idx < rows.length; idx++) {
      const row = rows[idx] || {};
      const t = row.track || row;
      const a = row.analysis || t.analysis || {};
      const trackId = idx + 1;

      const m = t.id != null && localMatches ? localMatches[t.id] : null;
      const primaryUrl = getPrimaryTrackUrl(t);

      let location = primaryUrl;
      let kindAttr = '';
      let sizeAttr = '';

      if (m && (m.relativePath || (m.file && m.file.relativePath) || (m.file && m.file.name))) {
        const relPath = m.relativePath || (m.file && (m.file.relativePath || m.file.name)) || '';
        const ext = (m.file && m.file.ext) || getExtension(relPath);
        const size = Number(m.file && m.file.size) || 0;

        location = cleanRootPath
          ? toRekordboxFileUri(cleanRootPath, relPath)
          : `file://localhost/${encodePath(relPath)}`;
        kindAttr = ` Kind="${escapeXml(detectKind(ext))}"`;
        sizeAttr = ` Size="${Math.max(0, Math.floor(size))}"`;
        matchedCount++;
      }

      const energyNum = Math.round(Number(t.energy));
      const validEnergy = Number.isFinite(energyNum) && energyNum >= 1 && energyNum <= 5 ? energyNum : 0;
      const rating = energyToRekordboxRating(validEnergy);
      const grouping = Array.isArray(t.tags)
        ? t.tags.map((tag) => String(tag || '').trim()).filter(Boolean).join(', ')
        : '';

      const commentParts = [];
      if (row.isRef) {
        commentParts.push('[REF 基准曲]');
      } else if (row.matchEval) {
        const k = row.matchEval.keyMatch || {};
        const b = row.matchEval.bpmMatch || {};
        if (k.shortLabel) {
          commentParts.push(
            `[${k.shortLabel}${k.arrow ? ` ${k.arrow}` : ''}${b.label ? ` | ${b.label} BPM` : ''}]`
          );
        }
      }
      if (a.camelot || a.key) {
        commentParts.push(`${a.camelot || ''}${a.key ? ` (${a.key})` : ''}`.trim());
      }
      if (validEnergy > 0) {
        commentParts.push(`E${validEnergy}/5`);
      }
      if (t.note && String(t.note).trim()) {
        commentParts.push(String(t.note).trim());
      }
      if (primaryUrl) {
        commentParts.push(primaryUrl);
      }

      const bpmVal = Number(a.bpm);
      const bpmStr = Number.isFinite(bpmVal) && bpmVal > 0 ? bpmVal.toFixed(2) : '0.00';
      const tonality = a.camelot || a.key || '';

      trackNodes.push(
        `    <TRACK TrackID="${trackId}" Name="${escapeXml(t.title || '')}" Artist="${escapeXml(t.artist || '')}" Album="${escapeXml(t.album || '')}"${kindAttr}${sizeAttr} AverageBpm="${bpmStr}" Tonality="${escapeXml(tonality)}" Rating="${rating}" Grouping="${escapeXml(grouping)}" Comments="${escapeXml(commentParts.join(' '))}" Location="${escapeXml(location)}" />`
      );
      playlistKeys.push(`        <TRACK Key="${trackId}" />`);
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<DJ_PLAYLISTS Version="1.0.0">',
      '  <PRODUCT Name="Quick Music Preview" Version="0.3.0" Company="Quick Music Preview" />',
      `  <COLLECTION Entries="${rows.length}">`,
      ...trackNodes,
      '  </COLLECTION>',
      '  <PLAYLISTS>',
      '    <NODE Type="0" Name="ROOT" Count="1">',
      `      <NODE Name="${escapeXml(playlistName)}" Type="1" KeyType="0" Entries="${rows.length}">`,
      ...playlistKeys,
      '      </NODE>',
      '    </NODE>',
      '  </PLAYLISTS>',
      '</DJ_PLAYLISTS>'
    ].join('\n');

    return {
      xml,
      matchedCount,
      totalCount: rows.length
    };
  }

  function sanitizeLine(str) {
    return String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
  }

  function buildM3u8Playlist(ds, options = {}) {
    const { localMatches = {}, rootPath = '', useAbsolutePath = true } = options || {};
    const rows = Array.isArray(ds && ds.rows) ? ds.rows : [];
    const playlistName = sanitizeLine((ds && ds.playlistName) || 'Quick Music Preview - DJ Crate');
    const cleanRootPath = String(rootPath || '').trim();

    const lines = [
      '#EXTM3U',
      `#PLAYLIST:${playlistName}`
    ];

    let matchedCount = 0;

    for (let idx = 0; idx < rows.length; idx++) {
      const row = rows[idx] || {};
      const t = row.track || row;
      const artist = sanitizeLine(t.artist || '');
      const title = sanitizeLine(t.title || '');
      const label = artist && title ? `${artist} - ${title}` : (title || artist || `Track ${idx + 1}`);
      const m = t.id != null && localMatches ? localMatches[t.id] : null;

      if (m && (m.relativePath || (m.file && m.file.relativePath) || (m.file && m.file.name))) {
        const relPath = m.relativePath || (m.file && (m.file.relativePath || m.file.name)) || '';
        const trackPath = useAbsolutePath && cleanRootPath
          ? joinLocalPath(cleanRootPath, relPath)
          : relPath;
        lines.push(`#EXTINF:-1,${label}`);
        lines.push(trackPath);
        matchedCount++;
      } else {
        const url = getPrimaryTrackUrl(t);
        lines.push(`# UNMATCHED: ${label}${url ? ` (${url})` : ''}`);
      }
    }

    return {
      m3u8: lines.join('\n') + '\n',
      matchedCount,
      totalCount: rows.length
    };
  }

  function compactLibraryIndex(indexObj) {
    if (!indexObj || typeof indexObj !== 'object') {
      return {
        rootName: '',
        rootPath: '',
        scannedAt: 0,
        files: []
      };
    }

    const rawFiles = Array.isArray(indexObj.files) ? indexObj.files : [];
    const files = rawFiles
      .filter((f) => f && (f.name || f.relativePath))
      .map((f) => {
        const name = String(f.name || String(f.relativePath).split(/[\\/]/).pop() || '');
        const relativePath = String(f.relativePath || name);
        const ext = f.ext ? String(f.ext).toLowerCase() : getExtension(name);
        const stem = f.stem != null ? String(f.stem) : stripAudioExtension(name);
        const size = Number.isFinite(Number(f.size)) ? Math.max(0, Math.floor(Number(f.size))) : 0;
        const tokens = Array.isArray(f.tokens) ? f.tokens : tokenize(stem);
        return { name, stem, relativePath, ext, size, tokens };
      });

    return {
      rootName: String(indexObj.rootName || ''),
      rootPath: String(indexObj.rootPath || ''),
      scannedAt: Number(indexObj.scannedAt) || Date.now(),
      files
    };
  }

  async function saveLocalLibraryIndex(indexObj) {
    if (typeof chrome === 'undefined' || !chrome || !chrome.storage || !chrome.storage.local) {
      return false;
    }

    const compact = compactLibraryIndex(indexObj);
    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };

      try {
        const maybePromise = chrome.storage.local.set({ [STORAGE_KEY]: compact }, () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            done(false);
            return;
          }
          done(true);
        });
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(() => done(true), () => done(false));
        }
      } catch (_) {
        done(false);
      }
    });
  }

  async function loadLocalLibraryIndex() {
    if (typeof chrome === 'undefined' || !chrome || !chrome.storage || !chrome.storage.local) {
      return null;
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };

      const extract = (stored) => {
        const data = stored && stored[STORAGE_KEY];
        if (!data || typeof data !== 'object') return null;
        return compactLibraryIndex(data);
      };

      try {
        const maybePromise = chrome.storage.local.get([STORAGE_KEY], (stored) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            done(null);
            return;
          }
          done(extract(stored));
        });
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then((stored) => done(extract(stored)), () => done(null));
        }
      } catch (_) {
        done(null);
      }
    });
  }

  async function clearLocalLibraryIndex() {
    if (typeof chrome === 'undefined' || !chrome || !chrome.storage || !chrome.storage.local) {
      return false;
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };

      try {
        const maybePromise = chrome.storage.local.remove([STORAGE_KEY], () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            done(false);
            return;
          }
          done(true);
        });
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(() => done(true), () => done(false));
        }
      } catch (_) {
        done(false);
      }
    });
  }

  global.QmpLocalLibrary = {
    STORAGE_KEY,
    SUPPORTED_EXTENSIONS,
    isSupportedAudioFile,
    scanDirectoryHandle,
    normalizeText,
    tokenize,
    matchTrack,
    matchTracks,
    joinLocalPath,
    encodePath,
    toRekordboxFileUri,
    detectKind,
    energyToRekordboxRating,
    buildPlayableRekordboxXml,
    buildM3u8Playlist,
    saveLocalLibraryIndex,
    loadLocalLibraryIndex,
    clearLocalLibraryIndex
  };
})(typeof window !== 'undefined' ? window : globalThis);
