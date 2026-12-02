# U3-01C-1 Independent Technical Review

INDEPENDENT_REVIEW=PASS
NEW_UNRESOLVED_P1_P2=0
FEATURE_DEFAULT=OFF
RELEASE_OR_ENABLE_AUTHORIZED=NO
CHILD_UAT=NOT_RUN
TEACHER_UAT=NOT_RUN

本結論僅支持建立新的 Draft PR。未執行 Merge、Pages Deploy、正式啟用、回滾、Issue #22 HTTP 探測或其他工作樹修改。本機 PASS 不等於 GitHub CI PASS。

## 版本與審查範圍

Base: bec21475f82a676e96e1487f0421f3101a7e78d1
PR #30 原型: dcfec9da5c8940241945bebcfbfaf20229e72f85（保持不變）
實際測試 Runtime tree: 2e14b2912a923f47a3dbf5a95fad3a18ca3cb5c0
含最終測試與三份設計／啟停／UAT 文件的 tree: 6e216c199175b7d2e364a6531b315a16ad346c40

以原始 Git Blob bytes、OID、SHA-256 核對。v4 的既有 304 個檔案全部與 v2 raw bytes 一致，只新增四個 staging 文件／測試，無刪除。七個 Runtime 檔案亦與報告產生時工作樹逐位元組相同。每個 OID／大小／SHA-256 列於 final-source-binding.json。之後若 Runtime 或測試斷言改動，本結論須重新綁定並驗證受影響項目。

| Runtime 檔案 | Git Blob OID | SHA-256 |
| --- | --- | --- |
| main.js | 915145074af88409dde91fafdf1ae6ea60cb5116 | a7b9f5096515e7c1b6ab435a43b71edf9eb25b392d5975a3e649462c60a26cf7 |
| ai-coach-config.js | ef0c98f3899b4cffa74e02ad4759eb60dec1e729 | b2b7c053f278b39c5444b694c90af43ef1aafa9366c74d11547d6d047267bee6 |
| ai-coach-contract.js | f06c30e11a3fb96aa128ea9068d448109f7159ab | 692984cff95863ee3e66902db37a8140bd8861bc61b1ea1343305f251665cd08 |
| ai-coach-controller.js | 04f3a949f8c92a0dc72ca201173edaaa129e5bd3 | 00446b5d6b83aa8a58f7191db423b0d2ccb8266f84e5bac133ae5bc0061a6af7 |
| ai-coach-worker.js | c5e6eac5cdc1f04caea246440e2e1c17aa9c575d | dc8e8b05f675b5a6981166af7014af9b7cbbc53eb0b99d7080bd8b1e837bb2d7 |
| ai-coach-ui.js | a2c80c0ad17947cf54fd7e64a090d44c57cc745e | 5c1c7732b0ddde0cad5104762529f923db50e2169031768e049544148644c472 |
| ai-coach-framing.js | 6fc82eee50ab9cd80b1af504a5208b705e5c0764 | 59e7d04386908712b16e9c6d8c8fc24e36e2b567f8f1c18d9bc7d3541a6a841c |

## 程式與安全判斷

1. 靜態 release-controlled AI_COACH_ENABLED=false。main 初始化原有棋盤後，才動態匯入 config；只有嚴格 boolean true 才載入 UI。UI 與 Worker 各自再守門。公開 query、localStorage、window 偽造旗標不能啟用。OFF 只載入小型 config，不載入教練 UI／controller graph、不建立教練 Worker、不產生走法。直接手動啟動 OFF Worker 亦拒絕有效請求。這是受信任同源程式的發布開關，不是抵抗任意同源惡意 JavaScript 的權限邊界。
2. 延續 PR #30 的 JSON-only 請求、Session／模式 revision／來源 key／一次性 ticket、結果消耗及取消檢查；教練 Worker 與原 AI 對手獨立。來源棋面與可驗證 Session-root 歷史為唯讀快照，候選由正式棋規再次驗證。沒有偽造完整前史或棋譜身分，沒有將搜尋分數解釋成教學理由。
3. 只有明確要求才顯示參考，原 3D 棋盤與正常行棋保持自主；有限吃子／將軍／立即回吃事實與最佳性分開。未自動提交走棋。取消、下一步、對話框、換局／換色／離開與失效結果會清除或拒絕舊標記。
4. 取景、全盤顯示、手動偏好、UI 重排與焦點沿用已修復原型。原世界座標、棋規、AI 對手及儲存 Schema 的邏輯未修改；正常模組差異為既有 cache query 更新，main 是核准整合差異。原棋盤使用者 viewPrefs 是既有正常視角保存，不代表教練新增筆記／棋譜儲存。

