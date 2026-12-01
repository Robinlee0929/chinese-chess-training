# 供應商無依賴 QA 交接模板

取代舊版固定 ChatGPT／Codex／Gemini 分工；原工作區尚未提交的舊文件已保留。本模板源自 CHESS-QA-INDEPENDENCE-001；CHESS-QA-INDEPENDENCE-004 使用 Draft PR 的完整 HEAD SHA 作為 Hosted 驗收目標。歷史本機報告不能替代當次 CI，正式發布維持 HOLD。

每次候選完成後填妥以下欄位；未知填 UNKNOWN、未跑填 NOT_RUN、不可用填 BLOCKED，不猜測。

| 必填資訊 | 格式 |
|---|---|
| 1. TASK_ID | 唯一任務 ID、修訂、ISO 時間與時區。 |
| 2. Repository | canonical repository URL、取得方式。 |
| 3. Branch | 候選／目標分支、工作樹狀態。 |
| 4. 完整 Commit SHA | 待測 40 字元 SHA、比較基準、PR head／merge SHA；dirty 候選另列來源 manifestDigest。 |
| 5. PR Number | 編號與 URL；未建立填 N/A，不為填欄位而建立 PR。 |
| 6. 修改範圍 | 產品、測試、資料、Worker、建置影響與差異清單。 |
| 7. 功能需求 | 明確操作、輸入、結果與失敗／復原行為。 |
| 8. 驗收標準 | ACCEPTANCE_MATRIX.csv 對應 ID、風險 LOW/MEDIUM/HIGH、既有需求或新增測試建議。 |
| 9. 本機測試 | 每條實際命令、Runner／OS／版本、數量、Exit Code、耗時、原始 Log、report.json 與 manifest。 |
| 10. 已知限制 | 必要缺陷、未驗證項目、Oracle 範圍、環境差異；必填 findings 清單。 |
| 11. 建置與啟動 | QA_PORTABILITY.md 的固定依賴、full／build、靜態啟動方式。 |
| 12. 獨立驗證風險 | 高風險項目、所需客觀證據、未解問題；不指定外部供應商。 |

另附 Required QA Runner、fallback 核准（如適用）、Evidence Reviewer 記錄、Owner 發布決策。缺少選用外部報告不單獨阻擋，必要缺陷或必要證據缺失仍 HOLD。

一般流程直接用同一 Repository 的指定 Commit 與 Owner 控制測試，不必人工傳 ZIP。無 Git 的環境才使用安全 ZIP：僅必要產品來源、測試、fixtures、鎖定檔、文件與原始 Log；排除 .git、node_modules、.env、憑證、Token、個資、正式備份、瀏覽器 profile。保留 SOURCE_COMMIT、來源 manifest、內部 SHA256SUMS，解壓驗證精確清單，另提供 ZIP 外部 SHA-256。禁止以 ZIP 檔名代替版本識別。

選用 Gemini 可執行同一入口；不可將其缺少將帥照面與 self-check 的舊驗證器當完整 Oracle。未取得外部程式時記錄 EXTERNAL_TEST_ASSET_IMPORT=PENDING。任何歷史 224/224、1355/2 或 22/22 都不是本次結果。
