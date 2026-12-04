# PR #32 — C-2 ON 候選權威狀態

日期：2026-12-04（Asia/Taipei）。本文件、[C2_EVIDENCE_INDEX.json](C2_EVIDENCE_INDEX.json)、[OWNER_UAT.md](OWNER_UAT.md)、[RELEASE_PLAN.md](RELEASE_PLAN.md) 及 [DESIGN.md](DESIGN.md) 描述目前 C-2 候選。C-1 原始報告只描述其歷史版本，不得當作目前設定。

## 三個不可混用的版本

| 狀態 | 來源 | AI_COACH_ENABLED | Cache | Artifact |
| --- | --- | --- | --- | --- |
| 正式 Production / main | `b59944ea833cac8b5889d82ed7f8e96764ab3fb2`，PR31 OFF-only 已發布 | boolean false | `6a4ad6174a` | 歷史 OFF 正式產物；保留舊文字 token 問題說明 |
| PR32 真正 ON 候選 Runtime | `1752a449b33bffa04f24679efe2c6f9909fcf296`，tree `7407c53f8d83b391fb55ae9a88a986de50d49192` | boolean true | `6f3287c158` | 真 ON Jekyll Safe Build，80檔／76 Runtime |
| 修正工具後隔離 OFF 對照 | 同候選派生 false 與重算 Cache；無獨立 Commit SHA | boolean false | `30d455397b` | 真 OFF 測試建置80檔／76 Runtime；未發布 |

