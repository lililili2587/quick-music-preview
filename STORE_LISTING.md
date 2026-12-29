# Chrome Web Store 上架文案与审核表单指南（v0.6.0）

以下内容可直接复制粘贴到 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)。

---

## 1. Store Listing（商店详情页）

### 扩展名称（Name）
`Quick Music Preview 划词试听`

### 简短描述（Summary — 132 字符以内，符合 Yellow Argon 审核规范）
- **中文**：DJ 划词试听与排歌工作台：30 秒本地波形与转调、模拟 DJ 混音连播、1-3 列歌单排歌、Camelot 调性轮盘与中英双语。
- **English**：DJ digging & set-prep workbench: local waveforms, live transpose, DJ Auto-Mix crossfader, 1-3 col crates, Camelot wheel & CN/EN UI.

### 详细介绍（Description — 中文版，符合 Yellow Argon 审核规范）
```text
专为 DJ 选曲、电音挖掘与音乐爱好者打造的浏览器试听与排歌工作台。在浏览乐评、歌单、社交媒体、黑胶曲目表或音乐论坛时，无需离开当前网页，即可完成「划词试听 → 实时对速 → 调性筛选 → 歌单编排 → 导出上机」全流程！

核心功能：

1. 划词极速试听、本地 DJ 交互波形与实时变速转调（Live Pitch ±8%）
- 选中网页上的「歌名 + 歌手」文字，点击悬浮试听按钮、右键菜单或快捷键（macOS：Option + Q，Windows：Alt + Q）即可立即播放 30 秒原声片段。
- 悬浮试听卡、弹窗试听区、每张歌单收藏卡片以及本地转调台全面配备 48 柱本地 DJ 交互波形（按低频能量着色区分鼓点与人声），支持点击任意位置直达跳转试听，播放进度实时平滑推进。
- 试听卡片与弹窗均内置实时 DJ 变速与转调条：支持 ±8% 速度微调、±6 半音实时试听转调（联动显示目标 Camelot 调性）、快进/快退 ±5 秒、Key Lock（变速不变调）以及输入目标 BPM 一键对速，试听阶段就能预演接歌节奏与调性。
- 内置独立后台音频引擎，在各类网页环境下均可稳定出声。

2. 本地音频转调台与 WAV 导出（100% 本机处理）
- 内置「转调台」面板：支持拖拽或选择本地音频文件，自动检测原始 BPM 与 Camelot 调性，按半音（±6 半音）或直接按目标 Camelot 调性进行保速转调（WSOLA）或变速转调（Varispeed）试听。
- 支持一键渲染并导出转调后的标准 WAV 文件，全程在浏览器本地完成，绝不上传任何音频。

3. 本地 BPM 与交互式 Camelot 调性轮盘
- 自动对试听音频进行纯本地 Web Audio 声学分析，实时估算曲目速度（BPM）与大小调 / Camelot 调性码（如 8A、11A、8B），无需额外接口密钥。
- 内置 12 小时 × 双环交互式 SVG Camelot 调性轮盘：直观显示歌单内每个调性的曲目数量与空缺；点击任意扇区即可高亮同调、大小调及平滑 ±1 过渡区，并即时筛选匹配曲目。

4. 多歌单（Multi-Crate）管理、1/2/3 列自由排歌视图与模拟 DJ 丝滑混音连播
- 歌单库与歌单扫描器均支持一键切换「单列 / 双列 / 三列」布局（大窗口工作台下三列排歌一览无余），海量曲目轻松浏览与编排。
- 内置双 Deck 模拟 DJ 混音连播（Auto-Mix）：按当前排好的歌单顺序自动连播，曲目切换时采用纯本地 Web Audio 等功率 Crossfade、DJ 混音台低音切频（Bass Swap EQ）与自动 BPM 对速衔接；每对相邻曲目还支持点「听衔接」直接跳至结尾 2.5 秒处即时预听两首歌的混音过渡手感。
- 支持创建、重命名与管理多个 DJ 歌单（如 Warm-up、Peak Hour、Closing），单曲可同时归属多个歌单，并支持从默认收藏或任意歌单批量移入/转移到目标歌单，清空歌单支持撤销还原。
- 每首收藏曲目支持设置 1–5 级 DJ 能量等级、自定义风格/场景标签及 Cue 混音备注。「综合排歌」引擎融合 Camelot 调性平滑度、BPM 速度衔接与能量递进曲线，一键生成流畅的 Set 排歌顺序。

5. 本机曲库匹配与可播放 DJ 歌单导出
- 支持通过浏览器本机目录选择器扫描你电脑上的本地音频文件夹（支持 WAV、FLAC、AIFF、MP3、M4A 等常见格式），智能模糊匹配收藏曲目。
- 一键导出包含真实本机文件路径、BPM、调性、星级（由能量等级映射）、标签与备注的 Rekordbox XML、标准 M3U8 歌单、CSV 表格或排歌文本，导入 DJ 软件即可直接加载播放。
- 本机目录扫描 100% 在设备本地完成，绝不上传任何音频文件或目录内容。

6. 全网页歌单批量扫描与剪贴板自动粘贴解析
- 一键扫描当前网页中的曲目列表（自动识别时间戳、编号与黑胶面号），点击「粘贴文本解析」即可自动读取剪贴板中的曲目列表并一键解析（仅在点击时读取，后台零监听）。
- 支持批量自动匹配 30 秒试听与 BPM/调性/波形，边听边一键收入当前歌单。

7. 中/英双语一键切换、自定义音乐平台与网页听音识曲
- 弹窗顶部与设置面板支持「简体中文 / English」一键实时切换，同步覆盖悬浮试听卡片、歌单工作台、扫描器与本地音频转调台。
- 可在设置中按个人习惯自由勾选要显示的买歌与试听平台按钮（涵盖主流流媒体与独立电子/黑胶音乐平台），自动解析具体单曲直达链接并支持纯净链接一键复制。
- 在播放音乐或视频的标签页点击「听音识曲」，采集 6 秒标签页音频即可识别曲目并分析 BPM 与调性（采集期间原网页正常出声）。

隐私保护：
本扩展无自建后台服务器，不追踪浏览历史；本机曲库扫描与音频分析 100% 在本地运行，歌单、标签与偏好设置均保存在你的本地浏览器中。
```

