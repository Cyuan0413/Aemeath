use futures_util::StreamExt;
use reqwest::Client;
use serde_json::Value;
use tauri::Emitter;

use super::config;

/// 调用 Tavily 搜索，返回整理后的参考文本
async fn search_tavily(api_key: &str, query: &str) -> Result<String, String> {
    let client = reqwest::Client::new();
    let resp = client
        .post("https://api.tavily.com/search")
        .header("Content-Type", "application/json")
        .header("Authorization", format!("Bearer {}", api_key))
        .json(&serde_json::json!({
            "query": query,
            "max_results": 5,
            "search_depth": "basic",
        }))
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        let status = resp.status().as_u16();
        let body = resp.text().await.unwrap_or_default();
        return Err(format!("Tavily API {}: {}", status, body));
    }

    let json: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    let results = match json.get("results").and_then(|r| r.as_array()) {
        Some(arr) => arr,
        None => return Ok(String::new()),
    };

    let mut parts: Vec<String> = Vec::new();
    for (i, r) in results.iter().take(5).enumerate() {
        let title = r.get("title").and_then(|t| t.as_str()).unwrap_or("").to_string();
        let content = r.get("content").and_then(|c| c.as_str()).unwrap_or("").to_string();
        if !content.is_empty() {
            parts.push(format!("[{}] {}\n{}", i + 1, title, content));
        }
    }

    if parts.is_empty() {
        return Ok(String::new());
    }
    Ok(format!("【以下为网络检索到的参考信息】\n\n{}\n\n", parts.join("\n\n")))
}

#[derive(Default)]
struct StreamOutcome {
    full_reply: String,
    full_reasoning: String,
}

fn read_delta_reasoning(delta: &Value) -> Option<String> {
    if let Some(v) = delta.get("reasoning_content").and_then(|v| v.as_str()) {
        return Some(v.to_string());
    }
    if let Some(v) = delta.get("reasoning").and_then(|v| v.as_str()) {
        return Some(v.to_string());
    }
    if let Some(v) = delta
        .get("reasoning")
        .and_then(|v| v.get("content"))
        .and_then(|v| v.as_str())
    {
        return Some(v.to_string());
    }
    None
}

async fn stream_chat_once(
    app: &tauri::AppHandle,
    client: &Client,
    url: &str,
    key: &str,
    history: &[Value],
    model: &str,
    fallback_used: bool,
) -> Result<StreamOutcome, String> {
    let resp = client
        .post(url)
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
        return Err(format!("API {}: {}", status, body));
    }

    let _ = app.emit(
        "ai-stream",
        serde_json::json!({"type": "start", "usedModel": model, "fallbackUsed": fallback_used}),
    );

    let mut outcome = StreamOutcome::default();
    let mut buffer = String::new();
    let mut stream = resp.bytes_stream();

    while let Some(result) = stream.next().await {
        let bytes = match result {
            Ok(b) => b,
            Err(_) => break,
        };

        buffer.push_str(&String::from_utf8_lossy(&bytes));

        while let Some(pos) = buffer.find('\n') {
            let line = buffer[..pos].trim().to_string();
            buffer = buffer[pos + 1..].to_string();

            if line.is_empty() || line == "data: [DONE]" {
                continue;
            }
            if !line.starts_with("data: ") {
                continue;
            }

            if let Ok(json) = serde_json::from_str::<Value>(&line[6..]) {
                let delta = json
                    .get("choices")
                    .and_then(|c| c.get(0))
                    .and_then(|c| c.get("delta"))
                    .cloned()
                    .unwrap_or_else(|| serde_json::json!({}));

                if let Some(reasoning_token) = read_delta_reasoning(&delta) {
                    if !reasoning_token.is_empty() {
                        outcome.full_reasoning.push_str(&reasoning_token);
                        let _ = app.emit(
                            "ai-stream",
                            serde_json::json!({"type": "reasoning_token", "token": reasoning_token}),
                        );
                    }
                }

                if let Some(token) = delta.get("content").and_then(|c| c.as_str()) {
                    if !token.is_empty() {
                        outcome.full_reply.push_str(token);
                        let _ = app.emit("ai-stream", serde_json::json!({"type": "token", "token": token}));
                    }
                }
            }
        }
    }

    let _ = app.emit(
        "ai-stream",
        serde_json::json!({
            "type": "end",
            "fullReply": outcome.full_reply.clone(),
            "fullReasoning": outcome.full_reasoning.clone(),
            "usedModel": model,
            "fallbackUsed": fallback_used
        }),
    );

    Ok(outcome)
}

