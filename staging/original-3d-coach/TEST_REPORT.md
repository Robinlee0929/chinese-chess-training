> 2026-12-01 viewport修復補驗：最新來源、視窗/投影根因、八尺寸及獨立審查請見 VIEWPORT_FIX_REPORT.md、VIEWPORT_INDEPENDENT_REVIEW.md、VIEWPORT_EVIDENCE_INDEX.json。以下原U3-01C-0報告保留歷史，不代表本輪新來源或Owner複驗。

# U3-01C-0 Technical Gate Report

Base main: `bec21475f82a676e96e1487f0421f3101a7e78d1`。本機原 Three.js 棋盤技術 Gate 通過；尚未發布，不代表真人理解性或教學成效通過。

## 最終測試

| 集合 | 結果 | 原始證據（實作者 evidence root） |
|---|---|---|
| 教練 Node 契約／有限事實 | 28 PASS / 0 FAIL | blob-coach.log |
| Node 行為負向控制 | 13/13 有效 | blob-negatives/results.json |
| 五尺寸完整 Chrome | 34 PASS，無 pageerror | blob-chrome/results.json |
| Chrome 行為負向控制 | 7/7 有效，全部先匯入／初始化成功 | 同上 |
| 延遲真 Worker 的生命週期、完整儲存內容、90交點 | 9 PASS | integration-blob.json |
| 原 27 套 Node 基準 | 667 PASS / 0 FAIL / 0 skipped | blob-baseline.log/json |
| 額外既有相關套件原樣執行 | 96 PASS / 1 歷史 fixture FAIL | related-v1.log；乾淨Base的 base-analysis-lifecycle.log 同錯誤 |
| 該歷史 fixture 的外部補驗 | 原7項+2項補強 = 9 PASS，正式測試未改 | 獨立 evidence root 的 analysis-fixture-fixed-v1.log |
| 新預覽+Worker完整 AST 圖 | 8模組、12邊，無 Node Runtime / store / 對手 Worker | dependency-graph-git-blobs.json |
| 真正本機 Jekyll Safe Build | PASS；74檔，staging完全排除 | jekyll-git-blobs.log / artifact-git-blobs.json |
| Runtime 原始位元組 | 69與Base相同；僅main.js為核准19行整合；Cache 356f6af929 | artifact-git-blobs.json |
| 保護其他工作樹與 Snapshot | 22工作樹、148 Snapshot檔不變；QA_HANDOFF不變 | protection-before.json / protection-final.json |

集合重疊，不加總成獨立覆蓋。Chrome 320×568、375×812、390×844、844×390、1440×1000；完整 Chrome，合成資料、模擬觸控、滑鼠、Enter、Esc及焦點。測試以動態搜尋和原3D實點驗證，不使用PR #28的2D沙盤。

34組含：預設無模組／Worker／答案、5尺寸的請求／焦點／取消／實際下棋與正常AI只回一次／悔棋、4類開局中局殘局黑方局面、合法替代走法、離開畫面、真實吃子落點可見與點擊、六種Worker故障（無結果、非法、錯ticket、JSON錯誤、崩潰、逾時）。獨立審查另驗真實連續4個局面及一步將死的有限戰術 sanity。

13種Node負控：Session參照、revision、ticket、回覆來源、重播歷史、目前歷史、舊error世代、重複settled error、完成深度、合法性雙重保護、watchdog、來源不可變、不可宣稱最佳。7種Chrome負控：吃子金圈遮蔽、BODY焦點、未請求自動提示、自動走棋、3D座標錯置、取消後舊標記、持久儲存寫入。初始化／匯入失敗不計有效檢出。

## 本輪發現與修復（原始證據保留）

1. 搜尋中 disabled 掉已聚焦按鈕，焦點退回BODY（P2）：改以aria-disabled及事件防護，維持原按鈕焦點。五尺寸回歸；獨立3次正向/3次注入舊缺陷均有效。
2. 吃子落點小金圈被棋子遮住（P2）：改為.56–.70外環，真實搜尋的吃子局面可見且可點。Chrome像素差檢查；獨立三尺寸正常圈可見、舊圈的顯示／隱藏截圖完全相同，負控有效。
3. 合成晚到error callback能改寫已接受結果：加settled guard；這是回呼故障注入，不宣稱原生Chrome必然派發已terminate Worker的舊callback。
4. 非對局畫面的panel去重key缺normalScreen：納入畫面狀態，離開時清空並隱藏。

