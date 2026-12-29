# Privacy Policy — Quick Music Preview 划词试听

**Last Updated:** December 2026 (v0.6.0)

Quick Music Preview ("the Extension") respects your privacy. This policy explains what data is processed when you use the Extension and how it is handled.

---

## 1. Data We Process (Only Upon Your Action)

- **Selected Text / Search Queries:** When you highlight text and click the preview button, press the keyboard shortcut (`Alt+Q` / `Option+Q`), use the right-click menu, type a query in the popup, or run batch preview matching on a scanned tracklist, the query text is sent directly from your browser to public music metadata APIs (**Apple iTunes Search API**, **Deezer API**, **Songlink/Odesli API**, and **NetEase Cloud Music Search API**) solely to fetch 30-second audio previews and direct song links.
- **Tab Audio Snippets (Audio Recognition Only):** Only when you explicitly click **"听音识曲" (Audio Recognition)** in the extension popup, the Extension captures a 6-second audio snippet of the active browser tab and sends it to the user-selected recognition API (**ACRCloud** `https://*.acrcloud.com/v1/identify` or **AudD** `https://api.audd.io/`) to identify the playing track. The audio snippet is discarded immediately after recognition. The Extension never records your microphone or captures audio in the background.
- **Full-Page Tracklist Scanning & On-Demand Clipboard Auto-Paste (Local Only):** When you click **"扫描当前网页歌单" (Scan Page Tracklist)**, the Extension parses visible tracklist text locally inside the active webpage tab. When you explicitly click **"粘贴文本解析" (Paste Tracklist)** or **"重新粘贴" (Re-paste)** in the Tracklist Scanner, the Extension reads clipboard text strictly on that click to auto-fill the tracklist parser box and never monitors or reads your clipboard in the background. Page or clipboard content is never sent to any developer server; only individual track queries you explicitly preview or batch-match are queried against the music metadata APIs above.
- **Local Music Folder Scanning (100% On-Device):** When you choose a local music folder to match your crates for playable DJ playlists (Rekordbox XML / M3U8), the Extension uses Chrome's local **File System Access API** (`showDirectoryPicker`) strictly on-device to read audio filenames, relative paths, and file sizes. **The Extension NEVER uploads any local audio files, audio contents, or directory listings to any server or third party.** All matching and playlist XML/M3U8 generation runs 100% locally in your browser.
- **Local Audio Analysis, DJ Waveforms, Auto-Mix Crossfading & Transposition (100% On-Device):** BPM/musical key (Camelot) detection, 48-bar low-frequency colored DJ waveform generation, dual-deck Web Audio Auto-Mix crossfading (Bass-Swap EQ & BPM sync), real-time preview transposition (±6 semitones), and local audio file pitch-shifting & WAV export run 100% locally in your browser using the Web Audio API. Imported local audio files are never uploaded to any server or third party.

## 2. Local Storage

- Your preferences (interface language CN/EN, floating button toggle, auto-play toggle, region preference, volume, selected music platforms, and optional recognition API credentials) are stored in Chrome's `chrome.storage.sync`.
- Your multi-crate library (`crates` and `likedTracks`, including DJ energy ratings, tags, cue notes, BPM/key metadata, and local waveform arrays) and your optional local music folder filename index (`qmpLocalLibrary`) are stored locally in `chrome.storage.local` on your device. You can clear the local folder index or crates at any time inside the Extension.
- We do **not** operate any backend server and do **not** collect, store, or have access to your data.

## 3. Data Sharing & Tracking

- We do **not** collect personally identifiable information (PII), browsing history, or analytics.
- We do **not** sell, rent, or transfer user data to third parties for advertising or profiling.

## 4. Contact

If you have questions about this Privacy Policy, please open an issue on the project's GitHub repository or contact the developer via the Chrome Web Store support tab.

---

# 隐私政策 — Quick Music Preview 划词试听

**最后更新：** 2026 年 12 月（v0.6.0）

Quick Music Preview（「本扩展」）重视您的隐私。本政策说明您在使用本扩展时涉及的数据处理方式：

1. **仅在您主动触发时发送的数据**：
   - **选中的歌名文字 / 搜索词**：仅当您主动点击悬浮试听按钮、使用快捷键、右键菜单、在弹窗内搜索或对扫描到的曲目列表执行批量试听匹配时，该关键词会被发送至公开音乐接口（Apple iTunes、Deezer、Songlink/Odesli、网易云音乐）用于获取 30 秒试听片段及歌曲直达链接。
   - **标签页音频片段（仅听音识曲）**：仅当您主动点击弹窗内的「听音识曲」按钮时，本扩展才会采集当前标签页 6 秒音频并发送至您选择的识曲接口（ACRCloud 或 AudD）进行识别，识别完成后音频立即销毁。本扩展绝不调用麦克风，也绝不在后台静默录音。
2. **100% 本机处理（绝不上传）**：
   - **本机音乐目录扫描与匹配**：当您主动选择本机音乐文件夹以导出可直接播放的 Rekordbox XML / M3U8 歌单时，本扩展仅通过 Chrome 本机 **File System Access API**（`showDirectoryPicker`）在您的设备本地读取音频文件名、相对路径与文件大小，**绝不会上传任何本地音频文件、音频内容或目录信息至任何服务器或第三方**。
   - **网页歌单扫描、剪贴板手动触发粘贴、BPM/调性/波形分析、模拟 DJ 混音连播与本地音频转调导出**：网页曲目提取、BPM/Camelot 调性识别、48 柱本地 DJ 波形计算、双 Deck 本地 DJ 混音连播（含低音切频与自动对速）、试听实时转调（±6 半音）以及本地音频文件转调与 WAV 导出均 100% 在浏览器本地完成，绝不上传您的音频文件。仅在您主动点击歌单扫描器中的「粘贴文本解析」或「重新粘贴」按钮时，扩展才会读取一次剪贴板文本用于自动填充输入框，绝不在后台监听或读取剪贴板。
3. **本地存储**：
   - 您的偏好设置（含中/英界面语言、自定义显示平台、音量及可选识曲配置）保存在浏览器 `chrome.storage.sync` 中；您的多歌单收藏库（含 DJ 能量等级、标签、备注、本地波形与分析结果）及可选的本机目录文件名索引仅保存在本地 `chrome.storage.local` 中，随时可一键清除。
   - 本扩展**无自建后台服务器**，不收集、不追踪您的浏览历史或任何个人身份信息，也不会向第三方出售数据。