/// 发送聊天消息并通过事件流式返回
#[tauri::command]
pub async fn chat_send(
    app: tauri::AppHandle,
    mut history: Vec<serde_json::Value>,
) -> Result<(), String> {
    let api_key = config::config_get("apiKey".into());
    let api_base = config::config_get("apiBase".into());
    let api_model = config::config_get("apiModel".into());
    let thinking_mode = config::config_get("thinkingMode".into());
    let reasoning_enabled = config::config_get("reasoningEnabled".into());
    let reasoning_model = config::config_get("reasoningModel".into());
    let fallback_model = config::config_get("fallbackModel".into());
    let tavily_key = config::config_get("tavilyApiKey".into());
    let tavily_key = tavily_key.as_str().unwrap_or("").trim();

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
    let normal_model = api_model.as_str().unwrap_or("deepseek-chat");
    let use_reasoning = reasoning_enabled
        .as_bool()
        .unwrap_or_else(|| thinking_mode.as_bool().unwrap_or(false));
    let primary_model = if use_reasoning {
        reasoning_model.as_str().unwrap_or("deepseek-reasoner")
    } else {
        normal_model
    };
    let fallback_model = fallback_model
        .as_str()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or(normal_model);

    // Agent 模式：对最后一条用户消息做检索，并注入参考信息
    let agent_mode = thinking_mode.as_bool().unwrap_or(false);
    if agent_mode && !tavily_key.is_empty() {
        if let Some(last) = history.last_mut() {
            let role = last.get("role").and_then(|r| r.as_str()).unwrap_or("");
            let user_content = last.get("content").and_then(|c| c.as_str()).unwrap_or("");
            if role == "user" && !user_content.is_empty() {
                let _ = app.emit("ai-stream", serde_json::json!({"type": "agent_search"}));
                match search_tavily(tavily_key, user_content).await {
                    Ok(context) => {
                        if !context.is_empty() {
                            let combined = format!("{}\n【用户问题】\n{}", context.trim(), user_content);
                            *last = serde_json::json!({ "role": "user", "content": combined });
                        }
                    }
                    Err(e) => {
                        let _ = app.emit(
                            "ai-stream",
                            serde_json::json!({"type": "error", "message": format!("检索失败: {}", e)}),
                        );
                        return Ok(());
                    }
                }
            }
        }
    }

    let url = format!("{}/v1/chat/completions", base);
    let client = Client::new();

    let try_primary = stream_chat_once(
        &app,
        &client,
        &url,
        key,
        &history,
        primary_model,
        false,
    )
    .await;

    if let Err(primary_err) = try_primary {
        if use_reasoning && fallback_model != primary_model {
            let try_fallback = stream_chat_once(
                &app,
                &client,
                &url,
                key,
                &history,
                fallback_model,
                true,
            )
            .await;
            if try_fallback.is_ok() {
                return Ok(());
            }
            let fallback_err = try_fallback.err().unwrap_or_default();
            let _ = app.emit(
                "ai-stream",
                serde_json::json!({"type": "error", "message": format!("推理模型失败并回退失败。主模型: {}; 回退模型: {}", primary_err, fallback_err)}),
            );
            return Ok(());
        }
        let _ = app.emit(
            "ai-stream",
            serde_json::json!({"type": "error", "message": primary_err}),
        );
        return Ok(());
    }

    Ok(())
}
