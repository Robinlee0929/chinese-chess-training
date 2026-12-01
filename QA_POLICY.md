# Owner 控制的 QA 政策

TASK_ID=CHESS-QA-INDEPENDENCE-001。此為未提交的候選政策，沒有啟用遠端發布規則。

| 角色 | 責任 |
|---|---|
| Owner | 確認需求、風險分類、必要缺陷清單及最終發布核准。 |
| Developer | 人類、Codex 或任何替代開發工具；維護產品與測試，提交可重現證據。 |
| Required QA Runner | 優先既有 GitHub Actions；本基準沒有 workflow，因此提供待審草案。 |
| Local Fallback Runner | Windows 或 WSL；必須完成相同必要套件、版本與證據核對，並由 Owner 明確核准備援使用。 |
| Optional Independent QA Provider | Gemini 或任何其他獨立環境；未執行不單獨阻擋發布，其已發現的必要品質缺陷仍必須處理。 |
| Evidence Reviewer | 人類或任意 AI 協助檢查客觀證據，不指定 ChatGPT。 |

必要資產存放同一 Repository：既有測試、tools/qa 的 fixtures、依賴鎖、runner、Gate、負向控制。Owner 應在正常審查後將此未提交提案納入版本控制；不得將資產唯一副本留在 AI 對話或供應商環境。工具協助產出的自然語言 PASS 不作為驗收輸入。

正式驗收須綁定完整 Commit SHA、乾淨來源、來源檔案 SHA-256 清單、工具版本、Runner／OS、實際指令、Exit Code、數量、耗時及原始 Log。未提交候選測試另外記錄 manifestDigest；只能作修改提案證據，不能當成基準 Commit 的完整 PASS。

所有已知缺陷寫入 `tools/qa/findings.json`；外部報告可藉 QA_FINDINGS_FILE 提供額外、已審查的結構化項目，不能覆蓋內建未解缺陷。格式為物件陣列，含 id、required、resolved、來源與證據。必要缺陷不因供應商為選用而消失。證據 Reviewer 核對完整缺陷清單，Owner 核准亦不得覆蓋其他 FAIL。

| 風險 | 範圍 | 必要驗收 |
|---|---|---|
| LOW | 文字、樣式及低風險改動 | 本提案仍執行全部必要基準＋針對改動檢查。沒有減少既有 Gate。 |
| MEDIUM | 一般 UI、操作流程、一般功能 | 全部必要基準＋流程／復原／負向控制。 |
| HIGH | 棋規、引擎、資料保存、引導教學、核心棋盤、重大發布 | 全部必要基準＋獨立驗證證據；可用獨立明確 Oracle、WSL、CI、另一 Runner 或經記錄的人工審查，無指定 AI。 |

此架構變更採 HIGH。機器 Gate 對 HIGH 目前要求 tools/qa/oracle-test.mjs 的明確答案驗證，以及完整瀏覽器資料；將來採其他獨立證據格式須先修改並負向測試 Gate，不能只填文字 PASS。

新規則不得繞過既有必要發布核准。GitHub CI 不可用時，等價備援須完成相同 source、full 套件、瀏覽器與負向控制；工具版本與環境差異寫入證據，Owner 明確決定是否接受。quick、部分瀏覽器、BLOCKED、NOT_RUN、跳過測試都不等於完整通過。

外部程式匯入程序：來源／授權確認 → SHA-256 → 靜態審查 → False PASS 檢查 → 同邏輯負向控制 → 跨環境重跑 → 去除不必要重複。未取得 GEMINI-LAB-004R-EVIDENCE.zip 前保持 PENDING，不阻擋本機自主 QA 建立。其既有棋規驗證器缺少將帥照面與己方被將，不能當完整棋規 Oracle。
