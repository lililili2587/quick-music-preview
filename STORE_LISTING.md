# Chrome Web Store 上架文案与审核表单指南

以下内容可直接复制粘贴到 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)。

---

## 1. Store Listing（商店详情页）

### 扩展名称（Name）
`Quick Music Preview 划词试听`

### 简短描述（Summary — 132 字符以内）
- **中文**：划选网页歌名即刻 30 秒试听，支持听音识曲、模糊匹配、点赞收藏，以及 Bandcamp、Spotify、SoundCloud、网易云直达链接一键复制。
- **English**：Highlight any song title on the web for instant 30s audio previews, tab audio recognition, fuzzy search, and direct links to Bandcamp, Spotify, SoundCloud & NetEase.

### 详细介绍（Description）
```text
在逛乐评、歌单、社交媒体、Bandcamp 或论坛时看到歌名，不用切标签页就能立刻试听！

✨ 核心功能：
1. 三种极速划词试听
   • 选中网页上的「歌名 + 歌手」文字，点击悬浮的「♪ 试听」按钮即可播放 30 秒原声片段。
   • 支持右键菜单「♪ 试听选中歌曲」与快捷键（macOS: Option + Q / Windows: Alt + Q）。
   • 独立后台音频引擎，兼容 X/Twitter、GitHub 等高安全策略（CSP）网页。

2. 智能模糊搜索 + 多音源覆盖
   • 并行检索 Apple Music (iTunes) 与 Deezer 免费试听库，自动按中/日/英切换曲库区域。
   • 自动清洗曲目编号（如 A1. / 01.）、括号标注（如 (Mono Voice) / (Original Mix)）与干扰后缀，提高冷门/电音曲目命中率。

3. 跨平台具体单曲直达 & 一键复制纯链接
   • 自动解析 Bandcamp、Spotify、SoundCloud、网易云音乐、Apple Music、Deezer 的具体单曲页面链接。
   • 每个平台按钮旁配有图形复制按钮：找到具体歌曲链接即可一键复制纯 https:// 单曲链接；仅有搜索页链接时自动置灰禁用。

4. 👍 点赞收藏歌单
   • 试听时点击 Thumbs Up（👍）即可收藏歌曲并自动复制直达链接；在扩展弹窗中随时回放、单条复制或批量导出链接。

5. 🎙 网页听音识曲
   • 在任意播放音乐或视频的标签页打开插件弹窗，点击「听音识曲」即可采集 6 秒标签页音频识别曲目（采集期间网页正常出声），并自动匹配各平台直达链接。
   • 内置 AudD 免费试用通道，也支持在设置中填入个人免费 AudD Token（dashboard.audd.io）以获得更高额度。

🔒 隐私保护：
无后台服务器，不追踪浏览记录，收藏与设置仅保存在你的本地 Chrome 浏览器中。
```

### 分类（Category）
`Entertainment`（娱乐）或 `Productivity`（效率）

---

## 2. Privacy Tab（隐私权与权限审核说明 — 英文直接粘贴）

### Single Purpose Description（单一用途说明）
```text
Quickly preview highlighted song names on webpages, recognize music playing in the active browser tab, and provide direct song links to Bandcamp, Spotify, SoundCloud, NetEase Cloud Music, Apple Music, and Deezer.
```

### Permission Justifications（逐项权限理由）

- **`activeTab`**
  ```text
  Used to inject the preview card into the current tab when the user triggers the right-click context menu or keyboard shortcut, and to identify the active tab for tab audio capture when the user clicks Audio Recognition.
  ```

- **`clipboardWrite`**
  ```text
  Used to copy direct song URLs to the user's clipboard when the user clicks a copy icon button or the Thumbs Up button.
  ```

- **`contextMenus`**
  ```text
  Adds a right-click context menu item ("Preview selected song") when the user highlights text on a webpage.
  ```

- **`offscreen`**
  ```text
  Creates an offscreen document solely to play 30-second music preview audio reliably across webpages with strict Content Security Policies (CSP).
  ```

- **`scripting`**
  ```text
  Dynamically injects the preview overlay script into already-open tabs when the user invokes the right-click menu or keyboard shortcut before refreshing the page.
  ```

- **`storage`**
  ```text
  Stores user preferences (floating button toggle, auto-play, region, volume, optional AudD API token) and the user's locally saved Liked Songs list.
  ```

- **`tabCapture`**
  ```text
  Captures a 6-second audio snippet from the active browser tab ONLY when the user explicitly clicks the "Audio Recognition" button in the popup to identify the currently playing song.
  ```

- **Host Permissions (`itunes.apple.com`, `api.deezer.com`, `api.song.link`, `music.163.com`, `api.audd.io`, and `<all_urls>` content script)**
  ```text
  The <all_urls> content script displays a lightweight Shadow DOM floating preview trigger when the user highlights song text on any webpage. Specific API host permissions are used solely to fetch 30-second song previews (iTunes, Deezer), resolve direct cross-platform song URLs (Songlink, NetEase), and recognize user-triggered 6-second audio clips (AudD).
  ```

### Remote Code（是否使用远程代码）
选择：**No, I am not using remote code.**

### Data Usage Disclosures（数据使用勾选）
- 勾选 **Website content**（仅因用户主动划词文字和主动点击听音识曲的音频片段会被发送至第三方音乐检索/识曲 API）
- 下方三个承诺复选框 **全部勾选**（不用于核心功能之外的用途、不出售、不用于信用评估/广告）。
