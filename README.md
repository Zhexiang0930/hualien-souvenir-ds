# 花蓮米與咖啡伴手禮產銷自動化系統（GitHub Pages 版：Python 在瀏覽器裡執行）

資料結構期末專題（東部產業自動化）。功能與 `souvenir_py`（Python 伺服器版）完全相同，
差別是 **不需要安裝、不需要開伺服器**：用 [Pyodide](https://pyodide.org)（編譯成 WebAssembly 的 Python）
直接在瀏覽器裡執行我們手寫的 Python 資料結構與演算法，所以可以放在 GitHub Pages，用一個網址就打開。

> 📖 **使用手冊網頁（四種語言、有截圖、支援手機）：https://zhexiang0930.github.io/hualien-souvenir-ds/guide/**　｜　系統右上角「📖 使用手冊」也能打開
> 🎞️ **期末報告簡報（網頁版，方向鍵換頁）：https://zhexiang0930.github.io/hualien-souvenir-ds/slides/**　｜　PowerPoint（含講稿備忘）：[slides/米與咖啡期末報告.pptx](slides/米與咖啡期末報告.pptx)
> 📄 文字版：[MANUAL.md](MANUAL.md)（每個分頁的產業問題、資料結構、時間複雜度、操作步驟，以及報告建議與常見問題）

## 功能亮點
- 13 個分頁涵蓋計畫書 25 項觀念；「一鍵自動化流程」把所有模組串成一天的產銷作業
- **⚡ 餘震事件**：隨機封路、倒貨架，所有演算法自動重算並比較震前震後
- **時間複雜度實測**：8 組「原始方法 vs 優化方法」，操作次數都是程式真的計數
- **自我檢測**：20 項隨機測試，用暴力解 / Bellman-Ford / 氣泡排序等交叉驗證
- 四種語言（右上角 🌐）、手機版（☰ 選單）、第二次開啟走離線快取（`sw.js`）

## 架構
```
index.html ─ js/boot.js ─ ① 載入 Pyodide（vendor/pyodide/）
                         ② 把 py/ 裡的 Python 檔放進 Pyodide 並 import bridge
                         ③ 載入畫面 js/api.js、js/ui/*.js
畫面按按鈕 → js/api.js → bridge.handle()（Python）→ ds/ 套件計算 → 回傳 JSON（含每一步的步驟）→ 畫面播放
```
| 資料夾 / 檔案 | 內容 |
|---|---|
| `py/ds/` | **全部資料結構與演算法（Python 手寫）**：structures、sorting、matrix、recursion、trees、selection、knapsack、graph、benchmark |
| `py/data.py` | 全系統共用資料 |
| `py/bridge.py` | 前端呼叫 Python 的入口（API 格式與伺服器版相同） |
| `py/test_ds.py` | 自我檢查：在 `py/` 資料夾執行 `python test_ds.py` |
| `js/boot.js` | 啟動流程與載入畫面 |
| `js/api.js` | 把 `DS.xxx()` 轉成對 Python 的呼叫 |
| `js/ui/` | 畫面（表格、SVG 繪圖、逐步播放） |
| `js/i18n.js`、`js/i18n-data.js` | 多語言：右上角可切換 繁體中文 / English / Bahasa Indonesia / Bahasa Melayu（選擇會記在瀏覽器） |
| `i18n/*.tsv` | 翻譯表（中文 ⇥ 英文 ⇥ 印尼文 ⇥ 馬來文）；改完執行 `python i18n/build.py js/i18n-data.js` 重新產生字典 |
| `guide/` | 使用手冊網頁：`index.html`、`guide.js`、`guide.css`、`content.js`（四語內容）、`img/`（各分頁截圖，四種語言） |
| `slides/` | 期末報告簡報：`index.html`（網頁版，21 頁）、`fonts/`、`img/`，以及 PowerPoint 檔 |
| `vendor/pyodide/` | Pyodide 314.0.8（MPL-2.0 授權），放在專案裡就不依賴外部 CDN |

## 放上 GitHub Pages（第一次約 5 分鐘）
1. 登入 https://github.com ，右上角「+」→ **New repository**。
   名稱例如 `hualien-souvenir-ds`，選 **Public**（免費帳號的 Pages 需要公開 repo），按 **Create repository**。
2. 在新 repo 的頁面點 **uploading an existing file**。
   把 `souvenir_web` 資料夾 **裡面** 的所有東西（`index.html`、`css`、`js`、`py`、`vendor`、`README.md`）一起拖進去
   （`index.html` 要在最上層，不要多包一層資料夾）。等上傳完，按 **Commit changes**。
3. 到 repo 的 **Settings → Pages**：Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾選 **/(root)**，按 **Save**。
4. 等 1～2 分鐘，網址會是 `https://你的帳號.github.io/hualien-souvenir-ds/`（Settings → Pages 上方會顯示）。

## 在自己電腦測試
不能直接雙擊 `index.html`（瀏覽器不允許網頁讀本機檔案）。在這個資料夾打開終端機：
```
python -m http.server
```
再用瀏覽器開 http://localhost:8000 。

## 小提醒
- 第一次打開會下載約 13 MB 的 Python 環境，載入畫面約 5～20 秒；之後瀏覽器有快取會快很多。報告前先打開一次。
- 建議用最新版 Chrome 或 Edge。
- 空白鍵 播放/暫停、← → 逐步；右上角「🖥 簡報模式」，Esc 離開；報告前按「全部重設」。
- 右下角「🐍 Python：函式名稱 / 毫秒」顯示每次呼叫的 Python 函式，可以指給老師看。