## 已修復 P2：可選 config 失敗阻斷原棋盤

v1 在 main 頂端 static import config，config 404 或缺少 export 使原棋盤無法初始化（__chess=false、canvas=0），即使功能原本 OFF 也受影響。確認為 P2 可用性回歸。原 JSON、兩張截圖與 v1 raw source 均保留，未改記 PASS。v2 將 import 移至正常初始化後並 catch，嚴格 true 才繼續。獨立 Chrome 對 404、語法錯誤、缺少 export、字串 true 的四項注入，均實際完成正常玩家選棋走棋及 AI 對手回覆，且沒有教練 UI 或 Worker，判定修復有效。

## 驗證：獨立執行與核對既有證據分開

| 驗證 | 結果 | 執行／核對方式 |
| --- | --- | --- |
| 教練 Node | 28 PASS／0 FAIL／0 skipped | 本 Reviewer 在 source-v2 獨立重跑 |
| Node 故障注入 | 13／13 有效 | 獨立重跑；載入成功後由行為斷言檢出 |
| 獨立 Chrome | 10 正向 PASS、2／2 負控有效、errors=[] | 本 Reviewer 的隔離完整 Chrome 158；桌面／手機、OFF、config 故障、ON 子路徑真 Worker |
| 原 27 套 Node | 667 PASS／0 FAIL／0 skipped | 核對實作者 v2 原始執行與來源綁定；未重複跑 |
| 原 AI 教練 Chrome | 34 PASS、7／7 有效 | 核對 coach-chrome-v4/results.json 最終 Runtime Hash |
| Viewport Chrome | 14 組 PASS、8／8 有效 | 核對八尺寸×五視角／3,600 次原生交點操作及 Hash |
| 新 OFF／ON Release Gate | 11 PASS、5／5 行為負控有效 | 核對 release-gate-v2/results.json、最終 test raw bytes |
| 真 Worker 延遲／儲存補驗 | 9 PASS（完整最新執行） | 核對 integration-diagnostic-pass.json 與不放寬斷言的診斷腳本差異；首次逾時另列 |
| Cache | 原工具 5 PASS；--check PASS | 核對實作者；另獨立證明 OFF→ON→OFF 必須 bump，完整回復 bytes |
| Jekyll Artifact | 80 檔／76 Runtime，staging 排除 | 獨立逐位元組核對真正 site-v2 與 raw Blob、approved manifest |
| AST 依賴 | 66 第一方 module／141 edge PASS | 核對完整實作與結果；既有 pinned Three CDN 明確列為 Base 不變例外 |
| 其他工作樹／Snapshot | 23 工作樹、4,279 檔、148 Snapshot unchanged | 獨立 deepEqual 全份前後 raw-hash 紀錄；QA_HANDOFF 未變 |

各測試集合重疊，不相加宣稱獨立覆蓋總數。獨立負控以繞過 main/UI 守門及繞過 Worker OFF 拒絕兩項驗證：模組與棋盤均成功初始化，分別由 OFF_NO_UI 與 OFF_WORKER_SEARCH_REJECTED 行為斷言捕獲，沒有把匯入錯誤當成功。

獨立 Chrome 子路徑使用 http://127.0.0.1:64844/chinese-chess-training/，真 Worker URL 同前綴，實際動態搜尋及取消正常，不自動行棋。ON 是本機白名單 Server 對唯一 config false→true 的合成 overlay；儲存的 Artifact 與工作樹仍 OFF。未存取正式站。1651×785 與 390×844 截圖已視覺核對，桌面紅方底線完整可見；不能據此宣稱真機觸控或孩子易用性已通過。

## Artifact／Cache 與啟停計畫

Jekyll Safe Build 的核准清單從原 74 檔增加六個正式 coach 模組為 80 檔；Runtime 從 70 增為 76。每個 Runtime 均直接比較 raw Buffer 與 SHA-256，沒有文字解碼相等或 CRLF/LF 正規化。LICENSE 保持 Git Blob bytes。staging、測試與 QA 文件不入 Artifact。