NEW_UNRESOLVED_P1=0；NEW_UNRESOLVED_P2=0。獨立審查以 INDEPENDENT_REVIEW_GIT_BLOBS.md 為最終依據；早期兩份報告保存其實測範圍，涉及archive來源的完整性判定已失效。

## 環境／探針例外，沒有改記為PASS

- 外部第一次Chrome啟動用了Windows `C:` ESM specifier，改為file URL；產品未初始化，未計測試PASS。
- chrome-v1 儲存對照遇到原網站視角偏好 xiangqi.viewPrefs.v1 延後寫入。保留原失敗；僅排除此既有偏好，另完整核對所有IndexedDB store內容及其他localStorage。儲存負控精確檢查注入鍵，不靠視角變化誤判。
- chrome-v2 換黑方探針未完成既有換局確認，按鈕正確停用；修正探針走真實確認流程，沒有繞過產品保護。
- 新增回吃合成局面原本已被黑車將軍，所提吃子不合法；棋規正確拒絕。更正測試局面後核對 capture/recapture=true，保留node-v2原失敗。
- chrome-final 有一次focus負控 survived；保留 failure.json。修正探針等實際請求啟動再判焦點。最終7/7，獨立另以延遲Worker+兩個rAF的3正3負穩定對照。
- 原 game-analysis-lifecycle-test.mjs 缺pointerSafety VM fixture，Base與本分支同樣失敗。外部補驗使用真正createPointerSafety與pointer生命週期，保留原全部斷言及route mutation；正式測試未改，不能稱原97項全PASS。
- 外部_config比對器單邊換行轉換造成誤判，原腳本/錯誤保留；最終改用完全未轉換的Buffer比對。其後提交前Git staged差異再次揭露錯誤：Windows core.autocrlf=true讓git archive轉成CRLF，archive不是Raw Git Blob。所有以archive為Base的完整性PASS已撤回並保留為失效歷史。最終改以ls-tree物件ID及cat-file --batch的二進位Buffer逐檔取得293個真實Base Blob（含長度、Git OID、SHA-256），main依原Blob使用LF，只新增19行。完整667、28、13、34/7及9組補驗在這個真正Blob候選樹重跑；Artifact也以原Blob重新比對，不以文字正規化代替。
- Jekyll本機缺GitHub API認證metadata警告與Faraday retry建議保留，build exit=0；沒有GitHub Deploy或CI成功宣稱。

## 歷史與未測

原四項659 PASS/4 BASELINE_FAIL及PR #23修復後667 PASS歷史不被抹除。既有HTTP503、先前掃描器/manifest/環境時序例外均保留。PR #21維持BLOCKED_PRODUCTION_ACCEPTANCE；Issue #22 OPEN、不重試HTTP；PR #28仍Draft，不再增加沙盤功能。

OWNER_UAT=PENDING；CHILD_UAT=NOT_RUN；TEACHER_UAT=NOT_RUN。真機、螢幕閱讀器、真人UAT、真實BFCache、長期效能、教育成效及搜尋全域最佳性未驗證。長歷史同步重播與慢裝置效能仍需後續測量。完整鍵盤走棋沿用原網站能力，本輪新增按鈕／Esc／狀態文字可鍵盤操作，不宣稱完整輔助科技驗收。

本機PASS不等於GitHub CI PASS；NO_CHECKS_REPORTED保持原意。沒有Merge、Deploy、Rollback或正式發布。

## 證據路徑與畫面

實作者：`C:/Users/Robin/AppData/Local/Temp/chess-u3-01c0-20261201/`

獨立審查：`C:/Users/Robin/AppData/Local/Temp/chess-u3-01c0-independent-20261201/`

最終畫面：blob-chrome/1440x1000-reference.png、390x844-reference.png、320x568-reference.png、capture-target-visible.png。真正來源索引為 git-blob-base-manifest.json / git-blob-candidate-manifest.json。原始日誌、before/after、來源與Artifact雜湊見EVIDENCE_INDEX.json及交付的完整外部索引。這些本機檔案不發布到Pages。