PR32 未合併、未部署、未啟用正式功能。新文件 Commit 只處理文件：產品、測試、Cache及76 Runtime Git Blob必須與原Runtime SHA完全一致。當前文件 HEAD 由 [PR #32](https://github.com/Robinlee0929/chinese-chess-training/pull/32) 及本輪工作樹外 `SOURCE_BINDING.json` 記錄，避免將自身尚未生成的 Commit SHA 寫入文件而造成自我引用。C2_EVIDENCE_INDEX保存內容雜湊，不宣稱測試曾於文件新SHA重新執行。

## 現行技術證據

以下對應原Runtime SHA `1752a449b33bffa04f24679efe2c6f9909fcf296`；文件修復只重新核對來源與Hash，不重新執行完整產品測試，也不把文件修改稱為產品修復。

| 證據 | 原執行結果 | 本次處理 |
| --- | --- | --- |
| 原27套Node | 667 PASS／0 FAIL／0 skipped | 原腳本、輸出及Runtime重新綁定 |
| 教練Node／負控 | 28 PASS／13有效 | 同來源證據保留 |
| Cache測試／負控 | 16 PASS／3有效 | 同來源證據保留；不寫入Cache |
| 教練Chrome／負控 | 34 PASS／7有效 | 同Runtime與實際腳本Hash核對 |
| Viewport／負控 | 14組PASS／8有效，8尺寸×5視角×90＝3600原生交點選取 | 同來源證據保留，幾何屬套件內覆蓋 |
| OFF／ON／負控 | 11 PASS／5有效 | 真ON與修正工具後真OFF，不是overlay |
| Worker補驗 | 9/9 PASS | DIAG-02實際單次Chrome補驗；舊失敗不改寫 |
| A～F自動化UAT | 全部PASS，19命名結果列 | 同Runtime真Chrome原始證據保留；不是Owner人工PASS |
| Jekyll／AST | ON/OFF各80 Artifact／76 Runtime；66模組141邊 | 原始建置與唯讀核對；文件修復未冒稱重新建置 |
| 原獨立技術審查 | PASS_WITH_HISTORICAL_ENVIRONMENT_NOTES | 同H原報告與Hash保留；另作文件一致性複審 |

套件有重疊，不能累加為獨立覆蓋數。負控只有匯入、初始化成功後的行為檢出才有效。NO_CHECKS_REPORTED 不等於 GitHub CI PASS。PR29的26/26、1611/1611未移用；舊QA最早於2026-12-03 14:28:28台北到期，若未來需用，須依原規則另行整合與同SHA驗證。

## 原始證據與歷史報告

以下三份 C-1 檔案保持原始 Git Blob、SHA-256、版本及結論，不改成 C-2 PASS。其 config=false、模擬ON、舊Cache及舊Base描述均為歷史，不是目前操作指示：

- [C-1 TEST_REPORT.md](TEST_REPORT.md)
- [C-1 INDEPENDENT_REVIEW.md](INDEPENDENT_REVIEW.md)
- [C-1 EVIDENCE_INDEX.json](EVIDENCE_INDEX.json)

Owner 本機保存的 C-2 證據位於工作樹外，非 GitHub 附件；精確路徑、原始執行SHA與SHA-256見C2_EVIDENCE_INDEX：

- [C-2R原始證據索引](C:/Users/Robin/AppData/Local/Temp/chess-u3-01c2r-20261202/EVIDENCE_INDEX.json)
- [DIAG-01原始證據索引](C:/Users/Robin/AppData/Local/Temp/chess-u3-01c2r-diag-20261203/EVIDENCE_INDEX.json)
- [DIAG-02獨立技術審查](C:/Users/Robin/AppData/Local/Temp/chess-u3-01c2r-diag02-20261203/reports/INDEPENDENT_DIAG02_REVIEW.md)
- [A～F AUTOMATED_UAT_REPORT.md](C:/Users/Robin/AppData/Local/Temp/chess-pr32-automated-uat-20261204/AUTOMATED_UAT_REPORT.md)
- [A～F RESULTS_COMBINED.json](C:/Users/Robin/AppData/Local/Temp/chess-pr32-automated-uat-20261204/RESULTS_COMBINED.json)
- [文件修復前最終發布審查](C:/Users/Robin/AppData/Local/Temp/chess-pr32-final-audit-20261204/FINAL_PRE_RELEASE_AUDIT.md)
- [本輪文件修復結案及來源綁定目錄](C:/Users/Robin/AppData/Local/Temp/chess-pr32-doc-remediation-20261204/)

修復前最終發布審查的 `PR32_FINAL_PRE_RELEASE_AUDIT_BLOCKED` 原檔及Hash保留。其技術核對PASS、文件狀態阻擋與Owner PENDING分開。只有本輪獨立文件複審與來源核對通過，才可另報文件阻擋解除；不能改寫舊報告，也不能推論正式ON已獲授權。

staging被Jekyll整體排除。文件新Commit不會改變正式Runtime位元組；若日後按新SHA建置，非Runtime的Primer build_revision可能更新，須明確比對，不把舊完整Artifact改標新SHA。正式發布仍須核對實際Merge／Workflow／Deployment／Artifact版本。

## 真人狀態與尚餘發布 Gate

```text
OWNER_C2_HUMAN_UAT=PENDING
CHILD_UAT=NOT_RUN
TEACHER_UAT=NOT_RUN
MERGE_AUTHORIZED=NO
DEPLOY_AUTHORIZED=NO
PRODUCTION_ENABLE_AUTHORIZED=NO
```

Owner尚需判斷：參考走法是否有幫助、文字及藍金標記是否清楚、原本棋盤操作是否符合預期。Codex三畫面展示及A～F不能代填。真機觸控、輔助科技、完整鍵盤下棋、其他瀏覽器、真實BFCache、長期資源／效能與教學成效仍未驗證。

文件修復後仍需：最終文件Commit與未變Runtime綁定、獨立文件複審、Owner三項回報、重新鎖定PR/main與必要Gate，再取得包含可能Pages自動啟用的正式ON授權。這些不是默認已完成的Gate。PR32為true；合併到main可能自動部署。Release HOLD不是部署鎖，靜態OFF不是即時遠端Kill Switch；停用／回復須完整OFF來源、重算Cache、建置、審查與授權。

## 必須保留的歷史與限制

RESOURCE_DIAGNOSIS=RECOVERED_CAUSE_UNCONFIRMED。ERR_NO_BUFFER_SPACE根因未證實；後續成功不是永久修復。保留pointerSafety額外96 PASS／1 FAIL及外部fixture9 PASS、初始化逾時、Chrome探針誤點、Cache／Jekyll／CRLF／時序與HTTP503原紀錄；不刪除、skip、弱化斷言或覆寫失敗。原no-sandbox／SwiftShader／BFCache測試環境限制不等於正式安全隔離證明。

PR21維持BLOCKED_PRODUCTION_ACCEPTANCE。Issue22維持OPEN、不重試HTTP。PR29、PR28、PR30保持Draft；不得修改其他工作樹、Snapshot、QA_HANDOFF或Branch Protection。本次只授權文件Commit、正常Push及同一Draft PR的必要說明更新，不授權Merge、Deploy、Rollback或Production Enable。