目前 OFF Cache 為 6a4ad6174a。獨立外部拷貝證明改成 true 後原 --check 失敗，bump 產生 97484776b2；改回 false 後再檢查失敗，bump 回復 6a4ad6174a，304 個檔案完全回復。97484776b2 只是外部啟停演練值，不是核准發布版本或實際功能啟用。

RELEASE_PLAN.md 明確要求 Owner 另行核准發布／啟用；啟用時審查 static true、bump cache、完整測試與單一一致 Artifact，再確認實際 Pages SHA／檔案。停用同樣走 false＋新 cache＋核准發布，操作者需重新載入／關閉既有 ON 頁面。沒有即時遠端 kill switch，已開啟的 ON 分頁在重新載入前可保有舊程式。回復只可由 Owner 核准，不自動 Deploy 或 Rollback。本審查認為此限制已如實揭露，對預設 OFF Draft 不構成阻擋。

## 歷史失敗與補驗判斷

額外相關套件維持 96 PASS／1 FAIL／0 skipped，原因為既有 pointerSafety VM fixture 缺漏，Base 亦有相同失敗。正式測試未刪除、skip 或放寬；外部補足真實 fixture 後的 9 PASS 是另一份歷史診斷，不得改寫成 97／97。建議另立 test-only 維護 Issue，補實際介面並保留有效負控；本輪未擅自建立 Issue。此已重現於 Base 的 fixture 缺漏，並非本次新增產品缺陷；結合本次原生 Chrome 點選及 pointer 相關負控，對本次預設 OFF 整合 Draft 不構成 P1/P2 阻擋。

原 integration-v2 第一組 close 通過，第二個全新 context 在執行 new-game 動作前等待初始化 idle 超過 30 秒。原 integration-final-failure.json 與腳本保留。診斷版本只增加 console／network／狀態與截圖蒐證，保留原 idle predicate、30 秒及九組行為斷言，對相同 v2 Runtime 完整重跑 9 PASS。最新完整執行可支持此功能 Gate PASS，但精確首次逾時原因尚未確認，不能宣稱已證明是 CDN、環境或產品問題，不能說首次失敗未發生，也不能宣稱初始化可靠度 100%。其他原始 Chrome 正向、幾何與獨立驗證已完成，未再為取得表面穩定而無理由重跑。

另保留 v3 release test 括號語法錯誤與日誌（不算有效負控），原本過嚴 AST CDN 政策誤判及明確 allowlist 修正紀錄、sandbox 網路／時序例外、先前 CRLF/archive 驗證器問題、PR30 六檔尾端空白警告、原先四項 BASELINE_FAIL、焦點／重置／取景歷史與 HTTP503。沒有覆寫原結果。PR30 不因新部署檔的格式整理而被改動或重新描述為無歷史警告。

## 剩餘風險與非宣稱範圍

- review-v1 是有限搜尋（3 ply、1200ms budget，外層 6000ms watchdog）；只提供合法候選及有限棋規事實，不證明最佳著／完整戰術／必勝。Session-root 之前的完整歷史不可假裝已知。
- 保留首次 idle timeout 原因未確認及既有 pinned Three.js CDN 外部載入依賴；尚未做長期可靠度、壓力及不同瀏覽器全面驗證。
- 真機、螢幕閱讀器／完整輔助科技、真實 BFCache、長期效能、孩子／老師 UAT、教學成效未驗證。自動化鍵盤／焦點與 Owner 原型回報不能代替真人結果。
- 已有 Owner 對 PR30 AI 建議可接受、viewport 修復 PASS_OWNER_REPORTED；新 C1 預覽仍需 Owner 操作確認，不能轉換為 CHILD_UAT 或 TEACHER_UAT PASS。
- PR #21 原發布驗收仍 BLOCKED_PRODUCTION_ACCEPTANCE；Issue #22 OPEN，未重新探測 HTTP。PR #28／#30 保持 Draft。

## 最終建議

可在來源與本報告 Hash 綁定一致的條件下建立新的 Draft PR，保留預設 OFF。沒有發現未解 P1/P2。此不是 Merge、發布、正式啟用或回滾授權，也不把本機結果稱為 GitHub CI PASS。最終 Commit 由實作者再以 Git Blob OID／SHA-256 對照本報告七個 Runtime 與完整 source-v4 manifest；若僅新增報告文件，可沿用 Runtime 結果但須完整列明新文件。

證據索引：INDEPENDENT_EVIDENCE_INDEX.json；來源綁定：final-source-binding.json。所有原始記錄保存在工作樹外，未覆寫歷史版本。
