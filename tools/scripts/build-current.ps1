# WestPlay 出包：按仓库里的版本号（Cargo.toml）出 Windows 安装包。
#
# 两步：`ui` 里 build:release（vite 构建 + patch-companion.mjs 打 vendor 面板补丁），再跑一遍
# patch-companion-onboarding.ps1（引导步/账号页的补丁，不在 panel-patches.json 里、必须单独打），
# 最后在 `app` 里 tauri build。
#
# 用法：pwsh -File tools/scripts/build-current.ps1
$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$version = (Select-String -Path (Join-Path $root 'Cargo.toml') -Pattern '^version\s*=\s*"([^"]+)"').Matches[0].Groups[1].Value
$log = Join-Path $root "build-$version.log"

$env:CARGO_HOME = 'D:\WestPlay-dev\toolchain\rust\cargo'
$env:RUSTUP_HOME = 'D:\WestPlay-dev\toolchain\rust\rustup'
$env:PATH = 'D:\WestPlay-dev\toolchain\rust\cargo\bin;' + $env:PATH
$env:TAURI_SIGNING_PRIVATE_KEY = Get-Content 'D:\WestPlay-dev\keys\westplay-cn.key' -Raw
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''

Set-Location $root
# 插件（westplay.dll）要跟着出：这一步以前没有，`target/release/westplay.dll` 一直是上一次谁手动编的产物，
# 改了 crates/plugin 也进不了包——2026-12-06 玩家那次「游戏里不显示车机」就是它：装的是 12-01 的旧插件、
# 配 3.0.5 的 host 与页面。编好再拷进 app/dist-plugin（bundle 从这里取，不是 target/release）。
$ErrorActionPreference = 'Continue'
cargo build -p westplay-plugin --release 2>&1 | Select-Object -Last 4
$plugin = Join-Path $root 'target\release\westplay.dll'
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $plugin)) { throw 'plugin build skipped: target/release has no westplay.dll' }
Copy-Item $plugin (Join-Path $root 'app\dist-plugin\westplay.dll') -Force
"plugin: $((Get-Item $plugin).Length) B, $((Get-Item $plugin).LastWriteTime)"

# 音乐中间层（netease_layer/*.py）要跟着出：安装包带的是 `netease-layer/python/netease_layer/` 那一份
# （`app/tauri.conf.json` 的 resources），它是 `tools/scripts/build-netease-layer.ps1` 的产物、不随源码
# 自动更新。2026-12-24 的 3.1.0 就是这样发的：源码里早有酷我（`kuwo.py`、`/kuwo/login`），包里还是 12-05
# 那份，玩家点「酷我音乐 → 登录」只看到 `{"error":"no such route","path":"/kuwo/login"}`。
# 这一步把源码同步进去（解释器目录不动，只换 .py），并对酷我的登录页做一次存在性断言。
$layerOut = Join-Path $root 'netease-layer\python\netease_layer'
if (-not (Test-Path $layerOut)) { throw "layer staging missing: $layerOut" }
Copy-Item (Join-Path $root 'netease_layer\*.py') $layerOut -Force
if (-not (Test-Path (Join-Path $layerOut 'kuwo.py'))) { throw 'layer staging: kuwo.py not copied' }
if (-not (Select-String -Path (Join-Path $layerOut 'server.py') -Pattern '/kuwo/login' -Quiet)) {
    throw 'layer staging: server.py has no /kuwo/login route'
}
"layer: $((Get-ChildItem $layerOut -Filter *.py).Count) modules staged"

Set-Location (Join-Path $root 'ui')
# vite writes warnings to stderr; with `Stop` those came back as terminating errors and killed the
# script before its patch step ran, so 3.0.5's first build shipped the unpatched panel (old main window).
$ErrorActionPreference = 'Continue'
npm run build:release 2>&1 | Tee-Object -FilePath (Join-Path $root "build-$version-ui.log") | Select-Object -Last 8
$code = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
if ($code -ne 0) { throw "ui build failed: $code" }

$bundle = Join-Path $root 'ui\dist\assets\companion-BB_QWF30.js'
if (-not (Test-Path $bundle)) { throw 'panel patch skipped: dist has no companion-BB_QWF30.js' }
$index = Get-Content (Join-Path $root 'ui\dist\index.html') -Raw
if ($index -notmatch 'companion-BB_QWF30.js') { throw 'panel patch skipped: dist/index.html points elsewhere' }

# 引导步与账号页的补丁：panel-patches.json 里没有这几条，漏了就是「引导页的改动丢了」。
& (Join-Path $PSScriptRoot 'patch-companion-onboarding.ps1') -Path $bundle

Set-Location (Join-Path $root 'app')
node (Join-Path $root 'node_modules\@tauri-apps\cli\tauri.js') build --bundles nsis --config (Join-Path $root 'tools\scripts\bundle-cn302.json') 1> $log 2> "$log.err"
if ($LASTEXITCODE -ne 0) { throw "tauri build failed: $LASTEXITCODE" }
"BUILD OK $version" | Out-File (Join-Path $root "build-$version.done")
