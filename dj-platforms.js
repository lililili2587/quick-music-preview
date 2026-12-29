// Customizable DJ & Music Platforms Registry
(function (global) {
  const DEFAULT_ENABLED_PLATFORMS = ['bandcamp', 'spotify', 'soundcloud', 'netease'];

  function cleanQuery(query) {
    return String(query || '').trim();
  }

  function isDirectSongUrl(url) {
    const s = String(url || '').trim();
    if (!/^https:\/\//i.test(s)) return false;
    if (/\/search(\b|[/?#])/i.test(s)) return false;
    if (/\/results\?(?:[^#]*&)?search_query=/i.test(s)) return false;
    return true;
  }

  const ALL_PLATFORMS = [
    {
      id: 'bandcamp',
      name: 'Bandcamp',
      short: 'BC',
      color: '#1da0c3',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M0 18.75l7.437-13.5H24l-7.438 13.5H0z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://bandcamp.com/search?q=${encodeURIComponent(clean)}` : '';
      }
    },
    {
      id: 'spotify',
      name: 'Spotify',
      short: 'Spotify',
      color: '#1db954',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424c-.18.295-.563.387-.857.207-2.35-1.434-5.305-1.76-8.786-.963-.335.077-.67-.133-.746-.469-.077-.335.132-.67.469-.746 3.809-.87 7.076-.496 9.713 1.115.293.18.386.563.207.856zm1.223-2.723c-.226.367-.706.482-1.072.257-2.687-1.652-6.785-2.131-9.965-1.166-.413.127-.848-.106-.973-.517-.125-.413.108-.848.52-.973 3.632-1.102 8.147-.568 11.234 1.328.366.226.48.707.256 1.071zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71c-.493.15-1.016-.128-1.166-.62-.149-.493.129-1.016.621-1.166 3.532-1.073 9.404-.865 13.115 1.338.445.264.59.838.327 1.282-.264.443-.839.59-1.28.322z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://open.spotify.com/search/${encodeURIComponent(clean)}` : '';
      }
    },
    {
      id: 'soundcloud',
      name: 'SoundCloud',
      short: 'SC',
      color: '#ff5500',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M11.56 8.87V17h8.76c1.48 0 2.68-1.2 2.68-2.68 0-1.39-1.06-2.54-2.42-2.67-.19-2.29-2.11-4.08-4.45-4.08-1.71 0-3.2.96-3.95 2.37-.21-.05-.41-.07-.62-.07zm-1.45.88v7.25H8.87V9.75h1.24zm-2.48 1.24V17H6.39v-6.01h1.24zm-2.48 1.66V17H3.91v-4.35h1.24zm-2.48 1.45V17H1.43v-2.9h1.24z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://soundcloud.com/search?q=${encodeURIComponent(clean)}` : '';
      }
    },
    {
      id: 'netease',
      name: '网易云',
      short: '网易云',
      color: '#e60026',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.45 14.37c-.95.92-2.36 1.38-3.85 1.15-1.95-.3-3.5-1.78-3.78-3.73-.3-2.12.9-4.14 2.86-4.78.32-.1.65-.17.98-.2-.18-.65-.24-1.36-.12-2.06.27-1.57 1.49-2.82 3.04-3.13.48-.1.94.21 1.04.69.1.48-.21.94-.69 1.04-.85.17-1.51.85-1.66 1.71-.08.48-.02.98.15 1.43.82.06 1.63.36 2.3.9 1.24 1 1.78 2.66 1.38 4.2-.22.84-.66 1.6-1.26 2.2-.13.13-.26.26-.39.38zm-2.93-5.68c-.17.56-.02 1.18.37 1.61.5.54 1.33.63 1.94.2.58-.41.78-1.19.48-1.83-.3-.65-1.01-1-1.71-.87-.52.1-.93.45-1.08.89z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://music.163.com/#/search/m/?s=${encodeURIComponent(clean)}` : '';
      }
    },
    {
      id: 'beatport',
      name: 'Beatport',
      short: 'BP',
      color: '#01ff95',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12.6 2.5h-2.8v9.95A4.9 4.9 0 0 0 7.1 11.6C4.4 11.6 2.2 13.8 2.2 16.5s2.2 4.9 4.9 4.9c2.55 0 4.65-1.95 4.88-4.44l.02-.46V7.4c2.42.58 4.2 2.75 4.2 5.34 0 1.43-.56 2.77-1.57 3.77l1.96 1.96a8.08 8.08 0 0 0 2.41-5.73c0-4.4-3.42-8-7.75-8.24h1.35V2.5zM7.1 18.7a2.2 2.2 0 1 1 0-4.4 2.2 2.2 0 0 1 0 4.4z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://www.beatport.com/search?q=${encodeURIComponent(clean)}` : '';
      }
    },
    {
      id: 'traxsource',
      name: 'Traxsource',
      short: 'TS',
      color: '#40a9ff',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M3 5h18v3.2h-7.4V19h-3.2V8.2H3V5zm12.8 5.2h5.2v2.4h-2.9c-.4 0-.7.2-.7.6 0 .3.2.5.7.7l1.4.5c1.5.5 2.3 1.4 2.3 2.7 0 1.8-1.4 2.9-3.6 2.9h-3.1v-2.4h2.9c.6 0 .9-.2.9-.6s-.3-.6-.9-.8l-1.3-.5c-1.4-.5-2.1-1.3-2.1-2.6 0-1.7 1.2-2.9 3.2-2.9z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://www.traxsource.com/search?term=${encodeURIComponent(clean)}` : '';
      }
    },
    {
      id: 'discogs',
      name: 'Discogs',
      short: 'DC',
      color: '#f59e0b',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.2a6.8 6.8 0 0 1 6.8 6.8h-1.8a5 5 0 0 0-5-5V5.2zm0 4.3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm0 1.4a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM5.2 12H7a5 5 0 0 0 5 5v1.8A6.8 6.8 0 0 1 5.2 12z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://www.discogs.com/search/?q=${encodeURIComponent(clean)}&type=release` : '';
      }
    },
    {
      id: 'youtube',
      name: 'YouTube',
      short: 'YT',
      color: '#ff0033',
      icon: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M21.8 8.001a2.75 2.75 0 0 0-1.94-1.945C18.14 5.6 12 5.6 12 5.6s-6.14 0-7.86.456A2.75 2.75 0 0 0 2.2 8.001 28.9 28.9 0 0 0 1.75 12a28.9 28.9 0 0 0 .45 3.999 2.75 2.75 0 0 0 1.94 1.945C5.86 18.4 12 18.4 12 18.4s6.14 0 7.86-.456a2.75 2.75 0 0 0 1.94-1.945c.3-1.31.45-2.65.45-3.999s-.15-2.689-.45-3.999zM10 14.85v-5.7L15.1 12 10 14.85z"/></svg>`,
      buildSearchUrl(query) {
        const clean = cleanQuery(query);
        return clean ? `https://www.youtube.com/results?search_query=${encodeURIComponent(clean)}` : '';
      }
    }
  ];

  const PLATFORM_BY_ID = new Map(ALL_PLATFORMS.map((p) => [p.id, p]));

  function getPlatformLinks(query, directLinks = {}, enabledIds = DEFAULT_ENABLED_PLATFORMS) {
    const validEnabled = Array.isArray(enabledIds)
      ? enabledIds.filter((id) => PLATFORM_BY_ID.has(id))
      : [];
    const activeIds = validEnabled.length > 0 ? validEnabled : DEFAULT_ENABLED_PLATFORMS;
    const enabledSet = new Set(activeIds);
    const linksObj = directLinks && typeof directLinks === 'object' ? directLinks : {};

    return ALL_PLATFORMS
      .filter((p) => enabledSet.has(p.id))
      .map((p) => {
        const rawDirect = linksObj[p.id];
        const directUrl = isDirectSongUrl(rawDirect) ? String(rawDirect).trim() : '';
        const searchUrl = p.buildSearchUrl(query);
        return {
          id: p.id,
          name: p.name,
          short: p.short,
          color: p.color,
          icon: p.icon,
          directUrl,
          openUrl: directUrl || searchUrl
        };
      });
  }

  global.QmpPlatforms = {
    ALL_PLATFORMS,
    DEFAULT_ENABLED_PLATFORMS,
    isDirectSongUrl,
    getPlatformLinks
  };
})(typeof window !== 'undefined' ? window : globalThis);
