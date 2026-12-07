# Owner 控制的混合 QA 政策

CHESS-QA-INDEPENDENCE-007；適用 PR #29。這是 QA 執行與證據規範，不修改正式發布核准權限。

- Owner 決定必要需求、備援使用、合併與最終發布；本次僅授權 LOCAL_FALLBACK，沒有發布核准。
- Developer 可為人類或任意開發工具。必要程式、鎖檔、測試、Gate 均在 Repository，不依賴 AI 對話或專屬工作區。
- Linux：GitHub Hosted Ubuntu 24.04，完整 26 組。
- Windows：Owner 明確授權的隔離 LOCAL_FALLBACK，完整 26 組；不註冊 Self-hosted Runner、不安裝服務。可使用 WSL Ruby 建置，但 Windows 瀏覽器仍在 Windows，證據必須標記 WSL_BUILD_ONLY。
- Gemini 是 OPTIONAL_EXTERNAL_QA_PROVIDER；ChatGPT、Codex 亦為選用工具。外部報告缺席不單獨阻擋；已知必要品質缺陷仍阻擋。

兩平台須同一完整 Commit SHA、乾淨來源及相同 Source Manifest，各自獨立 Run ID。原 26 組、Oracle、瀏覽器突變、故障退出與斷言不得省略。額外聯合 Gate 控制加入 gate-negative 組，測試總數可以增加，不以歷史 PASS 補足。

正式 Firefox 必須明確設定 webgl.angle.force-warp=false、webgl.force-enabled=false、extensions.blocklist.enabled=true。預檢保存 Browser.enable 真實 request/ack、版本、Renderer、WebGL2 像素讀回、GL Error 及無 Context 負向控制。正式測試共用同一啟動策略，逐次記錄設定摘要、實際 WebGL 與 Profile 清理。預檢失敗停止，不強制啟用、不研究其他 Hosted Windows 圖形參數。Task006 的診斷證據永久不是正式驗收來源。

Local Fallback 必須提供 Owner 可核對的執行授權紀錄，包含 taskId、原指示摘錄、Repository、PR、完整 SHA、sourceDigest 及範圍。kind=LOCAL_FALLBACK_EXECUTION；releaseApproval=false；graphicsOverrideAllowed=false；selfHostedRegistrationAllowed=false。它是人工授權的可審查轉錄，不是數位簽章，也不是發布核准。執行者不能自行擴張授權。Owner 核對原指示及本機操作者/環境的信任。

Hosted 來源以實際 GitHub Run/Job、Provider Artifact digest、下載 ZIP 及完整內部雜湊核對；聯合 CLI 重新向 GitHub 驗證 metadata。本機來源沒有 GitHub 執行身分或硬體證明；以乾淨來源、執行授權、原始 Log、工具版本、程序清理及封裝重新解壓核對，仍依賴 Owner 對本機操作者的信任。不得偽造 GITHUB_ACTIONS 或聲稱 Local 為 Hosted。雜湊證明內容一致，不等於執行者身分認證。

tools/qa/findings.json 的必要未解缺陷不能由選用供應商或補充報告抹除。HIGH 風險保留有限且獨立的明確棋規 Oracle；它不是全功能引擎 Oracle，範圍以 oracle-fixtures.json 為準。原 Gemini 驗證器缺少將帥照面及己方被將判定，不能替代完整必要驗收。

任何 FAIL、BLOCKED、NOT_RUN、缺證、過期、錯 SHA、單平台或圖形覆寫均維持 HOLD。不得修改品質標準取得 PASS。Owner 的發布核准不可覆蓋其他必要失敗。PR 保持 Draft，合併/部署需另外授權。

Owner 後續明確核准整合 PR31 的 b59944ea833cac8b5889d82ed7f8e96764ab3fb2；若 main 再變、衝突無法安全處理或需要修改產品邏輯，停止回報。所有 PR31 新增回歸為必要測試，外部 AI 選用不會豁免教練產品的品質驗收。
