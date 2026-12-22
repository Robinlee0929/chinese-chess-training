# U3-01B-4H2 — 下一步操作與自願參考走法

起點：PR #28 `789bf16b82245623464b08ac85236bfef80f4827`；main `bec21475f82a676e96e1487f0421f3101a7e78d1`。

Owner 已實際回報 **OWNER_HINT_UX_GATE=NOT_PASS**：能理解提示文字，但常不知道下一個操作，部分核對結果不清楚，也需要具體參考走法。這是已確認的 UX 回饋，不是推測孩子棋力不足。此次技術修復不會自行把 Owner Gate 改成 PASS。

## 新操作流程

1. 看一看：畫面明確要求按「開始試走」。尚未開始時不提供參考棋步。
2. 走一步：顯示「輪到紅方／黑方。請點一枚…棋子，再點你想走到的位置」。選棋後改成請點落點，Esc 可取消。
3. 有需要才按「提示」→「再提示一點」。之前的提醒不顯示走法。
4. 孩子再主動按「給我一個可以試的走法」，才核對並揭露一個起點、落點、研究理由。棋盤用①②和不同框線標示，無障礙名稱同時說明起點／落點；焦點回到起點，但不選棋、不下棋。
5. 孩子自己點①再點②；也可以走另一個合法位置，沒有走法一致率或好壞評分。選好①後的操作文字會改成「請點②」。下一手由孩子自己扮演對方。
6. 已走棋後可主動「檢查剛剛這一步」。若吃子後存在立即合法回吃，說明「你剛才吃到一枚棋子，但對方下一步可能吃回你的棋子」。再按「看看對方怎麼吃回」才提供一個已驗證反例，仍由孩子手動試走。
7. 無適用建議會明確說沒有核對過的走法；不選任意合法著填補。驗證失敗／拒絕會保留棋盤，在對話框內顯示可聚焦的下一步說明。

已主動驗證的終局只指向「悔棋／回到起點」，不再同時要求繼續走棋。這項已知事實綁定目前 model owner 與 Session／epoch／branch／node／stage；換局或返回其他節點不沿用。預設不為此額外揭露未要求的終局事實。

## 獨立教學資料與證據

`move-lessons.mjs` 是手工選定的六筆教學資料，不 import `fixtures.json`，也不從測試 expected 欄位產生畫面。資料只適用於現有 A/B/C/D 合成來源；未提供棋譜評分、搜尋或完整解答。

下表供成人審查，不是預設給孩子看的畫面。座標為核心零起算 `(r,c)`；畫面使用一開始算的「列／行」及①②。

| ID | 適用歷史 | 手工參考走法 | 重新核對的理由條件 |
|---|---|---|---|
| A-0 | A 根局面 | 紅車 (7,0)→(7,4) | 合法且形成將軍；讓孩子練習找應付方法 |
| A-1 | 僅 A-0 之後 | 黑車 (8,0)→(8,4) | 原本被將軍，此著合法，能應付目前將軍 |
| B-0 | B 根局面 | 紅車 (4,0)→(6,0) | 合法吃子且存在立即合法回吃；研究吃子與被回吃的差別 |
| B-1 | 僅 B-0 之後 | 黑車 (6,3)→(6,0) | 合法捕獲上一手剛走的棋子 |
| C-0 | C 根局面 | 紅車 (2,0)→(2,4) | 確認移動的是車且此著合法；練習接著替對方找回應，不宣稱改善安全 |
| D-0 | D 根局面 | 紅車 (8,0)→(8,4) | 合法將軍，但非一步將死；刻意不是測試 fixture 的將死答案 |

每筆必須同時匹配：完整 source（含 sourceId、sourceSessionId、棋面、輪次、歷史）、來源歷史加精確 route、目前棋面加輪次、ply、route 內容。三個獨立 SHA-256 鍵明確命名為 `curriculumSourceKey`、`curriculumHistoryRouteKey`、`curriculumBoardSideKey`；使用既有 Browser Core 的 `fingerprintJSON()`，**不冒稱是 Core 內部含正規化歷史的 positionFingerprint**。

`move-guidance-model.mjs` 包住未修改的 guidance-model。以來源 JSON 建立隔離 Browser Core，重播孩子目前路線，核對棋面，再執行指定建議。必須通過原有合法走法判定及理由條件，才回傳一個走法。動態吃回反例必須來自目前 Core 的立即合法回應，落點等於上一著落點，再透過 Core 實際驗證捕獲；不能拿任意吃子當反例。

有限事實標為 CANONICAL_FACT；走法品質 NOT_PROVEN、完整變化 continuationProved=false。不製造 ENGINE_SEARCH_EVIDENCE，因為沒有搜尋；不把孩子說法或建議價值升格成已證明事實。歷史未知仍為未知，不能推論整局勝負。

## 生命週期與邊界

新 API 僅收 JSON 字串，先經既有嚴格 parser，再檢查 type/token 白名單。物件、getter、Proxy 不被反射或 stringify。建議回傳值只含複製資料，沒有內部 Session handle。

來源與即時 Session token、branch/node context 綁定；generation、遞增一次性 request serial、token 比對共同拒絕舊、跨 Session 及亂序結果。act／guide／check／verifyPrediction／destroy 都會失效待處理建議；UI 另核對 owner、epoch、模式、開啟狀態與 token。

走棋、悔棋、返回、節點／分支／模式切換、重置、換局及提示關閉會移除實際 DOM 內容、標記與無障礙後綴。建立參考不寫筆記、不新增分支、不自動走棋；原分支與紀錄仍由既有模型管理。沒有 localStorage、IndexedDB、Worker、網路 AI 或正式資料存取。

## 畫面

桌面參考走法：
![Desktop reference](design/move-guidance/reference-desktop.png)

手機參考走法（44px 交點，必要時局部平移）：
![Mobile reference](design/move-guidance/reference-mobile.png)

手機主動核對後：
![Mobile check](design/move-guidance/check-mobile.png)

技術測試不能證明孩子已能獨立操作。Owner 新版複驗待執行；CHILD_UAT=NOT_RUN、TEACHER_UAT=NOT_RUN。
