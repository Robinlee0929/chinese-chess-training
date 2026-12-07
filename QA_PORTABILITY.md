# 一般開發者的 QA 操作

不需要啟動 Codex、Gemini 或 ChatGPT。所有入口使用 Git、Node、PowerShell/標準 shell 與鎖定依賴。完整 clone，因歷史相容測試需要 Git 歷史。

工具：Node 22.23.2、Playwright 1.64.1（Firefox 157.0 revision 1555）、Ruby 3.2.3、Bundler 2.4.19、github-pages 232、Jekyll 3.10.0。依賴由 tools/qa/package-lock.json 與 Gemfile.lock 鎖定。Windows 使用 Playwright Chromium；Linux Hosted 使用現有 AppArmor 允許的系統 Chrome（Chromium 引擎），實際版本及 image 記入證據，不解除 namespace/Seccomp 限制。

先安裝已鎖定依賴（依賴取得不是測試 PASS）：

```text
npm ci --prefix tools/qa
cd tools/qa
npx playwright install chromium firefox
bundle install --gemfile Gemfile
```

Windows 可採原生 Ruby，或現有 WSL Ruby/Gem 環境；WSL 只用於建置。不得安裝常駐服務、註冊 Self-hosted 或提升管理員權限來繞過環境限制。OS 瀏覽器依賴若缺少，請環境維護者按標準方式準備，不能用 no-sandbox/TLS bypass。

乾淨來源中執行下列 PowerShell 入口，輸出目錄須是來源外的新目錄：

```powershell
./tools/qa/run-windows-qa.ps1 `
  -CommitSha '<40-hex-reviewed-SHA>' `
  -OutputDirectory 'C:/QA/run-new' `
  -AuthorizationFile 'C:/QA/owner-fallback.json' `
  -BrowserCachePath 'C:/QA/playwright-cache' `
  -WslGemHome '/path/to/locked-gem-home'
# 原生 Ruby 使用 -NativeRuby，不使用 -WslGemHome。
```

PowerShell 也可直接啟動同一個原生 Node QA 入口；它是標準獨立入口，不需要載入 PowerShell 腳本：

```powershell
node ./tools/qa/windows-qa.mjs '<40-hex-reviewed-SHA>' 'C:/QA/run-new' 'C:/QA/owner-fallback.json' --browser-cache 'C:/QA/playwright-cache' --wsl-gem-home '/path/to/locked-gem-home'
# 原生 Ruby 使用 --native-ruby。
```

兩種呼叫使用同一驗收程式。若 .ps1 因簽署政策不可用，可在允許執行 Node 的環境採用此原生 CLI；不以 Invoke-Expression 轉載腳本，不設定 Bypass，不修改執行政策。若原生 Node 亦被環境政策禁止，停止並交由環境管理者決定。

不需要更改 PowerShell 安全政策。若使用者環境禁止執行腳本，回報 BLOCKED 交由環境管理者決定；不要自動 Set-ExecutionPolicy。入口檢查完整 SHA、乾淨來源、Owner 備援紀錄及鎖定工具；使用自己的 TEMP/TMP/Profile。移除 AI/Token 等不必要環境值，但不讀取或上傳其內容。它依序執行版本檢查、政策控制、Chromium/Firefox 非覆寫預檢、26 組、真實 Gate/故障退出、掃描封存與重新解壓。失敗非零退出；原始輸出保留，不能用重寫 PASS 補救。

預檢與完整 Firefox 透過同一 factory 設定三項偏好。預檢原始協定確認 Firefox 接受設定，完整測試將每次實際 WebGL 和 Profile/Port 清理記入 browser-network.jsonl。個人 Profile、帳號及正式資料不使用。Node 測試外部 TCP 禁止，瀏覽器只准 loopback 與固定 Three.js CDN；這是程式層網路防護，不宣稱 OS 防火牆。

快速開發可在 tools/qa 執行 npm run qa:quick / qa:negative；不能取代正式完整證據。發布單平台 Gate：node tools/qa/gate-cli.mjs <evidence> --run-id <UUID>。沒有 Owner 發布核准時應 HOLD/Exit 1，完整必要證據仍須 valid。

Linux Hosted Workflow 對 PR29 的明確 HEAD 執行全部 26 組、真實 Gate、故障退出、政策/診斷拒收控制，再封裝 platform bundle。不包含 Windows Hosted 診斷或正式部署步驟。

下載與聯合核對需要標準 GitHub CLI（必要唯讀 Repository 權限）及 Python 3 的 ZIP 標準函式庫，無 AI 憑證：

```text
node tools/qa/download-hosted.mjs <run-id> <40-hex-SHA> <new-external-download-directory>
node tools/qa/cross-platform.mjs --sha <40-hex-SHA> --windows <local-platform.tar.gz> --linux <downloaded-hosted-platform.tar.gz> --hosted-receipt <download/hosted-receipt.json> --authorization <owner-fallback.json> --output <new-external-joint-directory>
```

聯合 CLI 實際重新查核 GitHub Provider metadata/ZIP bytes，不接受手填 PASS；重新解壓兩個 bundle、核對完整清單/雜湊，再執行同一 evidence 契約與雙平台條件。quality PASS/Exit 0 僅表示可以交 Owner 審查，release 永遠 HOLD。GitHub 無法讀取時不得假裝 Hosted 已驗證。

Artifact 只准必要來源、原始 Log、結果、來源/工具/授權紀錄；.git、.env、node_modules、Profile、快取不得納入。必要隱藏來源為 .github/workflows/qa-validation.yml、.gitignore、coach-api/.dev.vars.example；以內層 tar 保留，再比對 Manifest。失敗診斷獨立保存且不能作正式證據。

更換開發 AI：直接 clone Repository、安裝鎖定工具、執行同一入口與 Gate。沒有 AI 專屬路徑、會話權限或 API Key 前提。新的工具不能更改驗收結果，必須交付可重現修改和同 SHA 的原始證據。

PR31 回歸已內建在完整入口：ai-difficulty 執行原28個 Node案例及13個有效變異；runtime-contract 執行原三個教練腳本與 Firefox OFF/ON真Worker檢查。測試自動啟動127.0.0.1隔離Server，ON只覆寫單一config HTTP回應，所有產品檔案仍OFF且雜湊不變，毋須手改旗標/Cache。變異證據與原始輸出一併封存。Windows入口只移除已結束程序之自有TEMP空目錄，殘留檔案/程序仍FAIL；不刪個人資料。

PR31 viewport 原有 3,600 次原生交點選取完整保留。Task007 首次 Linux Hosted Run 46813045661 在 15 分鐘整組上限中止，僅跑到第3種尺寸；既有25組已通過。依實測更新有界執行預算：runtime-contract 70分鐘加5秒清理裕量、內部原viewport腳本60分鐘、Hosted Job 150分鐘；其他組別及每個原案例的等待條件、斷言與逾時負控不變。這不是產品效能標準放寬，任何未完成仍FAIL。新SHA仍須雙平台從頭重跑。