### 详细介绍（Description — English Version, Yellow Argon Compliant）
```text
A browser-based music digging and DJ set-prep workbench built for DJs, crate diggers, and music lovers. Go from discovering a track name on any webpage to previewing, pitch-matching, harmonic filtering, organizing crates, and exporting playable DJ playlists — without leaving your browser.

Key Features:

1. Instant Highlight-to-Preview, Local DJ Waveforms & Live Pitch/Transpose
- Highlight any "Artist - Track" text on a webpage and trigger a 30-second audio preview via the floating pill, context menu, or keyboard shortcut (Option + Q on macOS, Alt + Q on Windows).
- Interactive 48-bar low-frequency colored DJ waveforms rendered 100% locally via Web Audio across the floating preview card, popup player, every saved crate card, and the local transposer — click anywhere on a waveform to play & seek with smooth live playhead sweeps.
- Built-in DJ transport, pitch & transpose bar right inside the floating card and popup: ±5s skip, ±8% pitch slider with live effective BPM readout, ±6-semitone live preview transposition with target Camelot key readout, Key Lock (pitch preservation), and instant Target BPM matching.
- Powered by an isolated offscreen audio engine that plays reliably even on strict-CSP pages.

2. Local Audio Transposer & WAV Exporter (100% On-Device)
- Dedicated Transposer studio tab: drop or select local audio files, detect BPM and Camelot key automatically, audition ±6 semitone or target Camelot shifts in tempo-preserving (WSOLA) or varispeed mode, and export transposed WAV files completely offline in your browser.

3. Local BPM/Key Detection & Interactive SVG Camelot Wheel
- Analyzes preview audio 100% locally in your browser via Web Audio DSP to estimate tempo (BPM) and musical key with Camelot notation (e.g., 8A · A min) — no extra API keys needed.
- Interactive 12-hour × 2-ring SVG Camelot Wheel shows track counts per key at a glance; click any sector to highlight harmonically compatible neighbors (same key, relative major/minor, ±1 smooth shifts, +2 energy boost) and filter your crate immediately.

4. Multi-Crate Organization, 1/2/3-Column Grid Views & DJ Auto-Mix Crossfader
- Switch between 1-column, 2-column, and 3-column grid views across both the Crate Library and Tracklist Scanner (with a wide 1380px full-tab DJ Workbench) to arrange large sets effortlessly.
- Built-in dual-deck Web Audio DJ Auto-Mix player: play your ordered crate sequentially with equal-power crossfades (4s–10s), DJ mixer Bass-Swap EQ (low-shelf handoff to prevent kick clash), and automatic BPM beatmatching. Click "Hear Mix" on any adjacent pair or "Mix Now" to jump 2.5s before the transition and audition how two tracks blend together immediately.
- Create, rename, and organize unlimited DJ crates with multi-crate assignment, batch transfer out of the default library, scoped clear with persistent Undo/Restore, 1–5 DJ Energy ratings, vibe tags, Cue notes, and Smart Set Sequencing.

5. Local Music Folder Matching → Playable DJ Playlists (XML & M3U8)
- Index your local music folder on-device via Chrome's File System Access API (WAV, FLAC, AIFF, MP3, M4A, AAC, OGG) and fuzzy-match crate tracks to your local audio files.
- Export playable Rekordbox XML (`DJ_PLAYLISTS` with real `file://localhost/...` paths, BPM, key, energy-mapped star ratings, tags, and mix comments), UTF-8 `.m3u8` playlists, detailed CSV tables, or formatted setlist text.
- 100% on-device scanning — your local audio files and folder contents are never uploaded anywhere.

