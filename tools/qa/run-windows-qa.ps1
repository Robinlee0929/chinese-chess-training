[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{40}$')][string]$CommitSha,
    [Parameter(Mandatory=$true)][string]$OutputDirectory,
    [Parameter(Mandatory=$true)][string]$AuthorizationFile,
    [string]$BrowserCachePath,
    [string]$WslGemHome,
    [switch]$NativeRuby
)
$ErrorActionPreference = 'Stop'
$qaRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$oldLocation = Get-Location
$names = @('PLAYWRIGHT_BROWSERS_PATH','QA_GEM_HOME','QA_NATIVE_RUBY')
$saved = @{}
foreach ($name in $names) { $saved[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
$code = 1
try {
    if ($env:OS -ne 'Windows_NT') { throw 'This entry requires Windows.' }
    if ($env:GITHUB_ACTIONS) { throw 'LOCAL_FALLBACK cannot run with a Hosted identity.' }
    if (-not (Test-Path -LiteralPath $AuthorizationFile -PathType Leaf)) { throw 'Owner fallback authorization record is required.' }
    if ($BrowserCachePath) { $env:PLAYWRIGHT_BROWSERS_PATH = [IO.Path]::GetFullPath($BrowserCachePath) }
    if ($WslGemHome) { $env:QA_GEM_HOME = $WslGemHome }
    $env:QA_NATIVE_RUBY = $(if ($NativeRuby) { '1' } else { '0' })
    Set-Location -LiteralPath $qaRoot
    & node (Join-Path $PSScriptRoot 'windows-qa.mjs') $CommitSha ([IO.Path]::GetFullPath($OutputDirectory)) ([IO.Path]::GetFullPath($AuthorizationFile))
    $code = $LASTEXITCODE
} catch {
    Write-Error $_ -ErrorAction Continue
    $code = 1
} finally {
    Set-Location -LiteralPath $oldLocation.Path
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $saved[$name], 'Process') }
}
exit $code
