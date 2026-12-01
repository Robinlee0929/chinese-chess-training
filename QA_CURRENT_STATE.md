# QA 現況盤點

TASK_ID=CHESS-QA-INDEPENDENCE-001；2026-11-30（Asia/Taipei）。本文件是隔離候選方案的盤點；執行結果見任務交付目錄的 QA_INDEPENDENCE_REPORT.md、TEST_RESULTS.csv 與各次 report.json。

| 項目 | 分類 | 實查結果 |
|---|---|---|
| 原工作區 | EXISTING | HEAD `8bf7885e91a77e0183edefcf8d628d0b35001350`，分支 `codex/portable-game-transfer-v1`；僅未追蹤 QA_HANDOFF.md。保留原樣。 |
| 遠端 main／隔離基準 | EXISTING | `bec21475f82a676e96e1487f0421f3101a7e78d1`。隔離分支 `codex/qa-vendor-independence`；此次 QA 改動未提交，不能冒充該 SHA 的原始內容。 |
| 測試入口 | EXISTING | `node test.mjs`、`node ai-test.mjs`、根目錄 `*-test.mjs`、staging 的核心／沙盤／引導測試、tools 的快取與瀏覽器測試。 |
| 相依鎖定 | PARTIAL → 提案補足 | 原本只有 coach-api/package.json 與 lockfile，沒有根 npm 專案；現在將 QA 套件置於既有排除發布的 tools/qa，固定 Playwright 1.64.1、Three.js 0.160.0、github-pages 232。 |
| GitHub Actions | MISSING | 基準沒有 `.github/workflows`；只提供 `tools/qa/ci/qa.yml.example` 草案，未啟用、未執行。 |
| 瀏覽器工具鏈 | ENVIRONMENT_DEPENDENT | 舊測試要求可用 Chrome、Playwright、外部產物與輸出目錄；本方案補可攜入口與明確 BLOCKED。Windows、WSL、CI 分開報告。 |
| 棋規答案來源 | PARTIAL | 既有測試有明確棋局；有些 AI 合法性測試仍用產品 legalMoves 交叉檢查。新增明確 fixtures 與突變控制，沒有重寫第二套引擎。 |
| busy／pointerSafety | PARTIAL | 隔離基準首次重現 2 FAIL；是舊 VM fixture 未跟進真實狀態和 pointer 生命週期。詳見 BASELINE_FAILURE_ANALYSIS.md。 |
| 發布政策與機器 Gate | MISSING → 提案建立 | 原本沒有統一機器判定入口；既有歷史 BLOCKED 不構成授權，本次維持完整基準套件並新增缺證拒絕。 |
| 舊 QA_HANDOFF 角色 | AI_DEPENDENT | 舊文件固定 ChatGPT／Codex／Gemini 的交接角色。新模板改成可替換角色，舊工作區文件未覆寫。 |
| ZIP | PARTIAL | 原本是必要時的安全交接選項；沒有發現程式依賴人工 ZIP 才能發布。新政策以 Git＋來源清單為常態，ZIP 仍為選項。 |
| 外部 QA 程式 | MISSING | 未取得 GEMINI-LAB-004R-EVIDENCE.zip，EXTERNAL_TEST_ASSET_IMPORT=PENDING；歷史 22/22、12/12 不列為本次成果。 |
| 硬性 AI 依賴 | 未發現於必要 QA 路徑 | 源碼／入口稽核未見 Gemini、ChatGPT、Codex 的必要服務呼叫。產品選用 coach-api 與純本機象棋 AI 不同，選用網路功能不等於必要 QA 依賴。 |

既有 26 項矩陣保留需求與預期結果，清除歷史 PASS 作為本次狀態，並新增此次測試改善項目。原始工作區、GitHub、正式網站均不因本提案改動。
