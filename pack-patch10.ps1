$env:CARGO_HOME='D:\WestPlay-dev\toolchain\rust\cargo'
$env:RUSTUP_HOME='D:\WestPlay-dev\toolchain\rust\rustup'
$env:PATH='D:\WestPlay-dev\toolchain\rust\cargo\bin;' + $env:PATH
$env:TAURI_SIGNING_PRIVATE_KEY=Get-Content 'D:\WestPlay-dev\keys\westplay-cn.key' -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD=''
Set-Location D:\WestPlay-dev\merge\app
node D:\WestPlay-dev\merge\node_modules\@tauri-apps\cli\tauri.js build --bundles nsis --config D:\WestPlay-dev\merge\tools\scripts\bundle-cn302.json *> D:\WestPlay-dev\merge\build-patch10.log
