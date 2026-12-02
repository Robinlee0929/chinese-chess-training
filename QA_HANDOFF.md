# QA 交接格式 — 混合獨立驗收

TASK_ID=CHESS-QA-INDEPENDENCE-007；Repository=Robinlee0929/chinese-chess-training；PR=29（Draft）。此文件定義格式，不自行宣告任何新 SHA 測試通過。

每次候選需填入：TASK_ID、Repository、Branch、完整Commit SHA、PR Number、修改範圍、功能需求、驗收標準、本機實際指令/數量/Exit Code/耗時與原始Log、已知限制、建置啟動方式、待獨立驗證風險。候選SHA以 git rev-parse HEAD 取得，不以branch或歷史測試數替代。

此次修改限QA/CI/文件：恢復Linux完整Hosted CI、建立Windows PowerShell Local Fallback、明確非覆寫Firefox偏好、保留26組與診斷拒收、增加聯合Gate。產品功能需求不變。驗收為同SHA兩平台26/26、所有原有斷言/Oracle/負向控制、真實故障退出、實際下載與封存驗證、AI非必要依賴。任何必要缺失HOLD。

Windows：執行 tools/qa/run-windows-qa.ps1，附Owner執行授權；證據標記LOCAL_FALLBACK及WSL_BUILD_ONLY或原生Ruby，不能冒稱Hosted。Linux：提供實際Run/Job URL、HEAD SHA、Runner Image與下載Artifact。聯合Gate要求獨立Run ID與相同來源。詳細指令見QA_PORTABILITY.md。

交接至少包含：SOURCE_COMMIT/manifest、變更diff、工具版本、各平台report.json與原始Log、正常/異常Gate結果、負向案例新舊對照、Firefox協定/Renderer/像素證據、Profile/程序清理、Owner fallback紀錄、Hosted下載receipt/metadata、雙平台聯合結果、SHA256SUMS與外層ZIP SHA256。只封裝必要檔案，排除個人Profile、憑證、.env、node_modules與無關歷史ZIP；保留原始失敗，不能覆寫。

已知限制：Windows2022 WARP僅圖形覆寫診斷成功，Windows2025標準預檢失敗；停止Hosted Windows圖形研究。Task006所有證據保留，不作正式PASS。Local來源需要Owner信任操作者；GitHub來源以服務metadata核對。有限Oracle不是完整棋規引擎。外部AI報告為選用，已知必要缺陷仍阻擋。

一般開發者、人類或替代AI皆使用相同Repository、鎖檔與入口，不需要人工傳ZIP才能執行平常測試。正式結果只採當次新SHA證據；本文件與歷史報告都不能補足未執行項目。

本候選基準更新依 Owner 後續授權為 b59944ea833cac8b5889d82ed7f8e96764ab3fb2。須附 MAIN_INTEGRATION_VERIFICATION、69檔保留證據、PR31回歸與新舊案例對照。舊基準 df2b02d39ae12291e6b513408aadee4ebd7f4c8f 的26組PASS/入口清理FAIL僅歷史證據，不能補新SHA。產品Coach預設OFF/Cache6a4ad6174a保持新main內容，ON只本機合成。
