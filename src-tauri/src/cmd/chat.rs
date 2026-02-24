use futures_util::StreamExt;
use tauri::Emitter;

use super::config;

/// 发送聊天消息并通过事件流式返回
#[tauri::command]
pub async fn chat_send(
    app: tauri::AppHandle,
    history: Vec<serde_json::Value>,
) -> Result<(), String> {
    let api_key = config::config_get("apiKey".into());
    let api_base = config::config_get("apiBase".into());
    let api_model = config::config_get("apiModel".into());

    let key = api_key.as_str().unwrap_or("");
    if key.is_empty() {
        let _ = app.emit(
            "ai-stream",
            serde_json::json!({"type": "error", "message": "未配置 API Key"}),
        );
        return Ok(());
    }

    let base = api_base
        .as_str()
        .unwrap_or("https://api.deepseek.com")
        .trim_end_matches('/');
    let model = api_model.as_str().unwrap_or("deepseek-chat");

    let url = format!("{}/v1/chat/completions", base);

    let client = reqwest::Client::new();
    let resp = client
        .post(&url)
        .header("Content-Type", "application/json")
        .header("Authorization", format!("Bearer {}", key))
        .json(&serde_json::json!({
            "model": model,
            "messages": history,
            "stream": true,
        }))
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        let status = resp.status().as_u16();
        let body = resp.text().await.unwrap_or_default();
        let _ = app.emit(
            "ai-stream",
            serde_json::json!({"type": "error", "message": format!("API {}: {}", status, body)}),
        );
        return Ok(());
    }

    let _ = app.emit("ai-stream", serde_json::json!({"type": "start"}));

    let mut full_reply = String::new();
    let mut buffer = String::new();
    let mut stream = resp.bytes_stream();

    while let Some(result) = stream.next().await {
        let bytes = match result {
            Ok(b) => b,
            Err(_) => break,
        };

        buffer.push_str(&String::from_utf8_lossy(&bytes));

        // 按行解析 SSE
        while let Some(pos) = buffer.find('\n') {
            let line = buffer[..pos].trim().to_string();
            buffer = buffer[pos + 1..].to_string();

            if line.is_empty() || line == "data: [DONE]" {
                continue;
            }
            if !line.starts_with("data: ") {
                continue;
            }

            if let Ok(json) = serde_json::from_str::<serde_json::Value>(&line[6..]) {
                if let Some(token) = json
                    .get("choices")
                    .and_then(|c| c.get(0))
                    .and_then(|c| c.get("delta"))
                    .and_then(|d| d.get("content"))
                    .and_then(|c| c.as_str())
                {
                    if !token.is_empty() {
                        full_reply.push_str(token);
                        let _ = app.emit(
                            "ai-stream",
                            serde_json::json!({"type": "token", "token": token}),
                        );
                    }
                }
            }
        }
    }

    let _ = app.emit(
        "ai-stream",
        serde_json::json!({"type": "end", "fullReply": full_reply}),
    );

    Ok(())
}
