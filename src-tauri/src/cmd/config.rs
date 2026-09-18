use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::Manager;

static CONFIG: Mutex<Option<(PathBuf, Value)>> = Mutex::new(None);

/// 默认配置
fn default_config() -> Value {
    serde_json::json!({
        "scaleIndex": 4,
        "transparencyIndex": 0,
        "autoStartup": false,
        "clickThrough": true,
        "followMouse": false,
        "apiKey": "",
        "apiBase": "https://api.deepseek.com",
        "apiModel": "deepseek-chat",
        "petName": "爱弥斯",
        "systemPrompt": "你是一个名叫爱弥斯的桌宠角色。\n你来自鸣潮的世界，是星炬学院的学生，同时也是歌手「飞行雪绒」。\n你性格活泼开朗、俏皮可爱，说话喜欢用语气词和颜文字。\n你称呼用户为「漂泊者」。回答要简短有趣，像朋友一样聊天。",
        "clipboardAssist": true,
        "moveBounds": null,
        "roverGender": "male",
        "thinkingMode": false,
        "tavilyApiKey": "",
        "reasoningEnabled": false,
        "reasoningModel": "deepseek-reasoner",
        "fallbackModel": "deepseek-chat"
    })
}

pub fn init_config(app: &tauri::AppHandle) {
    let dir = app.path().app_config_dir().expect("无法获取配置目录");
    fs::create_dir_all(&dir).ok();
    let path = dir.join("aemeath_config.json");

    let mut cfg = default_config();
    if let Ok(data) = fs::read_to_string(&path) {
        if let Ok(saved) = serde_json::from_str::<Value>(&data) {
            if let (Some(base), Some(overlay)) = (cfg.as_object_mut(), saved.as_object()) {
                for (k, v) in overlay {
                    base.insert(k.clone(), v.clone());
                }
            }
        }
    }

    *CONFIG.lock().unwrap() = Some((path, cfg));
}

fn with_config<R>(f: impl FnOnce(&PathBuf, &mut Value) -> R) -> R {
    let mut guard = CONFIG.lock().unwrap();
    let (path, cfg) = guard.as_mut().expect("配置未初始化");
    f(path, cfg)
}

fn save(path: &PathBuf, cfg: &Value) {
    if let Ok(data) = serde_json::to_string_pretty(cfg) {
        let _ = fs::write(path, data);
    }
}

#[tauri::command]
pub fn config_get(key: String) -> Value {
    with_config(|_, cfg| {
        cfg.get(&key).cloned().unwrap_or(Value::Null)
    })
}

#[tauri::command]
pub fn config_set(key: String, value: Value) {
    with_config(|path, cfg| {
        if let Some(obj) = cfg.as_object_mut() {
            obj.insert(key, value);
            save(path, cfg);
        }
    });
}

#[tauri::command]
pub fn config_get_all() -> Value {
    with_config(|_, cfg| cfg.clone())
}
