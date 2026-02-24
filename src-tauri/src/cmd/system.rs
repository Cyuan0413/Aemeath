use super::config;

#[tauri::command]
pub fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[tauri::command]
pub fn set_clipboard_enabled_cmd(enabled: bool) {
    crate::set_clipboard_enabled(enabled);
}

#[tauri::command]
pub fn area_reset() {
    config::config_set("moveBounds".into(), serde_json::Value::Null);
}

/// 设置开机自启动（Windows 注册表方式）
#[tauri::command]
pub fn set_auto_startup(enable: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        let exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let exe_path = exe.to_string_lossy().to_string();
        let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
        let name = "AemeathDesktopPet";

        if enable {
            Command::new("reg")
                .args(["add", key, "/v", name, "/t", "REG_SZ", "/d", &exe_path, "/f"])
                .output()
                .map_err(|e| e.to_string())?;
        } else {
            Command::new("reg")
                .args(["delete", key, "/v", name, "/f"])
                .output()
                .map_err(|e| e.to_string())?;
        }
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        Err("暂不支持此平台".into())
    }
}

/// 获取是否开机自启动
#[tauri::command]
pub fn get_auto_startup() -> bool {
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
        let name = "AemeathDesktopPet";
        if let Ok(output) = Command::new("reg")
            .args(["query", key, "/v", name])
            .output()
        {
            return output.status.success();
        }
        false
    }
    #[cfg(not(target_os = "windows"))]
    {
        false
    }
}
