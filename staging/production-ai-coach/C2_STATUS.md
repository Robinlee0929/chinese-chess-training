# PR #32 — C-2 ON 候選權威狀態

更新：2026-12-07（Asia/Taipei）。現行文件為本檔、[C2_EVIDENCE_INDEX.json](C2_EVIDENCE_INDEX.json)、[OWNER_UAT.md](OWNER_UAT.md)、[RELEASE_PLAN.md](RELEASE_PLAN.md)、[DESIGN.md](DESIGN.md)。本輪只同步文件與證據；不修改產品、測試、Cache 或 Workflow。

## 版本與發布權限

| 狀態 | 來源 | AI_COACH_ENABLED | Cache | Artifact |
| --- | --- | --- | --- | --- |
| Production / main | b59944ea833cac8b5889d82ed7f8e96764ab3fb2，PR31 已發布 OFF-only | false | 6a4ad6174a | 歷史正式 OFF |
| PR32 真正 ON Runtime | 原驗收 1752a449b33bffa04f24679efe2c6f9909fcf296；本輪文件起點 f1de815fbc9ac10b6f044db65cb45cf58a9993a5 | true | 6f3287c158 | 80 檔／76 Runtime |
| 獨立未發布 OFF 回復候選 | fd07db3b1380eda4acc3a4a0b6900cd706f8129e，codex/pr32-off-recovery，本機未 Push | false | 30d455397b | 真 OFF 80 檔／76 Runtime |

PR32 保持 Draft，未合併、未部署。76 Runtime 原始 Git Blob OID／SHA-256 必須與原驗收版本一致。文件自身不能包含其尚未生成的 Commit；實際最終 HEAD、新 HEAD CI、文件 Hash 與獨立審查由外部 FINAL_SYNC_REPORT.md／SOURCE_BINDING.json 和 PR32 說明記錄。不得用 f1de815fbc9ac10b6f044db65cb45cf58a9993a5 的成功 Check 充當新 Commit 成功。

## Owner、孩子與老師

Owner 於 **2026-12-04** 親自回報三項通過：AI 參考走法有實際幫助；文字及藍金標記容易理解；原本 3D 棋盤操作符合預期。這是 Owner 回報，非 Codex 獨立驗證；不證明孩子理解、老師認可或教學成效。

OWNER_C2_HUMAN_UAT=PASS_OWNER_REPORTED
CHILD_UAT=NOT_RUN
TEACHER_UAT=NOT_RUN

## CI 與實際執行範圍

