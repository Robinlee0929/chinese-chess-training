# 發布 Gate 契約

機器邏輯：tools/qa/gate.mjs；可執行入口：tools/qa/gate-cli.mjs；同邏輯負向控制：tools/qa/gate-test.mjs。只讀檢查，不執行發布。

| 必要條件 | 證據 |
|---|---|
| SOURCE_COMMIT_VERIFIED | 完整 SHA 符合預期、來源乾淨、目前來源 manifestDigest 與測試一致。 |
| REQUIRED_TESTS_PASS | suites.mjs 全部必要 ID 唯一且存在、Exit Code 0、completed、PASS，無 skip/cancel/unavailable。 |
| REGRESSION_PASS | root-core 通過，且無 required=true、resolved!=true 的缺陷。 |
| REQUIRED_BROWSER_TESTS_PASS | 必要產物、引導、沙盤、核心、Pages、重新開局、檢討、匯入匯出、鍵盤與 runtime-contract 全部通過。新增 runtime-contract 包含 Chrome／Firefox 五種 viewport。 |
| REQUIRED_NEGATIVE_CONTROLS_PASS | Oracle、Gate、核心負向套件及瀏覽器突變全部執行，保留 import／初始化成功及偵測證據。 |
| SECURITY_GATE_PASS | QA 變更範圍、固定相依、憑證模式、路徑及沙箱檢查；此為有限範圍安全檢查，不聲稱全面產品弱點稽核。 |
| EVIDENCE_INTEGRITY_PASS | 所有輸出檔案清單與 SHA-256 完整一致，來源在執行前後未變。缺少、多出或竄改檔案拒絕。 |
| INDEPENDENT_VALIDATION_PASS | 有效風險分類；HIGH 需明確獨立答案 Oracle 證據。 |
| OWNER_APPROVAL | Owner 的明確核准，綁定 commit 與 manifestDigest。 |

任一必要條件不成立，輸出 HOLD 並 Exit Code 1（不得發布）。必測失敗也使 runner Exit Code 非零；Gate 的 HOLD 是拒絕驗收狀態，不是寬容 PASS。只有全數成立才 PASS／0。未提交 QA 修改在此次一律 SOURCE_COMMIT_VERIFIED=false，且沒有 Owner 發布核准。

`npm run qa:full` 的 executionStatus=PASS 只代表該次執行。`fullCoverage` 不能代替最終 Gate。quick、browser、negative 是部分入口；無法單獨取得完整發布通過。

```text
cd tools/qa
npm run qa:gate -- <external-evidence-directory> --run-id <report.runId>
# Owner 自行核准後才可以提供：
npm run qa:gate -- <external-evidence-directory> --run-id <report.runId> --owner-approval <owner-supplied-json>
```

核准檔格式：`{"owner":"<Owner identity>","approved":true,"commit":"<40 hex>","manifestDigest":"<source digest>","runId":"<report.runId>"}`。這是明確本機核准輸入，不是數位簽章或身分驗證系統；必須由 Owner 控制存取。此任務不建立核准檔。

Gemini、ChatGPT、Codex 可完全缺席。任何 provider=PASS 欄位都不會覆蓋必要失敗；GEMINI_RESULT、CHATGPT_APPROVAL、CODEX_APPROVAL 不是判定依據。歷史測試數、另一個 SHA 或另一個 Runner 皆不能替代當次證據。


## CHESS-QA-INDEPENDENCE-003 證據契約修正

正式 CLI 與負向控制共用 tools/qa/evidence.mjs 的 assessRelease。schema 2 的每次執行有 UUID runId、來源 SHA／manifestDigest、開始／結束時間及 run-context.json；每個 suite 的原始 Log、run.json、瀏覽器 JSON／圖片／下載與建置來源快照都有雜湊交叉檢查。缺少、空白、格式壞、錯版本、錯 runId、未執行、失敗、過期或額外未列檔案均拒絕。完整來源快照包含必要隱藏檔。sealRunEvidence 在封存前驗證必要內容，封存後再驗 Manifest。common.mjs 的一般檔案雜湊函式本身不是 Release Gate。

Gate 必須指定預期執行 ID：`npm run qa:gate -- <evidence> --run-id <report.runId>`。Owner 核准檔增加同一 runId；核准不能覆蓋任一必要失敗。為落實過期證據檢查，這份未啟用提案採結束後 24 小時的證據新鮮度上限，且來源與預期 runId 必須相符；過期需重新執行。這是證據有效性檢查，沒有減少任何產品測試或自動發布權限。

單元控制的 source／Owner facts 是明示合成條件，使用同一 assessRelease 子程序驗證正常 Exit 0 與異常 Exit 1；合成 fixture 不能作產品測試或 Owner 核准。真實 dirty 候選仍為 HOLD，不產生核准檔。選用 AI 報告沒有被列為必要證據。

解壓或搬移證據時，保留原始 command 與 Log；驗證器只將執行輸出根目錄對應為可攜路徑，script、參數與檔案雜湊仍逐項比對。Artifact 解壓後重新執行同一完整證據契約，而不只比對檔案hash。
