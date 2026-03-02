// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod cmd;

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem},
    tray::TrayIconBuilder,
    Emitter, Listener, Manager,
};

/// 剪贴板监听开关（跨线程共享）
static CLIPBOARD_ENABLED: AtomicBool = AtomicBool::new(true);

pub fn clipboard_enabled() -> bool {
    CLIPBOARD_ENABLED.load(Ordering::Relaxed)
}

pub fn set_clipboard_enabled(v: bool) {
    CLIPBOARD_ENABLED.store(v, Ordering::Relaxed);
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![
            cmd::config::config_get,
            cmd::config::config_set,
            cmd::config::config_get_all,
            cmd::screen::get_screen_bounds,
            cmd::screen::get_work_area_bounds,
            cmd::screen::get_work_area_bounds_at_point,
            cmd::screen::get_cursor_position,
            cmd::screen::get_all_displays,
            cmd::chat::chat_send,
            cmd::system::quit_app,
            cmd::system::set_auto_startup,
            cmd::system::get_auto_startup,
            cmd::system::set_clipboard_enabled_cmd,
            cmd::system::area_reset,
        ])
        .setup(|app| {
            // --- 初始化配置 ---
            cmd::config::init_config(app.handle());

            // --- 系统托盘 ---
            let chat = MenuItemBuilder::with_id("chat", "💬 聊天").build(app)?;
            let click_through =
                MenuItemBuilder::with_id("click-through", "🖱 开启鼠标穿透").build(app)?;
            let settings = MenuItemBuilder::with_id("settings", "⚙ 设置").build(app)?;
            let about = MenuItemBuilder::with_id("about", "ℹ 关于").build(app)?;
            let quit = MenuItemBuilder::with_id("quit", "❌ 退出").build(app)?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let sep2 = PredefinedMenuItem::separator(app)?;

            let menu = MenuBuilder::new(app)
                .item(&chat)
                .item(&click_through)
                .item(&sep1)
                .item(&settings)
                .item(&about)
                .item(&sep2)
                .item(&quit)
                .build()?;

            // 监听前端事件，动态更新托盘菜单文字
            let ct_item = click_through.clone();
            app.listen("update-click-through-label", move |event: tauri::Event| {
                if let Ok(payload) = serde_json::from_str::<serde_json::Value>(event.payload()) {
                    let enabled = payload.get("enabled").and_then(|v| v.as_bool()).unwrap_or(false);
                    let text = if enabled {
                        "🖱 关闭鼠标穿透"
                    } else {
                        "🖱 开启鼠标穿透"
                    };
                    let _ = ct_item.set_text(text);
                }
            });

            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("爱弥斯桌宠")
                .menu(&menu)
                .on_menu_event(move |app, event| {
                    let id = event.id().as_ref();
                    match id {
                        "quit" => {
                            app.exit(0);
                        }
                        action => {
                            // 通知前端打开对应面板
                            let action_name = match action {
                                "chat" => "open-chat",
                                "click-through" => "toggle-click-through",
                                "settings" => "open-settings",
                                "about" => "open-about",
                                _ => return,
                            };
                            let _ = app.emit("tray-action", action_name);
                        }
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::DoubleClick { .. } = event {
                        if let Some(win) = tray.app_handle().get_webview_window("main") {
                            let _ = win.show();
                            let _ = win.set_focus();
                        }
                    }
                })
                .build(app)?;

            // --- 剪贴板后台监听 ---
            let app_handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                clipboard_watcher(app_handle).await;
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("启动应用失败");
}

/// 每秒轮询剪贴板，检测变化后通知前端
async fn clipboard_watcher(app: tauri::AppHandle) {
    let mut last_text = String::new();
    let mut cooldown_until: u64 = 0;

    loop {
        tokio::time::sleep(std::time::Duration::from_secs(1)).await;

        if !clipboard_enabled() {
            continue;
        }

        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;

        if now < cooldown_until {
            continue;
        }

        let text = match arboard::Clipboard::new().and_then(|mut cb| cb.get_text()) {
            Ok(t) => t,
            Err(_) => continue,
        };

        if text.is_empty() || text == last_text {
            continue;
        }
        last_text = text.clone();

        let clip_type = detect_clipboard_type(&text);
        match clip_type {
            "foreign" | "text" => {
                cooldown_until = now + 5000;
                let _ = app.emit(
                    "clipboard-changed",
                    serde_json::json!({ "type": clip_type, "content": text }),
                );
            }
            _ => {}
        }
    }
}

fn detect_clipboard_type(text: &str) -> &'static str {
    let trimmed = text.trim();
    if trimmed.len() < 2 {
        return "empty";
    }
    // URL
    if trimmed.starts_with("http://") || trimmed.starts_with("https://") {
        return "skip";
    }
    // 文件路径
    if trimmed.len() > 2 && trimmed.as_bytes()[1] == b':' && trimmed.as_bytes()[2] == b'\\' {
        return "skip";
    }
    // 太短
    if trimmed.len() < 10 {
        return "short";
    }
    // 外语 / 中文检测
    let non_ascii = trimmed.chars().filter(|c| *c as u32 > 127).count();
    let total = trimmed.chars().count();
    if total > 0 {
        let ratio = non_ascii as f64 / total as f64;
        if ratio < 0.3 {
            return "foreign";
        }
        if trimmed.len() > 50 {
            return "text";
        }
    }
    "short"
}
