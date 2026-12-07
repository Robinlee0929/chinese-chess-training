# C-2 Owner UAT — 真正 ON 候選、原 Three.js 棋盤

本文件為 PR #32 現行操作指引；版本與證據以 [C2_STATUS.md](C2_STATUS.md) 及 [C2_EVIDENCE_INDEX.json](C2_EVIDENCE_INDEX.json) 為準。原 C-1 的 Server 模擬 ON 描述只屬歷史，不適用目前預覽。

| 環境 | 設定與 Cache | 用途 |
| --- | --- | --- |
| 正式 Production / main `b59944ea833cac8b5889d82ed7f8e96764ab3fb2` | boolean `false`；`6a4ad6174a` | PR #31 已發布的 OFF-only 版本 |
| PR #32 ON runtime `1752a449b33bffa04f24679efe2c6f9909fcf296` | boolean `true`；`6f3287c158` | 真正 ON Jekyll Artifact，80 檔／76 Runtime；未合併、未部署、未正式啟用 |
| 修正工具後隔離 OFF 對照 | boolean `false`；`30d455397b` | 獨立本機 OFF Commit `fd07db3b1380eda4acc3a4a0b6900cd706f8129e`；未 Push／未發布，保存與重建條件見 C2_STATUS |

ON 預覽：[http://127.0.0.1:64870/chinese-chess-training/](http://127.0.0.1:64870/chinese-chess-training/)。OFF 對照：[http://127.0.0.1:64871/chinese-chess-training/](http://127.0.0.1:64871/chinese-chess-training/)。只在已準備的本機使用；兩個 Server 僅綁 127.0.0.1，以核准 Artifact 白名單供檔，不公開 Repository 或 staging。

ON 使用真實 true 原始來源建置，沒有以 Server 替換 OFF 回應。接續操作前核對 PR32 HEAD、固定 main、config、Cache 與 Runtime Manifest。文件-only 新 HEAD 的 Runtime 必須逐位元組等同上述 runtime SHA；不能只靠網址判定版本。Server 不可用時先核對已交付啟動腳本與 Port，不重複啟動或修改安全設定，不以 PR28／PR30 舊預覽代替。公開 URL 或儲存旗標不能繞過 OFF。

The native Owner Chrome window must use viewport:null so CSS size follows the real available window; do not confuse a forced virtual viewport with the visible desktop. Reload ends the current in-memory coach request. No child/teacher identity, audio or video is collected.

使用獨立 Chrome Profile、標準開局／合成局面；不讀取私人棋譜、不按保存／匯出，只記錄必要的去識別化觀察。模擬手機尺寸不等於真機測試。

## 隔離 OFF 對照（不是 Production）

1. Open the OFF address; confirm the familiar original board appears and there is no AI coach panel or reference.
2. Play a legal move; wait for the normal opponent, then undo. Verify the ordinary controls remain usable.
3. Add `?aiCoach=preview` to the OFF address. The feature must remain OFF.

## 真正 ON 候選：原 3D 棋盤操作

1. Open the ON address. No move should be suggested or played before requesting help.
2. Press “AI 幫我想一步”. Read the reference and finite facts; distinguish a legal move from a proven best move.
3. Find the blue origin and gold destination. Either play that move yourself or choose another legal move. Normal AI must reply once.
4. Press Esc / 收起參考, undo, start a new game and switch player color. Old markers and replies must disappear.
5. Try “顯示整盤”, all five views, rotate/zoom, lock, resize and fullscreen. Check both back ranks and all playable intersections; manual view preferences must not be overwritten on resize.
6. Open help while a search is pending; close it and continue. Focus must remain visible and stale suggestions must not reappear.
7. Repeat at a narrow phone-sized and landscape window. Report tap accuracy, panel scrolling and whether the explanation hides necessary board content.
8. 若自然遇到無結果、錯誤或逾時，應顯示「這次沒有完成可靠的搜尋」等訊息，不編造走法，棋盤仍可自行操作。故障與過期回覆已由隔離自動化測試驗證；Owner 不需要修改產品、延長 Timeout、調整安全設定或在原預覽注入故障。

## 已完成自動化與 Owner 回報

Codex 的同 runtime A～F 自動化 PASS 保存在 Owner 本機、工作樹外，並非 GitHub 附件：

- [AUTOMATED_UAT_REPORT.md](C:/Users/Robin/AppData/Local/Temp/chess-pr32-automated-uat-20261204/AUTOMATED_UAT_REPORT.md)
- [RESULTS_COMBINED.json](C:/Users/Robin/AppData/Local/Temp/chess-pr32-automated-uat-20261204/RESULTS_COMBINED.json)
- [三個實際畫面與棋規事實](C:/Users/Robin/AppData/Local/Temp/chess-pr32-final-audit-20261204/UAT_EVIDENCE_SUMMARY.md)

Hash 與原執行 SHA 見 C2_EVIDENCE_INDEX。其他電腦未必可讀這些本機路徑；缺證據時不可猜測 PASS。前輪展示「傌八進七」不是固定答案或最佳著；Codex 操作不能代替 Owner 理解與接受度。

Owner 已於 **2026-12-04** 親自回報以下三項均通過；這是 Owner 自述，非 Codex 獨立驗證：

1. AI 參考走法有實際幫助。
2. 文字及藍金標記容易理解。
3. 原本 3D 棋盤操作符合預期。

```text
OWNER_C2_HUMAN_UAT=PASS_OWNER_REPORTED
CHILD_UAT=NOT_RUN
TEACHER_UAT=NOT_RUN
```

可記錄完成／未完成、需協助之處、卡住畫面、文字問題及建議優先級。PR #30 的 Owner 接受度屬歷史；A～F、三畫面展示及本次文件修復都不能擴張為 Owner／孩子／老師 UAT 或教學成效 PASS。歷史資源問題保持 RECOVERED_CAUSE_UNCONFIRMED。本文件不授權 Merge、Deploy、Rollback 或正式啟用。

2026-12-07 文件同步只記錄上述回報，不重新執行人工 UAT。A～F 與 Worker 9/9 是原候選同 Runtime 的保留證據，不是 Hosted CI 重新執行。新文件 Commit 的 CI、來源與證據綁定見 C2_STATUS／外部 FINAL_SYNC_REPORT；孩子、老師及教學成效仍未驗證。
