# CHESS-TRAINING-01　個人練習候選版

## Owner 本機驗收

需要 Node 22。雙擊同目錄的 `preview.cmd`，或在根目錄執行 `node tools/training/preview.mjs`，開啟 [本機驗收頁](http://127.0.0.1:41772/uat/)。只綁定 IPv4 loopback。獨立瀏覽器設定檔最方便重測。請勿輸入正式站資料。原站的 Three.js 需要網路。關閉命令視窗會停止手動啟動的伺服器。

右下「驗收時鐘」只存在於本機 /uat/。從那裡下載四道相同棋面、不同 ID 的操作樣題，或用自己的離線測試題庫。按時鐘會重新載入，偏移只在這個分頁保留，資料則由同一個本機來源共用。請在完成一題後才調時間。時鐘歸零不會回寫日期，向前測完建議用新設定檔。

1. 我的殺局 → 匯入 JSON → 選樣題 → 確認匯入。對 A 按「加入錯題本」，打開「今日練習」，應見 A 排在前面。預設每天十題，其中三題可首次完成。
2. 開始今日練習。樣題的紅車從畫面右側吃掉同一路底線黑卒。依視角方向可能相反。應見獨立完成、第 1 階與下次時間。
3. 重新練習並同日再完成 A，時間與階段應保持。按「下一題」進 B。
4. 把左側紅兵向前一步，應顯示合法但未符合錄製答案。再用紅車完成。B 應進入錯題本，十分鐘後可複習。
5. 手機直向按下一題進 C，主動要提示再完成。確認第 0 階與隔天複習。回今日練習，本輪不會循環。
6. 重新整理，從錯題本依「未分類」找 B。按驗收時鐘 +10 分，回今日練習，B 應可重練。可用「稍後再練」中止。
7. 時鐘 +1 天，從題單選 A 再獨立完成，確認第 2 階、三天後再來。可依次 +3、+7、+14、+30 天並完成 A，驗證第六次熟練。主動練 A 未符合後完成，應重新收錄。
8. 老師與家長區核對統計。展開每日題數與排程備份，調整上限，匯出 JSON。移出 B，還原時先預覽取消，確認 B 未變。再次匯入確認覆寫後應復原。移出只取消收錄，保留已排定的複習。
9. 在題庫刪除 B，核對錯題本和題單。再還原同檔時應提示缺題且不會建題。另開分頁試寫，應有提示，第一頁返回棋局後再試。
10. 在手機或平板檢查提示、稍後再練、下一題、返回題庫、返回棋局。記錄觀察與待修項。Owner、孩子、老師各自驗收，尚未簽核。

## 資料與決策

* 題庫與 analytics v1 原樣保留。只處理已存題目。沿用 beginPracticeAttempt、recordPracticeHintRequest、finalizePracticeAttempt 及 recordAttempt。開始只更新既有開始計數。練習時不能用一般悔棋，逐步提示累計至同次結束。重新開始、離開、稍後再練會把進行中的一次記為中止，不升級、不推遲到期。關頁或重載不臆測完成。若中止前出現未符合著法仍收錄。只判定錄製路線，非法著法不算合法替代。
* `chinese-chess-training:schedule:v1` 存 version、sequence、limit、newLimit 與 records。每筆以既有 ID、建立時間及正規化棋面、輪走方、著法座標識別。內容碼可逆，備份請視同個人資料。標題、標籤和筆記不影響身分。每次比對現存題庫；刪除及新匯入會清理同 ID 舊排程。無排程的舊題不推算歷史日期或熟練度，與新題共用首次完成配額。手動加入只將無排程題設為可練，不提前既有到期日。
* 預設 10/3，可設 1 至 100 題，新題 0 至每日上限。到期的錯題本優先，再依到期時間、尚未排程題庫順序。超額到期題仍單列。每日完成以當地日期內完成的不同現存題目計，含自主練習，進度分母是已完成加目前排入且今天未完成的題數。十分鐘重練不再占一格。每輪固定 ID 清單，跨日重開。日期換日以裝置本地午夜為界，使用當前時區重新分組，以 UTC ISO 時刻判斷到期。間隔以完成地當地日曆加 1、3、7、14、30 天，保留當地鐘點，夏令時間可改變實際小時數。截止時間不隨旅行移動。第六次合資格完成進入熟練，與段位無關。
* 未符合優先於提示，完成後分別歸零並延後十分鐘、隔日。提前完成只計統計，不改到期日。獨立率分母為所有完成，延遲率分母為第 1 至 5 階合資格到期後的完成，分子都要求沒有提示與未符合。提示次數含中止。錯題回收計發生未符合並完成後，再到期獨立完成的次數。只計目前相符排程，零分母不顯示百分比。
* 本機以 Web Locks 在題庫／已儲存編題期間限制單一寫入者。無鎖、異動、損壞時停止寫入。舊版不理會鎖，故在每次寫前、寫後比對四鍵快照，監聽 storage 事件。localStorage 沒有跨分頁交易，舊版在檢查與寫入之間競寫仍有風險。使用前請關閉舊頁。未引進 IndexedDB，因為它也無法與既有 localStorage 做同一交易。
* `:pending` 先記 UUID、序號、練習、analytics 前值及原題計數，再寫原統計、完成數與排程。重播以原 recordAttempt 重算後值，逐一比對，只補未完成步驟。序號防重播，不靠十筆摘要。回讀成功才清 journal。失敗回題庫按「重試儲存」，寫 journal 前即失敗只保留本頁記憶體，請先釋放空間再重試，勿關頁。已有衝突則保留資料，勿強制覆寫。無法辨認的外部異動需人工核對。
* 備份格式 chinese-chess-training-schedule v1，含個人設定與有效排程，序號固定輸出 0，還原保留本機序號。上限 1 MiB，嚴格檢查 UTF-8、重複鍵、結構、計數、階段與時間。整份先驗證，僅在確認後配對 ID 和內容，綁回目前建立時間，略過缺題或內容變更者。備份不含原題庫、歷史統計及未決 journal，請另存殺局 JSON。

## 重現

在乾淨 Git 工作樹使用 Node 22.23.2。測試輸出目錄必須是新的，位於工作樹之外。

```powershell
node --test puzzle-training-test.mjs
node tools/training/review.mjs
node tools/bump-cache.mjs --check
npm ci --ignore-scripts --prefix tools/pr32-ci
node tools/pr32-ci/node_modules/playwright/cli.js install firefox
$env:PLAYWRIGHT_MODULE=(Resolve-Path tools/pr32-ci/node_modules/playwright/index.mjs).Path
# 另一路執行 preview.cmd。根路徑使用未注入時鐘的 Runtime
$env:TRAINING_BROWSER='chrome'
node tools/training/browser.mjs http://127.0.0.1:41772/ ../training-chrome
$env:TRAINING_BROWSER='firefox'
node tools/training/browser.mjs http://127.0.0.1:41772/ ../training-firefox
```

每個瀏覽器獨立執行，預算 210 秒。共用回歸按 .github/workflows/feature-validation.yml 使用 base 的 tools/feature-ci/run.mjs，先 prepare 再 verify。新根目錄測試由 expanded 收集。瀏覽器目前只在本機明確呼叫，需另審 base 政策才有 Hosted 覆蓋。正式 runtime 排除 tools 及 mjs。
