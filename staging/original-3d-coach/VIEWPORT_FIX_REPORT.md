# PR #30 — 原 3D 棋盤 viewport 修復

TASK_RESULT=PR30_3D_BOARD_VIEWPORT_FIX_PASS_DRAFT
PR_STATUS=DRAFT
原 HEAD：8ac5512f2a2bf0d4072b841db9b411dc6c25a157；main Base：bec21475f82a676e96e1487f0421f3101a7e78d1。

## 根因與對照

- **預覽啟動器的實際缺陷**：舊 headed Chrome 強制虛擬 viewport1440×1000，但實際視窗（含工具列）只有1458×882，OS工作區1536×816。innerHeight/visualViewport仍為1000，Canvas底端999.9，超過實際可見內容區。先前headless截圖與DOM交點測試未檢查真實視窗限制。新Owner預覽採viewport:null，跟隨實際視窗，不以隱藏工作列或file://解決。
- **PR新增提示列擠壓**：舊#coachPreview以flex:none插在main前。1651×785 CSS尺寸下，Base Canvas1187×678，舊PR待機1187×591.3，結果1187×539.9；320×568結果只剩236px高。app100dvh、main min-height0、stage與ResizeObserver本身依較小實際區域正常運作，body overflow:hidden使超出範圍無法捲回。
- **既有取景限制**：Base和舊PR俯視在1651×785皆只有4/8完整盤座/棋子高度包圍盒角在視野內；90個中心點仍可見，證明只看交點中心不足。乾淨HOME紅底線未重現缺點（90/90）。合成saved近距離pos[0,6,8]在Base及PR都是81/90。Owner當時完整影像與精確prefs未取得，不能把此合成近距離當成Owner實際設定。

## 修復

僅本機opt-in預覽生效，未部署。main.js增加preset、resize、render前投影鉤子及可信相機參數。css/style.css、index.html、HOME、CAMERA_VIEWS、棋子世界座標、棋規、AI對手、Session與Schema均未修改。

- 桌面控制移至原#right側欄；手機固定控制區、橫向右置，說明可收合及局部捲動。idle/loading/ready/error/收合均不改Canvas矩形。
- 用實際stage尺寸、完整盤座/棋子高度與UI安全區計算off-axis投影，同步更新projection inverse供原Raycaster使用；不是CSS translateY。
- 自動Resize保留相機pos/target/鎖定，手動旋轉及zoom仍有效。明確按「顯示整盤」才取消正在進行的相機補間並回目前preset安全距離（俯視14.2，其餘14.8），保留方向/target/鎖定。不新增儲存欄位。
- 跨900px搬移面板保留焦點；訊息失效折疊時先還原到有效控制項；對話框開啟時不搶焦點。藍圈/金圈沿用原世界位置及非攔截raycast。

## 驗證（集合重疊，禁止加總為獨立案例）

| Gate | 結果 |
|---|---|
| viewport Chrome | 14組PASS；8尺寸×5個已停止的preset；3600次原生滑鼠/模擬觸控選棋 |
| 幾何 | 每視角90交點、完整3D包圍盒、近遠裁面及DOM遮擋；實際Chrome截圖 |
| 新負向控制 | 8/8有效，全部先成功匯入/初始化，再由行為斷言偵測 |
| 原教練Chrome | 34 PASS；原7/7負向控制有效；最後來源Hash含framing |
| 原Node | 27套667 PASS/0FAIL/0skipped |
| 教練Node | 28 PASS；13/13負向控制有效 |
| Worker/儲存補驗 | 9 PASS，保留已完成有效證據；最後變動僅Fit/preset投影，不改生命週期與儲存 |
| 獨立審查 | 見VIEWPORT_INDEPENDENT_REVIEW.md；最終來源Hash綁定 |
| AST/Jekyll | 新預覽完整依賴圖PASS；真實Safe Build74檔，staging排除 |
| Runtime/Cache | 69個Runtime與Base原始Git Blob一致，main.js為本PR核准變動；Cache356f6af929 |

八尺寸：1651×785、1366×768、1440×800、1280×720、320×568、375×812、390×844、844×390。
逐交點測試使用額外紅車的幾何合成棋面，只證明原點選流程和投影，**不當成合法棋局/棋力測試**；合法走棋、AI僅回應一次、忽略建議、悔棋等另由原34組真實合成局面測試證明。截圖在視角補間停止後取得；新增PRESET_TWEEN_SETTLED斷言。

新8項負控：舊flow布局、舊38度取景、未更新projection inverse、覆寫使用者pos、auto-fit抵消zoom、手機提示遮盤、忘記saved preset距離、Fit忘記preset距離。最後來源前後Hash一致；無匯入錯誤假充偵測。

獨立審查發現並修正：跨尺寸/訊息失效焦點掉BODY、近距離低角Fit讓幾何在相機後方、俯視重載與Fit重載取景不一致。原失敗與修復後證據均保留。原生wheel→viewPrefs→reload、鎖定、tween中Fit、modal焦點不被搶另經獨立複驗。

## 歷史與限制

- pointerSafety VM fixture歷史失敗仍保留，額外舊suite96/97、Base/舊候選特定suite6/7；未刪測試或改記PASS。歷史外部真pointer-safety補足9PASS不是此原始失敗未發生。
- 本輪探針歷史：selected欄位誤讀；在棋子落下動畫中點擊；650ms在720–960ms相機補間完成前取樣。原錯誤完整保留，最後等待動畫完成並核對preset距離，不降低斷言。
- 保留四項更早BASELINE_FAIL及其維護修復、CRLF/git-archive誤判、HTTP503、舊環境/時序記錄。此輪未重試Issue22路徑。
- 圖片及證據是Chrome模擬/合成資料。真機、螢幕閱讀器、完整鍵盤走棋、真人UAT、真實BFCache、長期效能及教學成效仍未驗證；極窄手機棋子實際易點程度需Owner/真人回饋。
- 歷史OWNER_UAT=PARTIAL_PASS_WITH_UI_BLOCKER；OWNER_VIEWPORT_RETEST=PENDING；CHILD_UAT=NOT_RUN；TEACHER_UAT=NOT_RUN。
- NO_CHECKS_REPORTED不是GitHub CI PASS。PR28維持Draft；PR21維持BLOCKED_PRODUCTION_ACCEPTANCE；Issue22保持OPEN。沒有Merge、Deploy、Rollback或下一階段。

## Owner預覽與證據

新網址：http://127.0.0.1:64836/?aiCoach=preview （不用舊64831）。隔離可見Chrome、viewport:null、loopback白名單、凍結最終Commit原始Git Blobs。啟動器位於外部preview/Start-Preview.ps1。操作腳本：OWNER_UAT.md。

實作證據：C:/Users/Robin/AppData/Local/Temp/chess-pr30-viewport-20261201
獨立證據：C:/Users/Robin/AppData/Local/Temp/chess-pr30-viewport-independent-20261201
Hash索引：VIEWPORT_EVIDENCE_INDEX.json；外部CLOSEOUT_REPORT.md另附最終Commit和預覽manifest。

同尺寸截圖：before-1651x785-ready.png、viewport-chrome-accepted/1651x785-reference.png；八尺寸同樣成對保存。原Owner截圖未附於此輪，因此這些是受控CSS viewport對照，不冒充Owner原圖。
