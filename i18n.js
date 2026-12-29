// Bilingual CN/EN Localization System (简体中文 / English)
// Browser window + Shadow DOM + Node-safe IIFE attaching global.QmpI18n
(function (global) {
  const DEFAULT_LANG = 'zh';
  const SUPPORTED_LANGS = Object.freeze(['zh', 'en']);

  function normalizeLang(lang) {
    const raw = String(lang || '').trim().toLowerCase();
    if (raw === 'en' || raw.startsWith('en-') || raw.startsWith('en_')) {
      return 'en';
    }
    return 'zh';
  }

  let currentLang = DEFAULT_LANG;

  const DICT = Object.freeze({
    zh: Object.freeze({
      // Header & Workbench
      openWorkbench: '打开 DJ 大窗口',
      openWorkbenchTitle: '在新标签页打开大尺寸 DJ 排歌工作台',
      langToggle: 'EN',
      langToggleTitle: 'Switch to English',

      // Search & Preview
      searchPlaceholder: '输入歌名 + 歌手直接试听…',
      previewBtn: '试听',
      searching: '正在搜索试听…',
      noPreviewFound: '未找到可试听曲目',
      refreshHint: '扩展已更新，请刷新当前网页后重试',
      refreshPage: '刷新页面',
      fuzzyMatch: '近似匹配',
      listenOnPlatforms: '去平台听完整版',
      likeAdd: '收藏到歌单库',
      likeRemove: '取消收藏',
      likedToast: '已收藏到歌单库',
      unlikedToast: '已从歌单库移除',
      copied: '已复制',
      copyFailed: '复制失败',
      noDirectLink: '暂无直达链接',
      openDirectLink: '直达单曲页',
      openSearchLink: '去平台搜索该曲目',

      // Pitch & Transpose
      pitch: '调速',
      targetBpm: '目标 BPM',
      keyLock: '锁调',
      transpose: '转调',
      originalKey: '原调',
      semitoneUnit: '半音',
      reset: '复位',
      skipBack: '快退 {n} 秒',
      skipFwd: '快进 {n} 秒',

      // Tabs
      tabLibrary: '歌单库',
      tabScanner: '扫描',
      tabTransposer: '转调台',
      tabSettings: '设置',

      // Audio Recognition
      recognizeBtn: '听音识曲（识别当前标签页音频）',
      recognizing: '正在识曲…',
      listeningCountdown: '正在采集音频 ({s}s)…',
      identifying: '正在云端比对曲库…',
      cancelled: '已取消识曲',
      notRecognized: '未能识别出歌曲，请确保当前标签页正在播放清晰音乐',

      // Multi-Crate & Batch Transfer
      allCrates: '全部收藏',
      defaultCrate: '默认收藏',
      newCrate: '+ 新建歌单',
      renameCrate: '重命名',
      deleteCrate: '删除歌单',
      save: '保存',
      cancel: '取消',
      batchSelect: '批量导歌单',
      exitBatch: '退出批量',
      selectedCount: '已选 {n} 首',
      selectAll: '全选当前',
      deselectAll: '取消全选',
      invertSelect: '反选',
      done: '完成',
      newCratePlaceholder: '输入新歌单名，一键导入已选歌曲…',
      importNewCrate: '导入新歌单',
      removeFromSource: '同时从「{name}」移出（方便歌单间转移）',
      addToCrate: '+ 加入歌单',
      moveToCrate: '→ 移入歌单',
      removeFromDefault: '统一从「默认收藏」移出',
      clearAll: '清空歌单',
      clearDefault: '清空默认收藏',
      clearCrate: '清空当前歌单',
      confirmClear: '确认清空？',
      undoRestore: '撤销还原',
      crateEditorPlaceholder: '输入歌单名称，如 Deep House Warmup…',
      crateToolbarLabel: '快速排序 / 排歌',

      // Sort, Wheel & Export
      sortRecent: '时间',
      sortKey: '调性',
      sortBpm: '速度',
      sortSmart: '综合排歌',
      wheelBtn: '轮盘',
      wheelTitle: 'Camelot 调性轮盘',
      wheelSub: '点击任意调性扇区筛选当前歌单',
      wheelLegendPerfect: '同调/大小调',
      wheelLegendSmooth: '平滑 ±1',
      wheelLegendBoost: '提能 +2 / 斜切',
      clearFilter: '清除筛选',
      backfillBtn: '分析缺失',
      analyzingProgress: '分析中 {done}/{total}…',
      exportBtn: '导出',
      exportSummary: '导出 DJ 排歌清单',
      copyLinksBtn: '复制链接',
      localMatchTitle: '本机音乐匹配（真·Rekordbox 播放）',
      pickLocalDir: '选择本机音乐目录',
      localRootLabel: '本机根目录',
      localRootPlaceholder: '如 /Users/你的名字/Music/DJ 或 D:\\Music\\DJ',
      localMatchEmpty: '未索引本机目录 · 导出 XML 将回退为在线链接',
      clearIndex: '清除索引',
      exportCsv: 'CSV 表格',
      exportXml: 'Rekordbox XML',
      exportM3u8: 'M3U8 歌单',
      exportTxt: '复制清单',
      onlyMatches: '仅看兼容曲目',
      saveToNewCrate: '存为新歌单',
      findMatches: '找同调/接歌',
      refTrack: '基准曲目',
      openingTrack: '开场曲',
      fromPrevTrack: '承接上首',
      analyzingAudio: '分析音频中…',
      analyzeBtn: '分析 BPM/调性',
      matchedLocal: '已匹配本机',
      crateMatchesCount: '歌单可接 ({n})',
      crateMatchesTitle: '歌单库内可平滑衔接的曲目',

      // Metadata
      energyTitle: '能量值 (1-5)',
      addTags: '+ 标签/备注',
      collapse: '收起',
      djTagsLabel: 'DJ 风格 / 场景标签',
      customTagPlaceholder: '自定义标签…',
      addBtn: '添加',
      cueNoteLabel: 'Cue / 混音备注',
      cueNotePlaceholder: '例如：0:48 drop 进歌，适合接 8A…',
      assignedCratesLabel: '所属歌单',

      // Tracklist Scanner
      scanPageBtn: '扫描当前网页歌单',
      pasteTextBtn: '粘贴文本解析',
      pastedFromClipboard: '已从剪贴板粘贴',
      clipboardEmpty: '剪贴板为空',
      parseTextBtn: '解析文本',
      pastePlaceholder: '粘贴 YouTube 简介、评论区、Reddit 或 Bandcamp 曲目列表，例如：\n00:00 Fred again.. - Delilah (pull me out of this)\n04:15 Bicep - Glue\nA1. Mall Grab - Liverpool Street In The Rain',
      batchMatchBtn: '批量匹配试听 + BPM/调性',
      cancelBatchBtn: '停止批量匹配',
      clearBtn: '清空',
      scannerReady: '准备就绪',
      scannerEmpty: '点击「扫描当前网页歌单」或「粘贴文本解析」，批量提取整场 DJ Set 曲目',

      // Local Audio Transposer
      transposerTitle: '音频转调台',
      transposerSub: '本地文件转调 & 导出 WAV',
      localOnlyBadge: '100% 本地处理 · 零上传',
      openInWorkbench: '在大窗口打开转调台（推荐，避免文件窗关闭弹窗）',
      dropAudioTitle: '拖拽本地音频文件到此处，或点击选择',
      dropAudioSub: '支持 MP3 / WAV / FLAC / M4A / AIFF / OGG · 浏览器内纯本地 DSP 解码转调',
      pickAudioBtn: '选择音频文件',
      changeAudioBtn: '更换音频',
      loadedAudio: '已加载：{name}',
      originalInfo: '原曲信息',
      semitoneControlLabel: '半音转调控制 (-6 ~ +6)',
      targetKeyLabel: '目标调性',
      noKeyDetected: '未检测到调性，请使用半音滑块',
      preserveTempoMode: '保速转调（WSOLA）',
      preserveTempoSub: '保持原 BPM 与时长',
      varispeedMode: '变速转调（Varispeed）',
      varispeedSub: '黑胶手感 · 无伪影',
      keyChangeLabel: '调性变化',
      tempoDurationLabel: '速度 / 时长',
      exportWavBtn: '导出转调音频 (.wav)',
      exportFileLabel: '导出文件：{name}',
      renderingWav: '正在渲染转调 WAV…',
      auditionPlay: '试听转调',
      auditionOriginal: '试听原曲',
      auditionPause: '暂停试听',
      decodingFile: '正在解码并分析「{name}」…',
      exportedToast: '已导出 {name} ({size} MB)',

      // Settings
      showFloatingTrigger: '划词时显示悬浮试听按钮',
      autoPlay: '打开卡片自动播放第一首',
      regionPref: '曲库区域偏好',
      regionAuto: '自动识别中/日/英',
      regionCn: '中国区 (CN)',
      regionUs: '美区 (US)',
      regionJp: '日区 (JP)',
      languagePref: '界面语言 / Language',
      enabledPlatformsTitle: '显示平台按钮（DJ 常用买歌 / 试听平台）',
      enabledPlatformsHint: '勾选要在试听卡片、歌单库与导出中显示的平台（至少保留 1 个）',
      recEngine: '听音识曲引擎',
      acrConfigTitle: 'ACRCloud 识曲配置',
      auddTokenTitle: 'AudD API Token',
      openConsole: '打开控制台 ↗',
      getToken: '获取 Token ↗',

      // Common
      emptyLiked: '还没有收藏曲目，划词试听或识曲后点 👍 即可入库',
      emptyCrate: '当前歌单为空',
      close: '关闭',
      play: '播放',
      pause: '暂停',

      // Column Layout Switcher
      cols1Title: '单列显示',
      cols2Title: '双列显示',
      cols3Title: '三列显示（大窗口排歌最佳）',

      // DJ Auto-Mix Crossfader
      autoMixPlay: 'DJ 混音连播',
      autoMixStop: '停止混音',
      autoMixCrossfade: '衔接',
      autoMixBassSwap: '低音切频',
      autoMixBassSwapTitle: 'DJ 混音台低频交接（Bass Swap EQ）：新歌切入先降低音再平滑对调，避免底鼓打架',
      autoMixBpmSync: '自动对速',
      autoMixBpmSyncTitle: '衔接时自动匹配前后曲 BPM 并在混音后平滑回到原速',
      autoMixMixNow: '试听衔接',
      autoMixMixNowTitle: '直接跳到本曲结尾前 2.5 秒，立即试听当前曲 → 下一曲的 DJ 混音衔接',
      autoMixPrevTitle: '上一首',
      autoMixNextTitle: '下一首',
      autoMixAuditionPair: '听衔接',
      autoMixAuditionPairTitle: '立即从上一曲尾段切入本曲，试听这两首歌的 DJ 混音衔接效果',
      autoMixPhaseLoading: '正在预载音轨…',
      autoMixPhasePlaying: '连播中 · {sec}s 后混音衔接',
      autoMixPhasePlayingLast: '连播中 · 最后一首',
      autoMixPhaseCrossfading: 'DJ 丝滑衔接中 {pct}%',
      autoMixPhasePaused: '已暂停混音连播',
      autoMixNeedTracks: '当前歌单至少需要 1 首可试听曲目',
      autoMixUpNext: '下一首',
      autoMixLastTrack: '歌单末尾'
    }),

    en: Object.freeze({
      // Header & Workbench
      openWorkbench: 'Open DJ Workbench',
      openWorkbenchTitle: 'Open full-size DJ Workbench in a new tab',
      langToggle: '中文',
      langToggleTitle: '切换为简体中文',

      // Search & Preview
      searchPlaceholder: 'Search track + artist to preview…',
      previewBtn: 'Preview',
      searching: 'Searching preview…',
      noPreviewFound: 'No playable preview found',
      refreshHint: 'Extension updated — refresh this page to continue',
      refreshPage: 'Refresh Page',
      fuzzyMatch: 'Fuzzy Match',
      listenOnPlatforms: 'Listen Full Track',
      likeAdd: 'Save to Crate',
      likeRemove: 'Remove from Crate',
      likedToast: 'Saved to Crate',
      unlikedToast: 'Removed from Crate',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      noDirectLink: 'No direct link',
      openDirectLink: 'Open direct track page',
      openSearchLink: 'Search track on platform',

      // Pitch & Transpose
      pitch: 'Pitch',
      targetBpm: 'Target BPM',
      keyLock: 'Key Lock',
      transpose: 'Key Shift',
      originalKey: 'Original',
      semitoneUnit: 'st',
      reset: 'Reset',
      skipBack: 'Back {n}s',
      skipFwd: 'Fwd {n}s',

      // Tabs
      tabLibrary: 'Crates',
      tabScanner: 'Scanner',
      tabTransposer: 'Transposer',
      tabSettings: 'Settings',

      // Audio Recognition
      recognizeBtn: 'Identify Audio (Current Tab)',
      recognizing: 'Identifying…',
      listeningCountdown: 'Listening ({s}s)…',
      identifying: 'Matching fingerprint…',
      cancelled: 'Recognition cancelled',
      notRecognized: 'No match found — ensure clear audio is playing in this tab',

      // Multi-Crate & Batch Transfer
      allCrates: 'All Tracks',
      defaultCrate: 'Default Crate',
      newCrate: '+ New Crate',
      renameCrate: 'Rename',
      deleteCrate: 'Delete Crate',
      save: 'Save',
      cancel: 'Cancel',
      batchSelect: 'Batch Select',
      exitBatch: 'Exit Batch',
      selectedCount: '{n} selected',
      selectAll: 'Select All',
      deselectAll: 'Deselect All',
      invertSelect: 'Invert',
      done: 'Done',
      newCratePlaceholder: 'New crate name for selected tracks…',
      importNewCrate: 'Import to New',
      removeFromSource: 'Also remove from "{name}" (move between crates)',
      addToCrate: '+ Add to Crate',
      moveToCrate: '→ Move to Crate',
      removeFromDefault: 'Remove from "Default Crate"',
      clearAll: 'Clear All',
      clearDefault: 'Clear Default',
      clearCrate: 'Clear Crate',
      confirmClear: 'Confirm Clear?',
      undoRestore: 'Undo Restore',
      crateEditorPlaceholder: 'Crate name, e.g. Deep House Warmup…',
      crateToolbarLabel: 'Quick Sort / Set Builder',

      // Sort, Wheel & Export
      sortRecent: 'Recent',
      sortKey: 'Key',
      sortBpm: 'BPM',
      sortSmart: 'Smart Set',
      wheelBtn: 'Wheel',
      wheelTitle: 'Camelot Key Wheel',
      wheelSub: 'Click any key sector to filter crate',
      wheelLegendPerfect: 'Same / Relative',
      wheelLegendSmooth: 'Smooth ±1',
      wheelLegendBoost: 'Boost +2 / Shift',
      clearFilter: 'Clear Filter',
      backfillBtn: 'Analyze Missing',
      analyzingProgress: 'Analyzing {done}/{total}…',
      exportBtn: 'Export',
      exportSummary: 'Export DJ Setlist',
      copyLinksBtn: 'Copy Links',
      localMatchTitle: 'Local Library Match (Playable in Rekordbox)',
      pickLocalDir: 'Select Local Music Folder',
      localRootLabel: 'Local Root',
      localRootPlaceholder: 'e.g. /Users/you/Music/DJ or D:\\Music\\DJ',
      localMatchEmpty: 'No local folder indexed · XML export falls back to online links',
      clearIndex: 'Clear Index',
      exportCsv: 'CSV Table',
      exportXml: 'Rekordbox XML',
      exportM3u8: 'M3U8 Playlist',
      exportTxt: 'Copy Tracklist',
      onlyMatches: 'Compatible Only',
      saveToNewCrate: 'Save as Crate',
      findMatches: 'Match',
      refTrack: 'Reference',
      openingTrack: 'Opener',
      fromPrevTrack: 'From Prev',
      analyzingAudio: 'Analyzing…',
      analyzeBtn: 'Analyze',
      matchedLocal: 'Local Matched',
      crateMatchesCount: 'Crate Matches ({n})',
      crateMatchesTitle: 'Harmonic matches in your crates',

      // Metadata
      energyTitle: 'Energy (1-5)',
      addTags: '+ Tags / Note',
      collapse: 'Collapse',
      djTagsLabel: 'DJ Genre / Vibe Tags',
      customTagPlaceholder: 'Custom tag…',
      addBtn: 'Add',
      cueNoteLabel: 'Cue / Mix Note',
      cueNotePlaceholder: 'e.g. Drop at 0:48, mixes well into 8A…',
      assignedCratesLabel: 'Assigned Crates',

      // Tracklist Scanner
      scanPageBtn: 'Scan Page Tracklist',
      pasteTextBtn: 'Paste Tracklist',
      pastedFromClipboard: 'Pasted from clipboard',
      clipboardEmpty: 'Clipboard is empty',
      parseTextBtn: 'Parse Text',
      pastePlaceholder: 'Paste YouTube description, comments, Reddit, or Bandcamp tracklist, e.g.:\n00:00 Fred again.. - Delilah (pull me out of this)\n04:15 Bicep - Glue\nA1. Mall Grab - Liverpool Street In The Rain',
      batchMatchBtn: 'Batch Match Previews + BPM/Key',
      cancelBatchBtn: 'Stop Batch Match',
      clearBtn: 'Clear',
      scannerReady: 'Ready',
      scannerEmpty: 'Click "Scan Page Tracklist" or "Paste Tracklist" to extract a full DJ set',

      // Local Audio Transposer
      transposerTitle: 'Audio Transposer',
      transposerSub: 'Local Pitch Shift & WAV Export',
      localOnlyBadge: '100% Local · No Upload',
      openInWorkbench: 'Open in Workbench (recommended so file picker stays open)',
      dropAudioTitle: 'Drop a local audio file here, or click to browse',
      dropAudioSub: 'MP3 / WAV / FLAC / M4A / AIFF / OGG · 100% local in-browser DSP',
      pickAudioBtn: 'Choose Audio File',
      changeAudioBtn: 'Change Audio',
      loadedAudio: 'Loaded: {name}',
      originalInfo: 'Original Track',
      semitoneControlLabel: 'Semitone Shift (-6 to +6)',
      targetKeyLabel: 'Target Key',
      noKeyDetected: 'Key not detected — use semitone slider',
      preserveTempoMode: 'Preserve Tempo (WSOLA)',
      preserveTempoSub: 'Keep original BPM & length',
      varispeedMode: 'Varispeed (Vinyl)',
      varispeedSub: 'Vinyl feel · zero artifacts',
      keyChangeLabel: 'Key Change',
      tempoDurationLabel: 'BPM / Duration',
      exportWavBtn: 'Export Transposed (.wav)',
      exportFileLabel: 'Output: {name}',
      renderingWav: 'Rendering WAV…',
      auditionPlay: 'Preview Shift',
      auditionOriginal: 'Preview Original',
      auditionPause: 'Pause Preview',
      decodingFile: 'Decoding & analyzing "{name}"…',
      exportedToast: 'Exported {name} ({size} MB)',

      // Settings
      showFloatingTrigger: 'Show floating preview trigger on text selection',
      autoPlay: 'Auto-play first match when card opens',
      regionPref: 'Catalog Region',
      regionAuto: 'Auto (CN / JP / EN)',
      regionCn: 'China (CN)',
      regionUs: 'United States (US)',
      regionJp: 'Japan (JP)',
      languagePref: 'Language / 界面语言',
      enabledPlatformsTitle: 'Visible Platforms (DJ Stores & Streaming)',
      enabledPlatformsHint: 'Choose platforms shown in preview cards, crates, and exports (min 1)',
      recEngine: 'Audio Recognition Engine',
      acrConfigTitle: 'ACRCloud Configuration',
      auddTokenTitle: 'AudD API Token',
      openConsole: 'Open Console ↗',
      getToken: 'Get Token ↗',

      // Common
      emptyLiked: 'No saved tracks yet — preview or identify a track and click 👍',
      emptyCrate: 'This crate is empty',
      close: 'Close',
      play: 'Play',
      pause: 'Pause',

      // Column Layout Switcher
      cols1Title: '1-Column View',
      cols2Title: '2-Column View',
      cols3Title: '3-Column View (Best in DJ Workbench)',

      // DJ Auto-Mix Crossfader
      autoMixPlay: 'DJ Auto-Mix',
      autoMixStop: 'Stop Mix',
      autoMixCrossfade: 'Mix',
      autoMixBassSwap: 'Bass Swap',
      autoMixBassSwapTitle: 'DJ Mixer Bass-Swap EQ: cuts incoming lows first, then smoothly swaps bass to prevent kick clash',
      autoMixBpmSync: 'Auto BPM',
      autoMixBpmSyncTitle: 'Automatically beatmatch incoming track BPM during crossfade and glide back naturally',
      autoMixMixNow: 'Mix Now',
      autoMixMixNowTitle: 'Jump to 2.5s before crossfade to instantly audition the transition into the next track',
      autoMixPrevTitle: 'Previous Track',
      autoMixNextTitle: 'Next Track',
      autoMixAuditionPair: 'Hear Mix',
      autoMixAuditionPairTitle: 'Jump to the outro of the previous track and audition the DJ transition into this track',
      autoMixPhaseLoading: 'Buffering deck…',
      autoMixPhasePlaying: 'Playing · Mix in {sec}s',
      autoMixPhasePlayingLast: 'Playing · Final track',
      autoMixPhaseCrossfading: 'Crossfading {pct}%',
      autoMixPhasePaused: 'Auto-Mix Paused',
      autoMixNeedTracks: 'Need at least 1 playable track in current crate',
      autoMixUpNext: 'Next',
      autoMixLastTrack: 'End of set'
    })
  });

  const KEY_RELATION_LABELS = Object.freeze({
    zh: Object.freeze({
      same: Object.freeze({ shortLabel: '同调', label: '同调完美匹配' }),
      relative: Object.freeze({ shortLabel: '大小调', label: '关系大小调切换' }),
      up1: Object.freeze({ shortLabel: '升能 +1', label: '升能平滑过渡 (+1)' }),
      down1: Object.freeze({ shortLabel: '降能 -1', label: '降能平滑过渡 (-1)' }),
      boost2: Object.freeze({ shortLabel: '提能 +2', label: '双步提能 (+2)' }),
      diagonal: Object.freeze({ shortLabel: '氛围斜切', label: '氛围斜切 (A↔B)' }),
      clash: Object.freeze({ shortLabel: '调性冲突', label: '调性跨度较大' }),
      unknown: Object.freeze({ shortLabel: '未分析', label: '缺少调性' })
    }),
    en: Object.freeze({
      same: Object.freeze({ shortLabel: 'Same Key', label: 'Same Key (Perfect)' }),
      relative: Object.freeze({ shortLabel: 'Relative', label: 'Relative Major / Minor' }),
      up1: Object.freeze({ shortLabel: 'Energy +1', label: 'Smooth Energy Up (+1)' }),
      down1: Object.freeze({ shortLabel: 'Energy -1', label: 'Smooth Energy Down (-1)' }),
      boost2: Object.freeze({ shortLabel: 'Boost +2', label: 'Energy Boost (+2)' }),
      diagonal: Object.freeze({ shortLabel: 'Mood Shift', label: 'Diagonal Mood Shift (A↔B)' }),
      clash: Object.freeze({ shortLabel: 'Key Clash', label: 'Key Clash' }),
      unknown: Object.freeze({ shortLabel: 'No Key', label: 'Key Not Analyzed' })
    })
  });

  const BPM_RELATION_LABELS = Object.freeze({
    zh: Object.freeze({
      exact_same: '同速',
      half: '半速可接 (×2)',
      double: '倍速可接 (÷2)'
    }),
    en: Object.freeze({
      exact_same: 'Same BPM',
      half: 'Half-time (×2)',
      double: 'Double-time (÷2)'
    })
  });

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    currentLang = normalizeLang(lang);
    return currentLang;
  }

  function t(key, vars = {}, langOverride = null) {
    const lang = langOverride ? normalizeLang(langOverride) : currentLang;
    const langDict = DICT[lang] || DICT[DEFAULT_LANG];
    let template = langDict[key];
    if (template === undefined) {
      template = DICT[DEFAULT_LANG][key];
    }
    if (template === undefined) {
      return String(key ?? '');
    }
    if (!vars || typeof vars !== 'object') {
      return template;
    }
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, varName) => {
      if (Object.prototype.hasOwnProperty.call(vars, varName) && vars[varName] !== undefined && vars[varName] !== null) {
        return String(vars[varName]);
      }
      return match;
    });
  }

  function applyDomTranslations(rootEl = typeof document !== 'undefined' ? document : null, langOverride = null) {
    if (!rootEl || typeof rootEl.querySelectorAll !== 'function') {
      return;
    }
    const lang = langOverride ? normalizeLang(langOverride) : currentLang;

    const applyToElement = (el) => {
      if (!el || typeof el.getAttribute !== 'function') return;
      const textKey = el.getAttribute('data-i18n');
      if (textKey) {
        el.textContent = t(textKey, {}, lang);
      }
      const placeholderKey = el.getAttribute('data-i18n-placeholder');
      if (placeholderKey) {
        el.placeholder = t(placeholderKey, {}, lang);
      }
      const titleKey = el.getAttribute('data-i18n-title');
      if (titleKey) {
        el.title = t(titleKey, {}, lang);
      }
      const ariaKey = el.getAttribute('data-i18n-aria-label');
      if (ariaKey) {
        el.setAttribute('aria-label', t(ariaKey, {}, lang));
      }
    };

    if (typeof rootEl.getAttribute === 'function') {
      applyToElement(rootEl);
    }

    const targets = rootEl.querySelectorAll('[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria-label]');
    for (let i = 0; i < targets.length; i++) {
      applyToElement(targets[i]);
    }

    if (typeof document !== 'undefined' && rootEl === document && document.documentElement) {
      document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    }
  }

  function inferKeyRelationCode(keyMatch) {
    if (!keyMatch || typeof keyMatch !== 'object') return 'unknown';
    if (keyMatch.code && KEY_RELATION_LABELS.zh[keyMatch.code]) {
      return keyMatch.code;
    }
    const short = String(keyMatch.shortLabel || '').trim();
    if (short === '同调') return 'same';
    if (short === '大小调') return 'relative';
    if (short === '升能 +1') return 'up1';
    if (short === '降能 -1') return 'down1';
    if (short === '提能 +2') return 'boost2';
    if (short === '氛围斜切') return 'diagonal';
    if (short === '调性冲突' || keyMatch.tier === 'clash') return 'clash';
    return 'unknown';
  }

  function formatKeyRelation(keyMatch, langOverride = null) {
    const lang = langOverride ? normalizeLang(langOverride) : currentLang;
    const code = inferKeyRelationCode(keyMatch);
    const table = KEY_RELATION_LABELS[lang] || KEY_RELATION_LABELS[DEFAULT_LANG];
    const entry = table[code] || table.unknown;
    return {
      shortLabel: entry.shortLabel,
      label: entry.label
    };
  }

  function formatBpmRelation(bpmMatch, langOverride = null) {
    if (!bpmMatch || typeof bpmMatch !== 'object') return '';
    const lang = langOverride ? normalizeLang(langOverride) : currentLang;
    const labels = BPM_RELATION_LABELS[lang] || BPM_RELATION_LABELS[DEFAULT_LANG];

    const code = bpmMatch.code || '';
    if (code === 'unknown') return '';
    if (code === 'exact_same' || code === 'half' || code === 'double') {
      return labels[code];
    }

    const rawLabel = String(bpmMatch.label || '').trim();
    if (rawLabel === '同速' || rawLabel === 'Same BPM') {
      return labels.exact_same;
    }
    if (rawLabel === '半速可接 (×2)' || rawLabel === 'Half-time (×2)') {
      return labels.half;
    }
    if (rawLabel === '倍速可接 (÷2)' || rawLabel === 'Double-time (÷2)') {
      return labels.double;
    }
    if (rawLabel) {
      return rawLabel;
    }

    if (typeof bpmMatch.deltaPct === 'number' && Number.isFinite(bpmMatch.deltaPct)) {
      const absPct = Math.abs(bpmMatch.deltaPct);
      if (absPct < 0.4) return labels.exact_same;
      const sign = bpmMatch.deltaPct > 0.05 ? '+' : '';
      return `${sign}${bpmMatch.deltaPct.toFixed(1)}%`;
    }
    return '';
  }

  global.QmpI18n = {
    DEFAULT_LANG,
    SUPPORTED_LANGS,
    DICT,
    normalizeLang,
    getLang,
    setLang,
    t,
    applyDomTranslations,
    formatKeyRelation,
    formatBpmRelation
  };
})(typeof window !== 'undefined' ? window : globalThis);
