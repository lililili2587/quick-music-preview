// Full-Page DJ Tracklist Batch Scanner
(function (global) {
  const DEFAULT_MAX_ITEMS = 40;

  const URL_RE = /(?:https?:\/\/|www\.|mailto:|youtu\.be\/|bit\.ly\/|t\.me\/|\b[a-z0-9-]+\.(?:com|net|org|io|co|fm|tv|me|gg|uk|de|jp|cn)\/)/i;

  const TIMESTAMP_LEAD_RE = /^(?:\[\s*|\(\s*)?(\d{1,2}:\d{2}(?::\d{2})?)(?:\s*\]|\s*\))?(?:\s*[-–—|:]\s*|\s+)/;
  const TIMESTAMP_TRAIL_RE = /\s+(?:\[\s*|\(\s*)?(\d{1,2}:\d{2}(?::\d{2})?)(?:\s*\]|\s*\))?\s*$/;
  const PURE_TIMESTAMP_RE = /^\d{1,2}:\d{2}(?::\d{2})?$/;

  const BULLET_LEAD_RE = /^(?:[•·▪▸►▶♪♫🎵🎶*+>]|[-–—]\s+)\s*/u;
  const NUMBER_DOT_PREFIX_RE = /^(?:#\s*)?(?:\[\s*\d{1,3}\s*\]|\(\s*\d{1,3}\s*\)|\d{1,3}\s*[.)])\s+/;
  const NUMBER_DASH_PREFIX_RE = /^(?:#\s*)?(\d{1,2})\s*[-–—|:]\s+/;
  const ZERO_PADDED_NUM_PREFIX_RE = /^0\d\s+/;
  const VINYL_SIDE_PREFIX_RE = /^([A-Fa-f]{1,2}[1-9]|S[1-9])(?![A-Za-z0-9])(?:\s*[.):\-–—]\s*|\s+)/;

  const HAS_MEANINGFUL_CHAR_RE = /[A-Za-z0-9\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
  const CJK_CHAR_RE = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/;

  const GENERIC_PHRASE_RE = /\b(track\s*list|set\s*list|play\s*list|time\s*stamps?|subscribe|follow\s+me|follow\s+us|like\s+and\s+subscribe|click\s+the\s+bell|turn\s+on\s+notifications?|don'?t\s+forget\s+to|free\s+download|support\s+the\s+artist|all\s+rights\s+reserved|copyright\s+notice|fair\s+use|privacy\s+policy|terms\s+of\s+service|business\s+inquir|demo\s+submission|booking\s+inquir|anyone\s+know|what(?:'s|\s+is)\s+(?:the|this)\s+(?:track|song|id)|track\s+id\??|song\s+name\??|please\s+tell\s+me|thanks\s+for\s+(?:listening|watching|the\s+tracklist)|thank\s+you\s+for|who'?s\s+listening|still\s+listening\s+in)\b/i;

  const GENERIC_ZH_RE = /(求歌名|求\s*bgm|求曲目|什么歌|哪首歌|太好听了|感谢分享|一键三连|关注订阅|商务合作|联系方式|微信公众号|扫码关注|点赞投币)/i;

  const NON_ARTIST_LABELS = new Set([
    'tracklist', 'track list', 'setlist', 'set list', 'playlist', 'chapters', 'timestamps',
    'timestamp', 'subscribe', 'follow', 'follow me', 'follow us', 'links', 'social', 'socials',
    'instagram', 'ig', 'twitter', 'x', 'facebook', 'fb', 'tiktok', 'youtube', 'yt', 'twitch',
    'discord', 'telegram', 'spotify', 'soundcloud', 'bandcamp', 'beatport', 'apple music',
    'website', 'web', 'shop', 'store', 'merch', 'patreon', 'donate', 'paypal',
    'booking', 'bookings', 'management', 'contact', 'email', 'mail', 'press', 'promo',
    'demos', 'demo', 'submissions', 'inquiries', 'credits', 'credit', 'notes', 'note',
    'info', 'information', 'details', 'description', 'about', 'bio',
    'camera', 'lens', 'gear', 'equipment', 'setup', 'mixer', 'turntable', 'controller',
    'headphones', 'mic', 'microphone', 'audio', 'video', 'visuals', 'artwork', 'photo',
    'photography', 'lighting', 'filmed by', 'shot by', 'edited by', 'directed by',
    'recorded by', 'recorded at', 'mixed by', 'mastered by', 'produced by', 'hosted by',
    'presented by', 'powered by', 'sponsored by', 'curated by',
    'date', 'time', 'location', 'venue', 'city', 'country', 'genre', 'style', 'bpm',
    'duration', 'length', 'format', 'label', 'catalog', 'cat', 'released', 'release date',
    'barcode', 'companies', 'copyright', 'disclaimer', 'chapter', 'part', 'disc', 'side',
    'intro', 'outro', 'start', 'end', 'opening', 'closing', 'bonus', 'summary', 'recap',
    '歌单', '曲目', '曲目单', '时间轴', '简介', '设备', '器材', '合作', '联系', '关注', '订阅',
    '微博', '抖音', '小红书', '微信', '微信公众号', '公众号', 'b站', 'bilibili', 'qq', 'qq群',
    '网易云', '网易云音乐', '网盘', '提取码', '链接', '邮箱', '商务', '投稿'
  ]);

  const PLACEHOLDER_WORDS = new Set([
    'id', 'unknown', 'tba', 'tbd', 'unreleased', 'untitled', 'n/a', 'na', 'none', '???', '??', '?'
  ]);

  const SECTION_HEADING_RE = /^(?:intro|outro|opening|closing|start|end|breakdown|drop|interlude|encore|bonus|credits|tracklist|setlist|part\s*\d+|side\s*[a-f]|disc\s*\d+|cd\s*\d+)$/i;

  function normalizeWhitespace(str) {
    return String(str || '').replace(/[\u00A0\u200B-\u200D\uFEFF]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function normalizeForKey(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function simpleHash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function isValidTimestamp(ts) {
    const m = String(ts || '').match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return false;
    const a = Number(m[1]);
    const b = Number(m[2]);
    const c = m[3] !== undefined ? Number(m[3]) : null;
    if (c !== null) {
      return a <= 23 && b <= 59 && c <= 59;
    }
    return a <= 99 && b <= 59;
  }

  function hasDashSeparator(str) {
    if (/\s+[-–—―−]\s+/.test(str)) return true;
    if (/[–—―]/.test(str)) return true;
    if (/([\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af])\s*-\s*([\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af])/.test(str)) return true;
    if (/\s-\S|\S-\s/.test(str)) return true;
    return false;
  }

  function splitArtistTitle(text) {
    const s = normalizeWhitespace(text);
    if (!s) return null;

    // 1. Preferred: spaced dash separator (preserves hyphenated names like A-Trak or Jay-Z)
    const spacedMatch = s.match(/^(.+?)\s+[-–—―−]\s+(.+)$/);
    if (spacedMatch) {
      return {
        artist: normalizeWhitespace(spacedMatch[1]),
        title: normalizeWhitespace(spacedMatch[2])
      };
    }

    // 2. En-dash / Em-dash / Horizontal bar (even without spaces)
    const wideDashMatch = s.match(/^(.+?)\s*[–—―]\s*(.+)$/);
    if (wideDashMatch) {
      return {
        artist: normalizeWhitespace(wideDashMatch[1]),
        title: normalizeWhitespace(wideDashMatch[2])
      };
    }

    // 3. Asymmetric spaced hyphen ("Artist -Track" or "Artist- Track")
    const asymMatch = s.match(/^(.+?)(?:\s+-|-\s+)(.+)$/);
    if (asymMatch) {
      return {
        artist: normalizeWhitespace(asymMatch[1]),
        title: normalizeWhitespace(asymMatch[2])
      };
    }

    // 4. CJK tight hyphen ("周杰伦-晴天")
    const cjkDashMatch = s.match(/^(.+?[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af])\s*-\s*([\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af].+)$/);
    if (cjkDashMatch) {
      return {
        artist: normalizeWhitespace(cjkDashMatch[1]),
        title: normalizeWhitespace(cjkDashMatch[2])
      };
    }

    // 5. Quoted title format ("Artist «Title»", "Artist 《Title》", "Artist 「Title」", `Artist "Title"`)
    const quotedMatch = s.match(/^(.+?)\s+[《「『"“]([^》」』"”]{2,})[》」』"”](.*)$/);
    if (quotedMatch) {
      const suffix = normalizeWhitespace(quotedMatch[3]);
      return {
        artist: normalizeWhitespace(quotedMatch[1]),
        title: normalizeWhitespace(suffix ? `${quotedMatch[2]} ${suffix}` : quotedMatch[2])
      };
    }

    return null;
  }

  function cleanEdgeQuotes(str) {
    let s = normalizeWhitespace(str);
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")) ||
        (s.startsWith('“') && s.endsWith('”')) || (s.startsWith('《') && s.endsWith('》')) ||
        (s.startsWith('「') && s.endsWith('」'))) {
      s = s.slice(1, -1).trim();
    }
    return s;
  }

  function countWords(str) {
    const trimmed = normalizeWhitespace(str);
    if (!trimmed) return 0;
    if (CJK_CHAR_RE.test(trimmed)) {
      return trimmed.replace(/\s+/g, '').length;
    }
    return trimmed.split(/\s+/).filter(Boolean).length;
  }

  function isValidArtistTitle(artist, title) {
    const a = cleanEdgeQuotes(artist);
    const t = cleanEdgeQuotes(title);
    if (!a || !t) return false;
    if (!HAS_MEANINGFUL_CHAR_RE.test(a) || !HAS_MEANINGFUL_CHAR_RE.test(t)) return false;

    const aLower = a.toLowerCase();
    const tLower = t.toLowerCase();

    // Reject generic metadata labels / social handles
    if (NON_ARTIST_LABELS.has(aLower) || NON_ARTIST_LABELS.has(aLower.replace(/:$/, ''))) return false;
    if (NON_ARTIST_LABELS.has(tLower)) return false;

    // Reject social @handle lines
    if (/^@[a-z0-9._-]+$/i.test(a) || /^@[a-z0-9._-]+$/i.test(t)) return false;

    // Reject pure placeholders like "ID - ID", "Unknown - Unknown", "TBA - TBA"
    if (PLACEHOLDER_WORDS.has(aLower) && PLACEHOLDER_WORDS.has(tLower)) return false;
    if (aLower === 'id' && tLower === 'id') return false;

    // Reject pure numeric/date/BPM ranges like "2023 - 2024", "00:00 - 05:20", "120 - 128 BPM"
    if (/^\d+(?::\d+)*$/.test(a) && /^\d+(?::\d+)*(?:\s*bpm)?$/i.test(t)) return false;
    if (PURE_TIMESTAMP_RE.test(a) || PURE_TIMESTAMP_RE.test(t)) return false;

    // Reject sentence-like commentary disguised with a hyphen
    if (a.length > 65 || t.length > 105) return false;
    if (/[!?！？]\s+\S/.test(a) || /\.\s+[A-Z]/.test(a)) return false;
    if (!CJK_CHAR_RE.test(a) && countWords(a) > 8) return false;
    if (!CJK_CHAR_RE.test(t) && countWords(t) > 16) return false;

    // Reject section headings on both sides
    if (SECTION_HEADING_RE.test(a) && SECTION_HEADING_RE.test(t)) return false;

    return true;
  }

  function parseTrackLine(rawLine) {
    const raw = normalizeWhitespace(rawLine);
    if (!raw || raw.length < 4 || raw.length > 140) return null;
    if (URL_RE.test(raw)) return null;
    if (GENERIC_PHRASE_RE.test(raw) || GENERIC_ZH_RE.test(raw)) return null;
    if (SECTION_HEADING_RE.test(raw)) return null;

    let work = raw;
    let timestamp = '';

    // Strip leading bullets, timestamps, track numbers, and vinyl sides (up to 3 passes for combos like "01. 00:00 Artist - Track")
    for (let pass = 0; pass < 3; pass++) {
      const before = work;

      if (BULLET_LEAD_RE.test(work)) {
        work = work.replace(BULLET_LEAD_RE, '').trim();
      }

      const tsMatch = work.match(TIMESTAMP_LEAD_RE);
      if (tsMatch && isValidTimestamp(tsMatch[1])) {
        if (!timestamp) timestamp = tsMatch[1];
        work = work.slice(tsMatch[0].length).trim();
        continue;
      }

      const vinylMatch = work.match(VINYL_SIDE_PREFIX_RE);
      if (vinylMatch) {
        const rest = work.slice(vinylMatch[0].length).trim();
        if (rest && hasDashSeparator(rest)) {
          work = rest;
          continue;
        }
      }

      const numDotMatch = work.match(NUMBER_DOT_PREFIX_RE);
      if (numDotMatch) {
        const rest = work.slice(numDotMatch[0].length).trim();
        if (rest && (hasDashSeparator(rest) || TIMESTAMP_LEAD_RE.test(rest) || /[《「『"“]/.test(rest))) {
          work = rest;
          continue;
        }
      }

      const numDashMatch = work.match(NUMBER_DASH_PREFIX_RE);
      if (numDashMatch) {
        const rest = work.slice(numDashMatch[0].length).trim();
        if (rest && hasDashSeparator(rest)) {
          work = rest;
          continue;
        }
      }

      const zeroNumMatch = work.match(ZERO_PADDED_NUM_PREFIX_RE);
      if (zeroNumMatch) {
        const rest = work.slice(zeroNumMatch[0].length).trim();
        if (rest && hasDashSeparator(rest)) {
          work = rest;
          continue;
        }
      }

      if (work === before) break;
    }

    // Check trailing timestamp like "Artist - Track [05:20]" or "Artist - Track 05:20"
    const trailTs = work.match(TIMESTAMP_TRAIL_RE);
    if (trailTs && isValidTimestamp(trailTs[1])) {
      if (!timestamp) timestamp = trailTs[1];
      work = work.slice(0, trailTs.index).trim();
    }

    if (!work || work.length < 4 || work.length > 140) return null;
    if (SECTION_HEADING_RE.test(work)) return null;

    const split = splitArtistTitle(work);
    if (!split) return null;

    const artist = cleanEdgeQuotes(split.artist);
    const title = cleanEdgeQuotes(split.title);
    if (!isValidArtistTitle(artist, title)) return null;

    const query = `${artist} - ${title}`;
    return {
      raw,
      timestamp,
      artist,
      title,
      query
    };
  }

  function finalizeItems(candidates, maxItems = DEFAULT_MAX_ITEMS) {
    const cap = Math.max(1, Number(maxItems) || DEFAULT_MAX_ITEMS);
    const seen = new Set();
    const out = [];

    for (const item of candidates) {
      if (!item) continue;
      const artist = normalizeWhitespace(item.artist);
      const title = normalizeWhitespace(item.title);
      const query = normalizeWhitespace(item.query || (artist && title ? `${artist} - ${title}` : (title || artist)));
      if (!query || query.length < 3) continue;

      const key = artist && title
        ? `${normalizeForKey(artist)}::${normalizeForKey(title)}`
        : normalizeForKey(query);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      out.push({
        id: `trk-${out.length + 1}-${simpleHash(key)}`,
        raw: normalizeWhitespace(item.raw || query),
        timestamp: normalizeWhitespace(item.timestamp || ''),
        artist,
        title,
        query
      });

      if (out.length >= cap) break;
    }

    return out;
  }

  function parseTracklistText(text, maxItems = DEFAULT_MAX_ITEMS) {
    if (!text) return [];
    const lines = String(text).split(/\r?\n/);
    const parsed = [];

    for (const line of lines) {
      const item = parseTrackLine(line);
      if (item) parsed.push(item);
    }

    return finalizeItems(parsed, maxItems);
  }

  function extractTextWithBreaks(el) {
    if (!el) return '';
    if (typeof el.innerText === 'string' && el.innerText.trim()) {
      return el.innerText;
    }
    return String(el.textContent || '');
  }

  function isInsideExtensionOrHidden(el) {
    if (!el || typeof el.closest !== 'function') return false;
    if (el.closest('#qmp-extension-root, script, style, noscript, template, svg')) return true;
    return false;
  }

  // 1. Bandcamp album pages
  function scanBandcamp(doc, maxItems) {
    const host = (doc.location?.hostname || '').toLowerCase();
    const titleEls = doc.querySelectorAll('.track_list .title-col .track-title');
    if (!host.includes('bandcamp.com') && titleEls.length === 0) return [];
    if (titleEls.length === 0) return [];

    const artistEl =
      doc.querySelector('#name-section h3 span a') ||
      doc.querySelector('#name-section h3 a') ||
      doc.querySelector('span[itemprop="byArtist"] a') ||
      doc.querySelector('span[itemprop="byArtist"]');
    let albumArtist = normalizeWhitespace(artistEl?.textContent || '');
    if (/^various(\s+artists)?$/i.test(albumArtist)) albumArtist = '';

    const items = [];
    for (const titleEl of titleEls) {
      if (isInsideExtensionOrHidden(titleEl)) continue;
      const trackText = normalizeWhitespace(titleEl.textContent || '');
      if (!trackText || trackText.length < 2) continue;

      let artist = albumArtist;
      let title = trackText;

      // Compilation albums often format track titles as "Artist - Track"
      const split = splitArtistTitle(trackText);
      if (split && (!albumArtist || /^various/i.test(albumArtist))) {
        artist = split.artist;
        title = split.title;
      } else if (split && split.artist.length >= 2 && split.title.length >= 2 && !albumArtist) {
        artist = split.artist;
        title = split.title;
      }

      const query = artist ? `${artist} - ${title}` : title;
      items.push({
        raw: query,
        timestamp: '',
        artist,
        title,
        query
      });
    }

    return finalizeItems(items, maxItems);
  }

  // 2. Discogs release pages
  function scanDiscogs(doc, maxItems) {
    const host = (doc.location?.hostname || '').toLowerCase();
    const rows = doc.querySelectorAll('[data-track-position], .tracklist_track');
    if (!host.includes('discogs.com') && rows.length === 0) return [];
    if (rows.length === 0) return [];

    const releaseArtistEl =
      doc.querySelector('h1 a[href*="/artist/"]') ||
      doc.querySelector('#profile_title span[title] a') ||
      doc.querySelector('[class*="title"] a[href*="/artist/"]');
    let releaseArtist = normalizeWhitespace(releaseArtistEl?.textContent || '').replace(/\s*\(\d+\)\s*$/, '');
    if (/^various(\s+artists)?$/i.test(releaseArtist)) releaseArtist = '';

    const items = [];
    for (const row of rows) {
      if (isInsideExtensionOrHidden(row)) continue;
      const cls = String(row.className || '');
      if (/heading/i.test(cls)) continue;

      const titleEl =
        row.querySelector('[class*="trackTitle"]') ||
        row.querySelector('.tracklist_track_title') ||
        row.querySelector('span[itemprop="name"]');
      const rawTitle = normalizeWhitespace(titleEl?.textContent || '');
      if (!rawTitle || rawTitle.length < 2) continue;

      const rowArtistEl =
        row.querySelector('[class*="artist"]') ||
        row.querySelector('.tracklist_track_artists') ||
        row.querySelector('td.artist');
      let rowArtist = normalizeWhitespace(rowArtistEl?.textContent || '')
        .replace(/\s*[-–—*]+\s*$/, '')
        .replace(/\s*\(\d+\)\s*$/, '')
        .trim();

      let artist = rowArtist || releaseArtist;
      let title = rawTitle;

      if (!artist) {
        const split = splitArtistTitle(rawTitle);
        if (split) {
          artist = split.artist;
          title = split.title;
        }
      }

      const pos = normalizeWhitespace(
        row.getAttribute('data-track-position') ||
        row.querySelector('.tracklist_track_pos, [class*="trackPos"]')?.textContent ||
        ''
      );
      const query = artist ? `${artist} - ${title}` : title;
      const raw = pos ? `${pos}. ${query}` : query;

      items.push({
        raw,
        timestamp: '',
        artist,
        title,
        query
      });
    }

    return finalizeItems(items, maxItems);
  }

  // 3. 1001Tracklists
  function scan1001Tracklists(doc, maxItems) {
    const host = (doc.location?.hostname || '').toLowerCase();
    const itemEls = doc.querySelectorAll('.tlpItem, .tlpTog');
    const fallbackValues = itemEls.length === 0 ? doc.querySelectorAll('.trackValue') : [];
    if (!host.includes('1001tracklists.com') && itemEls.length === 0 && fallbackValues.length === 0) {
      return [];
    }

    const items = [];
    if (itemEls.length > 0) {
      for (const el of itemEls) {
        if (isInsideExtensionOrHidden(el)) continue;
        const metaName = el.querySelector('meta[itemprop="name"]')?.getAttribute('content') || '';
        const trackValEl = el.querySelector('.trackValue');
        const rawText = normalizeWhitespace(metaName || trackValEl?.textContent || '');
        if (!rawText) continue;

        const cueText = normalizeWhitespace(el.querySelector('.cueValueField, .cue')?.textContent || '');
        const timestamp = isValidTimestamp(cueText) ? cueText : '';

        // Strip trailing [LABEL] tag common on 1001Tracklists for cleaner queries
        const cleaned = rawText.replace(/\s*\[[^\]]{1,40}\]\s*$/, '').trim();
        const parsed = parseTrackLine(timestamp ? `${timestamp} ${cleaned}` : cleaned);
        if (parsed) {
          items.push(parsed);
        }
      }
    } else if (fallbackValues.length > 0) {
      for (const el of fallbackValues) {
        if (isInsideExtensionOrHidden(el)) continue;
        const cleaned = normalizeWhitespace(el.textContent || '').replace(/\s*\[[^\]]{1,40}\]\s*$/, '').trim();
        const parsed = parseTrackLine(cleaned);
        if (parsed) items.push(parsed);
      }
    }

    return finalizeItems(items, maxItems);
  }

  // 4. YouTube / SoundCloud / Reddit / General webpages
  function collectGeneralLines(doc) {
    const chunks = [];
    const seenNodes = new Set();

    const pushElText = (el) => {
      if (!el || seenNodes.has(el) || isInsideExtensionOrHidden(el)) return;
      seenNodes.add(el);
      const txt = extractTextWithBreaks(el);
      if (txt && txt.trim().length >= 4) {
        chunks.push(txt);
      }
    };

    // High-signal blocks: YouTube descriptions/comments, SoundCloud titles/descriptions, Reddit posts/comments
    const prioritySelectors = [
      'ytd-text-inline-expander',
      '#description-inline-expander',
      '#content-text',
      '.truncatedAudioInfo__content',
      '.commentItem__body',
      '[data-testid="post-rtjson-content"]',
      'shreddit-comment [slot="comment"]',
      'shreddit-post [slot="text-body"]',
      '.md'
    ];

    for (const sel of prioritySelectors) {
      const nodes = doc.querySelectorAll(sel);
      for (const n of nodes) pushElText(n);
    }

    // YouTube chapter markers (time + title)
    const ytChapters = doc.querySelectorAll('ytd-macro-markers-list-item-renderer');
    for (const ch of ytChapters) {
      if (isInsideExtensionOrHidden(ch)) continue;
      const t = normalizeWhitespace(ch.querySelector('#time')?.textContent || '');
      const h = normalizeWhitespace(ch.querySelector('h4')?.textContent || '');
      if (h) chunks.push(t ? `${t} ${h}` : h);
    }

    // SoundCloud track rows / titles
    const scItems = doc.querySelectorAll('.trackList__item, .trackItem');
    for (const item of scItems) {
      if (isInsideExtensionOrHidden(item)) continue;
      const title = normalizeWhitespace(item.querySelector('.trackItem__trackTitle, .soundTitle__title')?.textContent || '');
      const user = normalizeWhitespace(item.querySelector('.trackItem__username, .soundTitle__username')?.textContent || '');
      if (title) {
        chunks.push(hasDashSeparator(title) || !user ? title : `${user} - ${title}`);
      }
    }
    const scTitles = doc.querySelectorAll('.soundTitle__title');
    for (const el of scTitles) {
      if (isInsideExtensionOrHidden(el)) continue;
      const title = normalizeWhitespace(el.textContent || '');
      if (!title) continue;
      if (hasDashSeparator(title)) {
        chunks.push(title);
      } else {
        const container = el.closest('.soundTitle, .sound__header, .listenEngagement');
        const user = normalizeWhitespace(container?.querySelector('.soundTitle__username')?.textContent || '');
        if (user) chunks.push(`${user} - ${title}`);
      }
    }

    // Table rows (often used for tracklists on wikis, blogs, forums)
    const rows = doc.querySelectorAll('tr');
    for (const tr of rows) {
      if (isInsideExtensionOrHidden(tr) || seenNodes.has(tr)) continue;
      const cells = Array.from(tr.querySelectorAll('td, th'))
        .map((c) => normalizeWhitespace(c.textContent || ''))
        .filter(Boolean);
      if (cells.length === 0) continue;
      if (cells.length === 1) {
        chunks.push(cells[0]);
      } else if (cells.length === 2) {
        if (isValidTimestamp(cells[0]) || /^([A-Fa-f]{1,2}\d|\d{1,3}\.?)$/.test(cells[0])) {
          chunks.push(`${cells[0]} ${cells[1]}`);
        } else {
          chunks.push(`${cells[0]} - ${cells[1]}`);
        }
      } else {
        // e.g. [01, Artist, Track] or [00:00, Artist, Track, Label]
        const firstIsPrefix = isValidTimestamp(cells[0]) || /^([A-Fa-f]{1,2}\d|\d{1,3}\.?)$/.test(cells[0]);
        if (firstIsPrefix && cells.length >= 3) {
          chunks.push(`${cells[0]} ${cells[1]} - ${cells[2]}`);
        } else {
          chunks.push(cells.join(' '));
        }
      }
    }

    // General list items, paragraphs, preformatted blocks
    const generalNodes = doc.querySelectorAll('li, p, pre, blockquote');
    for (const el of generalNodes) {
      if (el.closest('nav, footer')) continue;
      pushElText(el);
    }

    // Short leaf divs (e.g. modern SPAs rendering tracklist lines inside <div>s)
    const divs = doc.querySelectorAll('div');
    const maxDivs = Math.min(divs.length, 2500);
    for (let i = 0; i < maxDivs; i++) {
      const d = divs[i];
      if (seenNodes.has(d) || isInsideExtensionOrHidden(d)) continue;
      if (d.closest('nav, footer')) continue;
      if (d.querySelector('div, p, ul, ol, table, section, article')) continue;
      const txt = normalizeWhitespace(d.textContent || '');
      if (txt.length >= 4 && txt.length <= 150) {
        chunks.push(txt);
      }
    }

    return chunks.join('\n');
  }

  function scanDocument(doc, maxItems = DEFAULT_MAX_ITEMS) {
    const targetDoc = doc || (typeof document !== 'undefined' ? document : null);
    if (!targetDoc || typeof targetDoc.querySelectorAll !== 'function') return [];

    // Try site-aware extractors first
    const bandcampItems = scanBandcamp(targetDoc, maxItems);
    if (bandcampItems.length > 0) return bandcampItems;

    const discogsItems = scanDiscogs(targetDoc, maxItems);
    if (discogsItems.length > 0) return discogsItems;

    const tl1001Items = scan1001Tracklists(targetDoc, maxItems);
    if (tl1001Items.length > 0) return tl1001Items;

    // General fallback (YouTube / SoundCloud / Reddit / blogs / forums)
    const combinedText = collectGeneralLines(targetDoc);
    return parseTracklistText(combinedText, maxItems);
  }

  global.QmpTracklistScanner = {
    parseTracklistText,
    scanDocument
  };
})(typeof window !== 'undefined' ? window : globalThis);
