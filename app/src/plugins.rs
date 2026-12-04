//! 主窗口「地图」页的插件卡片，给它的那份清单与状态。
//!
//! Tauri 自己的 asset 服务只认构建时的 `dist`，玩家后来装进来的 `ui/plugins` 不在里面：卡片在页面上
//! `fetch('/plugins/plugins.json')` 拿不到东西。所以清单与每个插件的 `plugin.json`、它写的状态文件都由
//! 这里读盘交出去（百步 2026-12-02 的接入请求：地图页从插件清单发现一张卡）。
//!
//! 只读，而且只读 `ui/plugins` 下、规矩以内的 id 与相对路径；没有任何模块被执行。

use serde_json::{json, Value};
use std::fs;
use tauri::{AppHandle, Manager};

/// 插件 id 的规矩，与车机 loader 的同一套。
fn valid_id(id: &str) -> bool {
    let bytes = id.as_bytes();
    !bytes.is_empty()
        && bytes.len() <= 64
        && (bytes[0].is_ascii_lowercase() || bytes[0].is_ascii_digit())
        && bytes
            .iter()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || *b == b'_' || *b == b'-')
}

/// 相对插件目录的文件名：不许跳出目录。
fn valid_file(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 128
        && !name.starts_with('/')
        && !name.contains('\\')
        && name.split('/').all(|part| !part.is_empty() && part != "." && part != "..")
}

/// 插件清单里的每个 id，它的 `plugin.json` 与状态文件。没有 `mapCard` 段的也交出去（`state` 为 null）：
/// 这类插件可能自己在面板页画卡（老的百步 2.1.2 就是），页面要知道它是谁才能把那张卡收进来。
#[tauri::command]
pub async fn plugin_cards(app: AppHandle) -> Result<Value, String> {
    let dir = app
        .path()
        .resource_dir()
        .map_err(|error| error.to_string())?
        .join("ui")
        .join("plugins");
    let ids: Vec<String> = fs::read_to_string(dir.join("plugins.json"))
        .ok()
        .and_then(|text| serde_json::from_str::<Vec<String>>(&text).ok())
        .unwrap_or_default()
        .into_iter()
        .filter(|id| valid_id(id))
        .collect();

    let mut cards = Vec::new();
    for id in ids {
        let Ok(text) = fs::read_to_string(dir.join(&id).join("plugin.json")) else { continue };
        let Ok(manifest) = serde_json::from_str::<Value>(&text) else { continue };
        let state = manifest
            .get("mapCard")
            .filter(|card| card.is_object())
            .and_then(|card| card.get("state"))
            .and_then(Value::as_str)
            .filter(|name| valid_file(name))
            .and_then(|name| fs::read_to_string(dir.join(&id).join(name)).ok())
            .and_then(|text| serde_json::from_str::<Value>(&text).ok())
            .unwrap_or(Value::Null);
        cards.push(json!({ "id": id, "manifest": manifest, "state": state }));
    }
    Ok(Value::Array(cards))
}

/// 卡片上的按钮要交给插件自己干，而插件只认自己注册的深链（百步 2.1.2 是
/// `baibu-map://recognize|cancel|report/<installId>`）：面板的 WebView 不把自定义 scheme 交给系统
/// （Tauri 的导航过滤把它挡在窗口里），所以由这里查一次注册表、用系统的关联打开。
///
/// 协议名由插件自己定：先试 `<id>-map`（百步的事实），再试 `<id>`。
#[tauri::command]
pub async fn plugin_link(id: String, action: String, install: String) -> Result<String, String> {
    const ACTIONS: [&str; 3] = ["recognize", "cancel", "report"];
    if !valid_id(&id) {
        return Err("invalid plugin id".into());
    }
    if !ACTIONS.contains(&action.as_str()) {
        return Err(format!("unknown action: {action}"));
    }
    if install.is_empty()
        || install.len() > 64
        || !install.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    {
        return Err("invalid install id".into());
    }
    let scheme = [format!("{id}-map"), id.clone()]
        .into_iter()
        .find(|scheme| scheme_registered(scheme))
        .ok_or_else(|| format!("{id} 没有注册深链"))?;
    let url = format!("{scheme}://{action}/{install}");
    open_url(&url)?;
    Ok(url)
}

