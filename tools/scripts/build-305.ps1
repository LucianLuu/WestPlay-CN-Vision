$ErrorActionPreference = 'Stop'
$env:CARGO_HOME = 'D:\WestPlay-dev\toolchain\rust\cargo'
$env:RUSTUP_HOME = 'D:\WestPlay-dev\toolchain\rust\rustup'
$env:PATH = 'D:\WestPlay-dev\toolchain\rust\cargo\bin;' + $env:PATH
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content 'D:\WestPlay-dev\keys\westplay-cn.key' -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''

Set-Location 'D:\WestPlay-dev\merge\ui'
# vite writes warnings to stderr; with `Stop` those came back as terminating errors and killed the
# script before its patch step ran, so 3.0.5's first build shipped the unpatched panel (old main window).
$ErrorActionPreference = 'Continue'
npm run build:release 2>&1 | Tee-Object -FilePath 'D:\WestPlay-dev\merge\build-305-ui.log' | Select-Object -Last 8
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
if ($code -ne 0) { throw "ui build failed: $code" }
if (-not (Test-Path 'D:\WestPlay-dev\merge\ui\dist\assets\companion-BB_QWF30.js')) { throw 'panel patch skipped: dist has no companion-BB_QWF30.js' }
$index = Get-Content 'D:\WestPlay-dev\merge\ui\dist\index.html' -Raw
if ($index -notmatch 'companion-BB_QWF30.js') { throw 'panel patch skipped: dist/index.html points elsewhere' }

Set-Location 'D:\WestPlay-dev\merge\app'
node 'D:\WestPlay-dev\merge\node_modules\@tauri-apps\cli\tauri.js' build --bundles nsis --config 'D:\WestPlay-dev\merge\tools\scripts\bundle-cn302.json' 1> 'D:\WestPlay-dev\merge\build-305.log' 2> 'D:\WestPlay-dev\merge\build-305.err.log'
if ($LASTEXITCODE -ne 0) { throw "tauri build failed: $LASTEXITCODE" }
'BUILD OK' | Out-File 'D:\WestPlay-dev\merge\build-305.done'
