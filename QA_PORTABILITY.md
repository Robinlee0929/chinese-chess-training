# 可攜式 QA 操作

來源：同一 Repository；QA 工具在 tools/qa，原產品及既有正式發布設定不變。需要 Git（歷史相容性測試讀取 `33f24e85e2aa8873145210c7da97bbc704ad2765`，因此建議完整 clone）、Node.js 22.23.2、npm 10.9.8。執行目錄不硬編碼個人路徑。

```text
cd tools/qa
npm ci
npx playwright install chromium firefox
npm run qa:quick
npm run qa:negative
npm run qa:full
npm run qa:browser
```

Linux 首次準備瀏覽器時需作業系統的 Playwright 依賴；由環境維護者安裝，不能以 `--no-sandbox` 或停用 TLS 繞過。Linux 無 Chrome channel 時，把 CHROME_PATH 設為已安裝 Chromium 的實際執行檔；Windows 可使用 Chrome channel。PLAYWRIGHT_BROWSERS_PATH 可以指定共用快取，但不能使用個人瀏覽器 profile。Firefox 由鎖定 Playwright 版本選擇。缺少任一必要瀏覽器就是 BLOCKED。

建置使用 Ruby 3.2.x、Bundler 2.4.19、tools/qa/Gemfile.lock（github-pages 232）。先 `bundle install --gemfile tools/qa/Gemfile`，可在外部 GEM_HOME 安裝；QA_GEM_HOME 指向該 gem home。Windows 建置需 WSL 的相同 Ruby/Gem 環境，Windows UI 測試仍記錄為 Windows，不能冒稱純 Windows 建置。Linux／WSL 使用 bash。

```powershell
# PowerShell：使用實際外部目錄；輸出目錄必須尚不存在。
$env:QA_OUTPUT = Join-Path $env:TEMP ('chess-qa-' + [guid]::NewGuid())
$env:QA_RUNNER = 'Windows local fallback'
# 如使用 WSL 的外部 gem home：$env:QA_GEM_HOME = '<Linux gem home>'
npm run qa:full
```

```bash
# Linux／WSL
export QA_OUTPUT="$(mktemp -u -d /tmp/chess-qa-evidence.XXXXXXXX)"
export QA_RUNNER='WSL local fallback'
# export QA_GEM_HOME='<external gem home>'
# export CHROME_PATH='<absolute Chromium executable>'
npm run qa:full
```

預設輸出為 OS temp 下新目錄。所有輸出在來源之外，拒絕覆寫。report.json 包含來源 SHA、dirty、來源摘要、各項命令、開始時間、耗時、Exit Code、統計、環境與限制；每個套件有原始 Log、run.json。evidence-manifest.json 包含所有輸出檔案雜湊。QA_FINDINGS_FILE 可提供額外已審查缺陷陣列；內建缺陷不能被此檔抹除。

建置：`npm run qa:build -- <new-external-site-directory>`；建置會複製來源快照，在快照產生 Jekyll 產物。純本機查看原始頁面可從 repository 執行 `python -m http.server 8000 --bind 127.0.0.1`，開啟 localhost:8000；必要驗收則由 browser 入口啟動正式 baseurl 產物。不能拿原始靜態站 smoke 代替正式建置測試。

網路界線：依賴安裝可用 npm／Ruby／Playwright 官方來源；產品瀏覽器需要固定 Three.js CDN。測試時移除 AI key／token 相關環境值，Node TCP 限 loopback，瀏覽器限 loopback 與 cdn.jsdelivr.net，啟用 Chromium sandbox。這不是完整 OS 防火牆；結合執行路徑稽核、實際網路紀錄與阻擋控制驗證沒有必要 AI 服務呼叫。純本機象棋搜尋引擎不是雲端 AI。選用 coach-api 的雲端整合不屬於此次必要網路測試，測試使用既有本機控制案例。

故障驗證：`node tools/qa/run.mjs negative --fault=exit`（從 repo 根目錄）必須非零；此為刻意注入的控制，不能計入正常 PASS。Gate 自身的缺證／SHA／provider 缺席測試使用同一 evaluateGate。不可把 BLOCKED 改成 PASS。

CI 僅有 `tools/qa/ci/qa.yml.example` 草案；不會自行出現在 GitHub Actions，也未變更 branch protection。Owner 審核後另行啟用、將 actions pin 至審核過的完整 SHA，並取得實際 CI 證據。Windows、Linux、CI 各自記錄結果，不能互相冒充。


## CHESS-QA-INDEPENDENCE-003 操作補充

完整執行後從 report.json 讀取 runId，執行 `node tools/qa/gate-cli.mjs <evidence> --run-id <runId>`。Artifact 使用 `node tools/qa/artifact.mjs <evidence> <new-external-artifact-dir> --run-id <runId>`：先驗證必要證據與明確檔案清單，再掃描敏感路徑／憑證、複製至隔離目錄、產生 SHA256SUMS、tar.gz 與外部 SHA-256，最後本機解壓重驗。輸出不得置於 source 或原 evidence 內，需系統 tar（Windows 內建 tar.exe／Linux tar）。上傳只選非隱藏的 tar.gz 和 sha256；不把 include-hidden-files 全面打開。只有 site-source/.gitignore 與 site-source/coach-api/.dev.vars.example 是允許的隱藏來源檔，其內容仍掃描。GitHub upload/download 必須在 Hosted CI 另驗；本機成功不代表 Hosted 成功。

26 個必要 suite ID 保留；gate-negative 增加 evidence-test.mjs、artifact-test.mjs、process-test.mjs。Linux suite 以獨立程序群啟動，追蹤該群與已確認衍生 PID／starttime，逾時先 SIGTERM（1 秒）再 SIGKILL（最多等2秒），保留原始 Log，程序仍在就 FAIL。Windows 正常結束路徑不變；逾時只對本次 PID 執行 taskkill /T /F 並有界等待，沒有全域 kill。程序測試核對每個 PID、HTTP port 以及獨立 sentinel。非回應／多層控制本身仍是必要測試，不能因平台不同跳過。

CI 草案仍只啟用 Ubuntu 定義（尚未放入 .github/workflows），Windows／WSL CLI 均保留。未新增 Windows Hosted job 或變更正式發布。source、suite、Artifact 的後續問題應以原始 Log 判定，不以自然語言 PASS 覆蓋。
