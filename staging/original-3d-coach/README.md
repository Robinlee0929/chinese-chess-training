# 原本 3D 棋盤的 AI 參考走法（U3-01C-0）

這是獨立分支的本機預覽，不是正式發布。沿用根目錄 `index.html`、`main.js` 與 Three.js 棋盤，沒有第二套 2D 棋盤，也不使用 PR #28 的固定六筆教學走法。

## 本機入口

由僅綁定 `127.0.0.1` 的白名單 HTTP server 開啟：

`http://127.0.0.1:64836/?aiCoach=preview`

本輪修復棋盤裁切，改用跟隨實際 Chrome 視窗的 `viewport: null` 預覽；舊 64831 不用於本輪複驗。桌面 AI 控制放在原側欄，手機使用固定區域與可收合說明，內容變化不縮減 Canvas。主動按「顯示整盤」可恢復目前預設視角的完整距離，保留方向及鎖定；平常旋轉、縮放與 Resize 不重設相機位置。最新證據見 VIEWPORT_FIX_REPORT.md、VIEWPORT_INDEPENDENT_REVIEW.md；較早報告仍保留作歷史。

一般網址不載入教練模組、不建立教練 Worker，也沒有隱藏答案。只有 `http:`、精確 `127.0.0.1`、單一 `aiCoach=preview` 同時符合才啟用；staging 仍被既有 Jekyll 設定排除。功能不依賴 localStorage 開關。

輪到玩家、正常人機對弈且沒有走棋動畫／對話框等阻擋時，按「AI 幫我想一步」。藍圈是起點，金圈是落點。這只是參考；玩家自己點棋子與落點，也可以走其他合法著。Esc／收起參考會清除標記。對手仍由原本 AI Worker 負責。

重新整理會結束這次記憶體中的教練請求。教練不寫儲存；原網站既有視角偏好與正常已完成對局保存契約不改變。

## 檔案

- `contract.mjs`：真實 Session timeline 重播、JSON wire contract、來源核對、合法性與有限事實。
- `coach-worker.mjs`：獨立 Worker 使用既有 `ai.js` 的 `review-v1`。
- `controller.mjs`：一次性請求、來源／Session 參照／revision、逾時、失效與錯誤處理。
- `preview.mjs`：原 3D scene 非點選標記、原生按鈕、簡短文字與焦點管理。
- `framing.mjs`：僅本機預覽的整盤包圍盒與安全區投影；不改棋子座標、棋規或儲存格式。
- `viewport-browser-test.mjs`：實際 Three.js 投影、八尺寸五視角、原生選棋、重載及行為故障注入。
- `coach-test.mjs`、`negative-test.mjs`、`browser-test.mjs`、`test-positions.mjs`：合成資料測試，永不被教學 UI 匯入。

## 驗證指令

在本工作樹執行，輸出路徑必須位於工作樹外。Chrome 用獨立 context；Browser plugin not available，依 frontend-testing-debugging skill 採現有 Playwright + 完整 Chrome。

```powershell
node --test staging/original-3d-coach/coach-test.mjs
node staging/original-3d-coach/negative-test.mjs C:/Temp/coach-negative-new
node staging/original-3d-coach/browser-test.mjs 'http://127.0.0.1:64836/?aiCoach=preview' C:/Temp/coach-chrome-new
node staging/original-3d-coach/viewport-browser-test.mjs 'http://127.0.0.1:64836/?aiCoach=preview' C:/Temp/viewport-chrome-new
```

`PLAYWRIGHT_MODULE` 可指定已安裝的 Playwright ESM 路徑。不自動安裝依賴。Server 啟動方式與凍結版本 manifest 位於交付的外部預覽資料夾。

詳見 DESIGN.md、TEST_REPORT.md、INDEPENDENT_REVIEW_GIT_BLOBS.md、OWNER_UAT.md（早期 INDEPENDENT_REVIEW 與 FINAL_RAW 報告保留歷史；原始來源與 Artifact 判定以 GIT_BLOBS 補審為準）。技術測試不代表孩子能獨立使用或教學成效成立。