已核對的先前 Hosted [Run 47316991179](https://github.com/Robinlee0929/chinese-chess-training/actions/runs/47316991179)：HEAD f1de815fbc9ac10b6f044db65cb45cf58a9993a5，Base b59944ea833cac8b5889d82ed7f8e96764ab3fb2，validate SUCCESS。以下是該 Run 實際執行，不是只看綠色 Check。

| Gate | 該 Hosted Run 實際結果 |
| --- | --- |
| 原27套 Node | 667 PASS／0 FAIL／0 skipped |
| 教練 Node／負控 | 28 PASS／13 有效 |
| Cache 測試／readonly check | 16 PASS；6f3287c158，來源不變 |
| 教練 Chrome／負控 | 34 PASS／7 有效 |
| Viewport Chrome／負控 | 14 組 PASS／8 有效；8尺寸×5視角×90＝3600 次交點選取，屬套件內覆蓋 |
| OFF／ON Chrome／負控 | 11 PASS／5 有效；真正 ON/OFF 建置 |
| Jekyll／依賴／Artifact | ON/OFF 各80檔／76 Runtime；完整依賴、Git bytes、缺 Worker 負控 PASS |

新文件 Commit 必須觸發並完成自己的完整 Hosted validate；本檔不預先宣稱尚未完成的 Run PASS。最終報告須列新 Run ID、HEAD、測試輸出與 Artifact digest。Workflow 僅 contents:read，沒有 Production secrets、pages:write、部署步驟；PR32 文件 Push 不等於正式 Pages 發布。NO_CHECKS_REPORTED 不等於 CI PASS；目前已有上述真實 Check。

套件重疊，不累加獨立案例。舊 QA ZIP 因預設隱藏檔排除，source-on/off 各缺 .github/workflows/pr32-validation.yml、.gitignore、coach-api/.dev.vars.example 三個來源副本；Git Blob 補充檔另存，沒有補寫原 ZIP。80 個網站檔及76 Runtime完整。原 ZIP digest fae5baa27587632400e807e00c57ffd0003cc8173e72eea4eca4b1ec38790b88；GitHub 保留至2026-12-18，已保留本機副本。新 ZIP 必須另核對。Action Node20棄用警告與 Hosted強制Node24原紀錄保留，不代表產品測試失敗。

## 沿用且重新綁定的證據

| 項目 | 原執行／本輪意義 |
| --- | --- |
| Worker 9/9 | DIAG-02、原 Runtime 1752a449…的單次真 Chrome 補驗；不是 Hosted 重新執行 |
| A～F 自動化 UAT | 同原 Runtime 真 Chrome，19命名結果列全PASS；不是 Owner 人工回報或 Hosted 重跑 |
| 原 Cache 3 項負控 | 保留原始執行；不是本輪 Hosted 新執行 |
| 資源穩定性 | 12輪 Context／3項初始化後負控，原始結果與19筆資源採樣保留；本輪不重跑 |
| pointerSafety 獨立修復 | 本機 7e2123d694f7f46fd1849b2336b90259903e0c03，test-only、未整合PR32／未Push；47與667分開執行，不加總 |
| OFF 回復驗證 | fd07db3…原執行 Node667／教練28／負控13、真3D對弈與正常AI一次回覆、URL／儲存旗標不能啟用、完整Artifact；本輪保存及驗Hash不冒稱重新跑產品 |

PR29 Draft HEAD 3bcad5407bc76a8cf51f15a3e9b1020d6d22f64c 的26/26、1611/1611未移用；舊QA最早2026-12-03 14:28:28台北到期，需獨立重新授權整合與同SHA驗證。

## OFF 保存與可重建條件

耐久本機位置（非 Temp、非 GitHub 附件）：C:/Users/Robin/.codex/visualizations/2026/11/20/01a1f7cf-acae-7db2-b05e-faff05428688/pr32-final-evidence-sync-20261207

PRESERVATION_MANIFEST.json 對應原 risk evidence 2802 檔及原索引／sidecar，全部原 bytes 保留。preserved-risk/off/ 含原316檔Git來源與Manifest、80檔 OFF_ARTIFACT.tar、建置／瀏覽器紀錄。RECOVERY_FULL.bundle 為包含前置歷史的自足封存；原 LOCAL_CANDIDATES.bundle 依賴74093前置Commit，原檔亦保留。OFF_PRESERVATION.md 記錄完整Hash、驗證及不依賴舊工作樹的重建步驟。

舊 off/build.sh 硬綁Temp、WSL gems與特定Git工作樹，僅是歷史執行證據，不能當作可攜復原腳本。重建需 Git、原始Blob、鎖定Node／Ruby／Bundler／github-pages依賴、repository子路徑及明確 build_revision；新建置非Runtime metadata須逐項比較。禁止用LF/CRLF正規化強迫一致。保存消除「只依賴Temp」問題，但不是異機備份／資料保留服務；仍需Owner自行備份與發布前重核Hash／環境／main。任何未來OFF發布仍須新授權及當時必要Gate。

## 原始歷史、風險與最後 Gate

[C-1 TEST_REPORT.md](TEST_REPORT.md)、[INDEPENDENT_REVIEW.md](INDEPENDENT_REVIEW.md)、[EVIDENCE_INDEX.json](EVIDENCE_INDEX.json) 保留原Git Blob、執行SHA及結論。舊 C2 BLOCKED、96 PASS／1 FAIL pointerSafety、外部fixture9 PASS、初始化逾時、Chrome探針誤點、Cache／Jekyll／CRLF／環境時序與HTTP503、首次CI設定／argv及驗證器失敗全部保留，沒有改寫成PASS。

RESOURCE_DIAGNOSIS=RECOVERED_CAUSE_UNCONFIRMED。12輪未重現不等於根因解決；採樣耗時及低可用記憶體限制保留。真機觸控、輔助科技、完整鍵盤下棋、其他瀏覽器、真實BFCache、長期效能與教學成效未驗證。原 no-sandbox／SwiftShader 測試限制不隱去，後續使用不含 no-sandbox／unsafe 覆寫的Chrome，只支持其實際範圍，未另證明OS sandbox enforcement。

最終文件HEAD需要自己的完整CI、Runtime不變、保護檢查與獨立審查；之後才具備請Owner針對精確版本另行核准發布的條件。本任務不授權發布。PR32為true，合併到main可能自動Pages部署；Release HOLD不是部署鎖。靜態OFF不是即時遠端Kill Switch，停用需完整OFF來源、重算Cache、Artifact、審查及授權；已開ON分頁可能需reload。

MERGE_AUTHORIZED=NO
DEPLOY_AUTHORIZED=NO
PRODUCTION_ENABLE_AUTHORIZED=NO

PR21原驗收維持BLOCKED_PRODUCTION_ACCEPTANCE，Issue22 OPEN且不重試HTTP。PR28／29／30保持Draft；其他工作樹、Snapshot、QA_HANDOFF及Branch Protection不變。
