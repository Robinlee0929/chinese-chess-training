# 發布與雙平台品質 Gate

正式必要條件不變：完整來源、全部必要測試、回歸、瀏覽器、負向控制、安全、證據完整性、獨立 Oracle 及 Owner 發布核准。任何必要 FAIL/缺證都 HOLD/Exit 1；Owner 不能覆蓋必要失敗。Gemini/ChatGPT/Codex 報告不是必要核准欄位。

單次證據：tools/qa/evidence.mjs 的 inspectEvidence/assessRelease；入口 gate-cli.mjs。schema2 UUID、來源 SHA/Manifest、實際命令、suite metadata、Log hash、TAP/瀏覽器結果及精確檔案集合互相核對。全套 26 個 ID 必須唯一、完成、Exit0、PASS，沒有 skip/cancel/unavailable。完成後 24 小時內有效，過期重新執行。封存前檢查內容，封存後驗證 Manifest，搬移後再驗同一契約。

Task006/007：診斷分類、圖形覆寫及 runtime 強制偏好被正式 Gate 拒絕；即使自然語言或 status 寫 PASS 也不能轉成正式證據。D01–D05 保留，X 系列新增聯合控制。正常完整的單次測試沒有 Owner 發布核准時應只因 OWNER_APPROVAL 而 HOLD/Exit1。

新增聯合品質 Gate：tools/qa/cross-platform.mjs。它不是發布核准器，QA PASS/Exit0 仍回報 release=HOLD、ownerReleaseApprovalCreated=false。

| 聯合必要條件 | 核對內容 |
|---|---|
| SAME_SOURCE | 同一乾淨 40字 SHA、Source Manifest/digest、完整建置來源快照 |
| BOTH_COMPLETE | Windows LOCAL_FALLBACK 與 Linux GITHUB_HOSTED 各完整26組、不同Run ID |
| ACTUAL_PREFLIGHT | Chromium/Firefox 真實 WebGL2、像素/GL Error、無Context反例、Firefox三項非覆寫偏好及協定ack |
| ACTUAL_CONTROLS | 真實完整Gate只缺Owner、缺必要Log拒絕、故障child9傳遞runner1、AI外連阻擋 |
| FALLBACK_AUTHORITY | Owner可核對的執行授權與commit/digest綁定；不是發布核准 |
| HOSTED_ORIGIN | 下載ZIP對上GitHub provider digest與成功Run/Job/HEAD，重新查詢metadata |
| ARTIFACT_INTEGRITY | 兩平台精確Manifest、SHA256、重新解壓，必要隱藏檔、無敏感/非預期檔案 |
| TOOLS_AND_CLEANUP | 鎖定工具與原始Log，正式Firefox設定相同、Profile/Port/程序清理 |

聯合 X01 正向與 X02–X16 負向控制共用 assessPair，以子程序確認 Exit0/1。合成 fixture 明確標記為契約單元測試，不能充當產品證據；正式 CLI 另直接向GitHub驗證下載來源。

本次允許轉錄 Owner 的 LOCAL_FALLBACK_EXECUTION 授權，禁止自行建立 Owner 最終發布核准。先前 gate-cli 的 Owner 核准格式仍由 Owner 自行控制，不能以 fallback authorization 代用。PR29保持Draft；品質通過只提出合併審查建議，不自行Merge/Deploy/Push main/變更Branch Protection。

PR31 新增必要證據：runtime-contract/production-coach/summary.json；原Chrome三組全部完成、至少59個原正向/20個有效負控，加Firefox至少2個OFF/ON真Worker案例。正式Gate檢查來源雜湊、實際執行、無缺漏/無負控存活；E15–E18透過重綁雜湊後的失敗證據證明不能只靠舊56個棋盤CASE放行。Node28與13變異納入ai-difficulty，保留全部原測試。
