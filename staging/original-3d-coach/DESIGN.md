# 3D AI Coach 設計與搜尋契約

Base main：bec21475f82a676e96e1487f0421f3101a7e78d1。

## 整合範圍

main.js 只有本機啟用、狀態讀取、既有失效點與繪圖迴圈同步鉤子。所有教練實作在 staging/original-3d-coach；不改 ai.js、ai-worker.js、game.js、game-analysis.js、棋規、JSON V1 或持久儲存 Schema。不是從 PR #28 分支開發，不修改該沙盤。

畫面流程：原棋盤 → 玩家主動要求 → 獨立搜尋 → 正式棋規再次驗證 → 藍色起點外環／金色落點外環 → 玩家自行選擇走法 → 正常 AI 對手。沒有自動採用、最佳著宣稱、五階段面板或分數評語。

金色外環 .56–.70 大於棋子底部半徑 .46，吃子時仍有可見外緣。兩個標記沿用 to3D，raycast 是無作用函式，不加入原 pieces 陣列，不改視角、字向、選棋或 legal-move FX。既有 ResizeObserver 負責畫面投影；窄螢幕提示列可局部捲動。

## 為何不重用 review-candidate 封包

既有 review-candidate 以 recordId、ply、revision 綁定複盤快照，review-v1 要求非空 repetitionPrefix。即時對局不冒充已完成棋譜；新 wire kind 是 live-coach-v1，timeline 使用真實 normalGameRecordSession.id／createdAt／initialPosition／mode，走棋來自實際 history。沒有偽造 ID、完成時間、結果或「全歷史完整」標籤。

透過原 replayGameTimeline 重播 Session 起點到目前，逐一比對目前棋面、輪走方、全部 positionHashes 與 repetitionHistory。不一致、已終局、資料超過 1024 著或封包上限時拒絕搜尋。驗證範圍是 VERIFIED_FROM_SESSION_ROOT；自訂起點或續弈之前的歷史不被虛構或納入結論。

## 搜尋選擇

review-v1：最多3層、預算1200ms、無隨機選擇，使用 canonical repetitionPrefix，停用不含完整歷史身分的 transposition reuse。既有 medium 為3層/900ms（少子可4層），hard 為6層/4500ms（殘局可增深），兩者不使用 canonical repetitionPrefix，因此第一版不採用。

同機三組動態比較：review-v1 約54–250ms、完成3層；hard 約4502–4507ms、完成4–5層。這是單次合成局面觀察，非效能承諾。對開局、中局、受將軍的車兵殘局均核對合法性；另有真實引擎一步將死 sanity。沒有已知最佳著 oracle 或人類棋力評分，因此候選品質仍有限，不能把合法性／一組戰術 sanity 泛化成最佳性。

搜尋需至少完成1層。若無結果、depth=0、錯誤或逾時，明確回報失敗，不採用引擎的未完成 fallback。UI watchdog 6000ms 包含 Worker 載入與搜尋，逾時 terminate；不改對手引擎的任何設定。

## 封包與生命週期

Request：kind、ticket、source、sourceKey、preset。source 含真實 timeline、board、side、repetition、positions、modeRevision、revision。sourceKey 是完整來源的精確 JSON 身分字串，沒有雜湊碰撞假設；不是匿名化資料，不傳送到網路。

Reply：kind、ticket、sourceKey、result(from/to/completed depth)、error、timeMs。Worker 與主執行緒只交換 primitive JSON 文字；解析前先檢查型別、524288字元／16層限制，拒絕物件、Proxy、getter；欄位白名單與 canonical replay 驗證後才使用。trusted live adapter 讀既有程式自己持有的資料，這不是對惡意同源 JavaScript 或替換瀏覽器 intrinsics 的防護。

主執行緒獨立保存真正 Session 參照、modeRevision、revision、棋面與輪次；結果再檢查完整來源字串、ticket、kind、深度與正式 legalMoves。不同 Session 即使資料字串相同也不能接收。generation、pending Worker 身分及 settled guard 拒絕舊、亂序、重複及晚到 error。成功／失敗皆結束該 Worker。

走棋／悔棋／新局使用既有 gameExport revision 失效點；離開、輪次變動、busy、modal、pagehide 等另同步清除。開啟 modal 的 MutationObserver 在事件迴圈 mutation checkpoint 失效，取消不會恢復舊建議。loading 使用 aria-disabled 與 click guard，保留鍵盤焦點；不把已聚焦按鈕設 disabled。

## 解釋界限

ENGINE_SEARCH_EVIDENCE：有限搜尋候選與完成深度，bestProven=false。分數不跨 Worker 邊界，也不作教學理由。

CANONICAL_FACT：用原 game-analysis 獨立試走副本，驗證合法、是否將軍、吃子及下一步是否存在合法立即回吃。已終局不聲稱仍有回吃。這些事實不是走法優劣、長期安全或必勝證明。

UNPROVEN_HYPOTHESIS：孩子對「對手可能怎麼應付」的想法仍待自行檢查，本版不理解／評分自由文字，也不自動給完整防守路線。

## 限制

只限正常人機玩家回合；pvp、複盤、獨立分析、殺局編輯／練習、終局與未核對歷史均不啟用。最大1024著，有限搜尋可能忽略長戰術。僅完整 Chrome、合成資料、模擬觸控；真機、螢幕閱讀器、真人 UAT、真實 BFCache、長期效能與教學成效未驗證。原 3D 棋盤完整鍵盤走棋不是本次新增功能；新增按鈕／取消／狀態說明可由鍵盤使用。

PR #21 仍 BLOCKED_PRODUCTION_ACCEPTANCE；Issue #22 OPEN，未重試 HTTP。PR #28 保持 Draft。本次不部署、合併或發布。