6. Full-Page Tracklist Batch Scanner & Auto-Paste Text Parser
- Scan the active webpage in one click to extract DJ tracklists (timestamps, numbered lists, and vinyl sides like A1/B2), or click "Paste Tracklist" to auto-fill copied text from your clipboard on demand and parse it instantly.
- Batch-resolve 30-second previews with BPM, Camelot key, and local DJ waveform detection, then audition and add tracks straight into your active crate.

7. Bilingual CN/EN UI Switch, Customizable Platforms & Tab Audio Recognition
- One-click Chinese / English interface switch right in the header and Settings — updates the popup workbench, floating webpage card, scanner, and local audio transposer live.
- Choose which streaming and DJ record store buttons appear across your preview card, crates, and exports in Settings, with automatic direct-track URL resolution and one-click clean link copy.
- Click Audio Recognition on any tab playing music or video to capture a 6-second snippet (without muting the page), identify the track, and analyze its BPM and key.

Privacy First:
No backend servers, no analytics, and no browsing history tracking. Local folder scanning and audio analysis run strictly on your device, and your crates stay locally in your browser.
```

### 分类（Category）
`Entertainment`（娱乐）或 `Productivity`（效率）

---

## 2. Privacy Tab（隐私权与权限审核说明 — 英文直接粘贴）

### Single Purpose Description（单一用途说明）
```text
A DJ and music lover's browser workbench to preview highlighted song names, recognize playing tab audio, analyze BPM and Camelot key locally, scan webpage tracklists, organize crates, and export playable playlists.
```

### Permission Justifications（逐项权限理由）

- **`activeTab`**
  ```text
  Used to inject the preview card or run the on-demand page tracklist scanner in the active tab when triggered by the user, and to identify the active tab for 6-second tab audio capture when the user clicks Audio Recognition.
  ```

- **`clipboardRead`**
  ```text
  Reads clipboard text ONLY when the user explicitly clicks the 'Paste Tracklist' button in the Tracklist Scanner to auto-fill the text box.
  ```

- **`clipboardWrite`**
  ```text
  Used to copy clean direct song URLs or formatted DJ setlist text to the user's clipboard when the user clicks a copy button or likes a track.
  ```

- **`contextMenus`**
  ```text
  Adds a right-click context menu item ("Preview selected song") when the user highlights text on a webpage.
  ```

- **`offscreen`**
  ```text
  Creates an offscreen document solely to play 30-second music preview audio (with live pitch and semitone transpose control) and run local Web Audio BPM/key analysis reliably across webpages with strict Content Security Policies (CSP).
  ```

- **`scripting`**
  ```text
  Dynamically injects the preview overlay and tracklist scanner scripts into already-open tabs when the user invokes the right-click menu, keyboard shortcut, or page tracklist scan before refreshing the page.
  ```

- **`storage`**
  ```text
  Stores user preferences (floating trigger, auto-play, region, volume, enabled platform buttons, optional recognition API credentials) in chrome.storage.sync, and stores user crates, liked tracks (with BPM/key/energy/tags/notes), and optional on-device local music filename index in chrome.storage.local.
  ```

- **`tabCapture`**
  ```text
  Captures a 6-second audio snippet from the active browser tab ONLY when the user explicitly clicks the "Audio Recognition" button in the popup to identify the currently playing song.
  ```

- **Host Permissions (`itunes.apple.com`, `*.mzstatic.com`, `api.deezer.com`, `*.dzcdn.net`, `api.song.link`, `music.163.com`, `api.audd.io`, `*.acrcloud.com`, and `<all_urls>` content script)**
  ```text
  The <all_urls> content script displays a lightweight Shadow DOM floating preview trigger when the user highlights song text on a webpage and responds to user-initiated page tracklist scans. Specific API and audio CDN host permissions are used solely to fetch 30-second song previews for local playback and BPM/Key analysis, resolve direct track URLs, and recognize user-triggered 6-second tab audio clips. Local music folder matching uses Chrome's File System Access API strictly on-device and never uploads any local files or directory contents.
  ```

### Remote Code（是否使用远程代码）
选择：**No, I am not using remote code.**

### Data Usage Disclosures（数据使用勾选）
- 勾选 **Website content**（仅因用户主动划词文字、主动扫描并批量匹配的曲目词以及主动点击听音识曲的音频片段会被发送至第三方音乐检索/识曲 API）
- 下方三个承诺复选框 **全部勾选**（不用于核心功能之外的用途、不出售、不用于信用评估/广告）。
