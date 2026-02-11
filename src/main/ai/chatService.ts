import OpenAI from 'openai';
import type { AiStreamEvent } from '../../shared/types';
import { getConfig } from '../config/store';

export async function sendChatStream(
  history: Array<{ role: string; content: string }>,
  emit: (event: AiStreamEvent) => void,
) {
  const apiKey = getConfig('apiKey')
  const apiBase = getConfig('apiBase')
  const apiModel = getConfig('apiModel')

  if (!apiKey) {
    emit({ type: 'error', message: '未配置 API Key' })
    return
  }

  const client = new OpenAI({
    apiKey,
    baseURL: apiBase || 'https://api.deepseek.com',
  })

  try {
    const stream = await client.chat.completions.create({
      model: apiModel || 'deepseek-chat',
      messages: history as any,
      stream: true,
    })

    emit({ type: 'start' })

    let fullReply = ''
    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content || ''
      if (token) {
        fullReply += token
        emit({ type: 'token', token })
      }
    }

    emit({ type: 'end', fullReply })
  } catch (error: any) {
    emit({ type: 'error', message: error?.message || '请求失败' })
  }
}
