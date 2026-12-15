# Privacy Policy — Quick Music Preview 划词试听

**Last Updated:** December 2026

Quick Music Preview ("the Extension") respects your privacy. This policy explains what data is processed when you use the Extension and how it is handled.

---

## 1. Data We Process (Only Upon Your Action)

- **Selected Text / Search Queries:** When you highlight text and click the preview button, press the keyboard shortcut (`Alt+Q` / `Option+Q`), use the right-click menu, or type a query in the popup, the query text is sent directly from your browser to public music metadata APIs (**Apple iTunes Search API**, **Deezer API**, **Songlink/Odesli API**, and **NetEase Cloud Music Search API**) solely to fetch 30-second audio previews and direct song links.
- **Tab Audio Snippets (Audio Recognition Only):** Only when you explicitly click **"听音识曲" (Audio Recognition)** in the extension popup, the Extension captures a 6-second audio snippet of the active browser tab and sends it to the **AudD Music Recognition API (`https://api.audd.io/`)** to identify the playing track. The audio snippet is discarded immediately after recognition. The Extension never records your microphone or captures audio in the background.

## 2. Local Storage

- Your preferences (floating button toggle, auto-play toggle, region preference, volume, and optional AudD API token) are stored in Chrome's `chrome.storage.sync`.
- Your liked tracks list ("👍 已点赞试听") is stored locally in `chrome.storage.local` on your device.
- We do **not** operate any backend server and do **not** collect, store, or have access to your data.

## 3. Data Sharing & Tracking

- We do **not** collect personally identifiable information (PII), browsing history, or analytics.
- We do **not** sell, rent, or transfer user data to third parties for advertising or profiling.

## 4. Contact

If you have questions about this Privacy Policy, please open an issue on the project's GitHub repository or contact the developer via the Chrome Web Store support tab.

---

# 隐私政策 — Quick Music Preview 划词试听

**最后更新：** 2026 年 12 月

Quick Music Preview（「本扩展」）重视您的隐私。本政策说明您在使用本扩展时涉及的数据处理方式：

1. **仅在您主动触发时发送的数据**：
   - **选中的歌名文字 / 搜索词**：仅当您主动点击悬浮试听按钮、使用快捷键、右键菜单或在弹窗内搜索时，该关键词会被发送至公开音乐接口（Apple iTunes、Deezer、Songlink/Odesli、网易云音乐）用于获取 30 秒试听片段及歌曲直达链接。
   - **标签页音频片段（仅听音识曲）**：仅当您主动点击弹窗内的「听音识曲」按钮时，本扩展才会采集当前标签页 6 秒音频并发送至 AudD 识曲接口（`https://api.audd.io/`）进行识别，识别完成后音频立即销毁。本扩展绝不调用麦克风，也绝不在后台静默录音。
2. **本地存储**：
   - 您的偏好设置（及可选填的 AudD Token）保存在浏览器 `chrome.storage.sync` 中；您的点赞收藏曲目仅保存在本地 `chrome.storage.local` 中。
   - 本扩展**无自建后台服务器**，不收集、不追踪您的浏览历史或任何个人身份信息，也不会向第三方出售数据。