/// 这个协议在系统里注册过没有（`HKCU\Software\Classes\<scheme>` 带 `URL Protocol`）。
fn scheme_registered(scheme: &str) -> bool {
    if !scheme.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-') {
        return false;
    }
    let key = format!("HKCU\\Software\\Classes\\{scheme}");
    reg_query(&key, "URL Protocol") || reg_query(&key, "")
}

#[cfg(windows)]
fn reg_query(key: &str, value: &str) -> bool {
    let mut command = std::process::Command::new("reg");
    command.arg("query").arg(key);
    if value.is_empty() {
        command.arg("/ve");
    } else {
        command.arg("/v").arg(value);
    }
    command
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .status()
        .map(|status| status.success())
        .unwrap_or(false)
}

#[cfg(not(windows))]
fn reg_query(_key: &str, _value: &str) -> bool {
    false
}

#[cfg(windows)]
fn open_url(url: &str) -> Result<(), String> {
    // 走 shell 的协议关联，不经过 cmd，URL 原样递过去（`&`、`?` 都不用担心）。
    std::process::Command::new("rundll32")
        .args(["url.dll,FileProtocolHandler", url])
        .spawn()
        .map(|_| ())
        .map_err(|error| error.to_string())
}

#[cfg(not(windows))]
fn open_url(url: &str) -> Result<(), String> {
    std::process::Command::new("xdg-open")
        .arg(url)
        .spawn()
        .map(|_| ())
        .map_err(|error| error.to_string())
}

/// 老插件（百步 2.1.2）把自己那份状态留在 `westplay-maps://<id>-status/` 下（WestPlay 的地图目录里）：
/// `status.json` 装没装、在识别/完成/失败，`progress.json` 第几步与 2 秒一次的心跳，`report.json` 报错包。
///
/// 页面本来能 fetch 它，但 WebView 会把同一地址的响应缓存住——识别中的心跳就看不见了。这里直接读盘交出去，
/// 与缓存无关。`status.json` 不在（这个插件不这么留状态）时返回 null。
#[tauri::command]
pub async fn plugin_feed(app: AppHandle, id: String) -> Result<Value, String> {
    if !valid_id(&id) {
        return Err("invalid plugin id".into());
    }
    let dir = app
        .path()
        .app_local_data_dir()
        .map_err(|error| error.to_string())?
        .join("maps")
        .join(format!("{id}-status"));
    let read = |name: &str| {
        fs::read_to_string(dir.join(name))
            .ok()
            .and_then(|text| serde_json::from_str::<Value>(&text).ok())
    };
    let Some(status) = read("status.json") else { return Ok(Value::Null) };
    Ok(json!({
        "status": status,
        "progress": read("progress.json"),
        "report": read("report.json"),
    }))
}

/// 卡片上按下的一颗按钮，写成插件目录里的 `command.json`：插件在车机里跑着就自己读它、自己干
/// （百步 2026-12-03 的接入建议：WestPlay 点按钮时把操作交给插件）。
///
/// 与卡片页面的 `localStorage` 那条不冲突：那一份是面板页自己的，插件在另一个 WebView、另一个
/// profile 上，读不到；这一份是文件，两个页面都够得着。
#[tauri::command]
pub async fn plugin_command(app: AppHandle, id: String, action: String) -> Result<Value, String> {
    const ACTIONS: [&str; 3] = ["rescan", "cancel", "report"];
    if !valid_id(&id) {
        return Err("invalid plugin id".into());
    }
    if !ACTIONS.contains(&action.as_str()) {
        return Err(format!("unknown action: {action}"));
    }
    let dir = app
        .path()
        .resource_dir()
        .map_err(|error| error.to_string())?
        .join("ui")
        .join("plugins")
        .join(&id);
    if !dir.is_dir() {
        return Err(format!("no plugin installed: {id}"));
    }
    let at = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|taken| taken.as_millis() as u64)
        .unwrap_or(0);
    let body = json!({ "action": action, "at": at });
    let text = serde_json::to_string_pretty(&body).map_err(|error| error.to_string())?;
    fs::write(dir.join("command.json"), text).map_err(|error| error.to_string())?;
    Ok(body)
}
