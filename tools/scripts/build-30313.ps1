$ErrorActionPreference = 'Stop'
$env:CARGO_HOME = 'D:\WestPlay-dev\toolchain\rust\cargo'
$env:RUSTUP_HOME = 'D:\WestPlay-dev\toolchain\rust\rustup'
$env:PATH = 'D:\WestPlay-dev\toolchain\rust\cargo\bin;' + $env:PATH
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content 'D:\WestPlay-dev\keys\westplay-cn.key' -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''

Set-Location 'D:\WestPlay-dev\merge\ui'
npm run build:release 2>&1 | Tee-Object -FilePath 'D:\WestPlay-dev\merge\build-30313-ui.log' | Select-Object -Last 12
if ($LASTEXITCODE -ne 0) { throw "ui build failed: $LASTEXITCODE" }

Set-Location 'D:\WestPlay-dev\merge\app'
node 'D:\WestPlay-dev\merge\node_modules\@tauri-apps\cli\tauri.js' build --bundles nsis --config 'D:\WestPlay-dev\merge\tools\scripts\bundle-cn302.json' 1> 'D:\WestPlay-dev\merge\build-30313.log' 2> 'D:\WestPlay-dev\merge\build-30313.err.log'
if ($LASTEXITCODE -ne 0) { throw "tauri build failed: $LASTEXITCODE" }
'BUILD OK' | Out-File 'D:\WestPlay-dev\merge\build-30313.done'
