# QA 現況與候選身分

Task007 起採用混合驗收：Linux GitHub Hosted + Owner授權Windows LOCAL_FALLBACK。PR29維持Draft；正式發布HOLD，未核准Merge/Deploy。Owner 最新核准基準 b59944ea833cac8b5889d82ed7f8e96764ab3fb2（PR31；取代 bec21475f82a676e96e1487f0421f3101a7e78d1）。

修改前候選為 3f42db27905f50e668d454984f6d086f73894c3e（Task006）。Task006每個Hosted Windows方案各一次：2022強制覆寫診斷PASS，2025保留封鎖FAIL。歷史證據與首次失敗保留，不再研究其他強制設定；診斷不等於正式PASS。

本版本恢復完整Linux Workflow，Windows使用獨立PowerShell入口。三項正式Firefox偏好為false/false/true，禁止強制啟用。Task007候選完整SHA由Git與每次執行的Source Manifest決定；此來源文件不預先填寫未執行的PASS，也不內嵌造成自我參照的最終SHA。

正式結果必須由當次Linux下載Artifact、Windows重新解壓Artifact及聯合Gate產生。沒有新SHA的雙平台26/26、必要負向控制、工具/圖形證據與Owner備援紀錄前，READY_FOR_OWNER_MERGE_APPROVAL=NO。聯合品質完成後也僅能提出Owner審查建議，發布仍HOLD。

保留原開發工作區及未提交QA_HANDOFF.md。變更僅在隔離PR29候選，產品原始碼不改；不修改其他PR、正式網站、遠端Branch Protection或主分支。

Owner 已核准在隔離分支整合新 main，保留 PR31 所有產品功能、Cache 6a4ad6174a 與 AI_COACH_ENABLED=false。69 個 main 變更逐位元組核對；本任務新增修改限 QA。原 df2b02d39ae12291e6b513408aadee4ebd7f4c8f Windows 完整26組測試通過，但入口收尾偵測存活程序及空 mozilla-temp-files 目錄，整體 Exit1。原始紀錄及 ZIP 保留為 HISTORICAL_ONLY，不轉用新 SHA。初始存活 PID 未被舊 runner 保留，精確原因未證實；新入口保留初始及強制清理前 PID，限定5秒正常退出等待，仍有存活即 FAIL；僅清除自有 TEMP 的空目錄。程序追蹤綁定 PID 與建立時間，排除 PID 重用。

新基準把 PR31 的28項 Node 契約、13項原始變異控制及三組原始 Chrome 腳本納入既有 ai-difficulty/runtime-contract 組，新增 Firefox OFF/ON 真 Worker、合法候選、無自動行棋、資料不寫入與取消檢查。原26組及斷言不減少；詳細原案例/負控對照由新 SHA 的原始 Log 產生。ON 僅是隔離本機 Server 的合成回應；產品和 Artifact 保持 OFF。實際產品 Cache 6a4ad6174a 已由鎖定 main 原始位元組、index.html 與 cache --check 三者核對；測試檔既存 import query 不作發布版本依據。

Task007 第一個整合候選 e1707e828c5d57f4ae063257b8fea13efdab5378：Windows Local 26/26；Linux Hosted Run46813045661 25/26，新增viewport被15分鐘整組上限中止，沒有正式Linux Artifact或聯合PASS。原始CI Log與74檔診斷Artifact保留。原診斷收集器漏收巢狀coach summary/failure JSON與截圖，這些原檔無法由既有Artifact還原；完整子程序文字輸出仍在runtime-contract.log與CI Log。新版本修正有限群組預算與診斷納入清單，DA01–DA04檢查巢狀保留、無關檔排除及敏感資料拒收；既有測試不刪除。此歷史Windows PASS不得補新SHA驗收。
