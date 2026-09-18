<template>
  <div class="chat-window">
    <!-- 自定义标题栏（可拖拽移动窗口） -->
    <div class="chat-title-bar" data-tauri-drag-region>
      <span class="title-text">💬 {{ config.petName || '爱弥斯' }} 的聊天</span>
      <button class="title-close" @click="closeWin">✕</button>
    </div>

    <!-- 消息区域 -->
    <div class="chat-messages" ref="messagesRef">
      <ChatBubble
        v-for="(msg, i) in messages"
        :key="i"
        :text="msg.text"
        :is-user="msg.role === 'user'"
        :avatar-src="msg.role === 'user' ? userAvatar : aiAvatar"
      />
      <div v-if="isThinking" class="thinking-row">
        <img :src="aiAvatar" class="thinking-avatar" draggable="false" />
        <div class="thinking-bubble">
          <span class="thinking-dots">{{ agentSearching ? '检索中…' : '思考中...' }}</span>
        </div>
      </div>
      <div v-if="streamBuffer" class="chat-bubble-row is-ai">
        <img :src="aiAvatar" class="avatar" draggable="false" />
        <div class="bubble ai-bubble">
          <span class="bubble-text" v-html="streamRendered"></span>
          <span class="cursor-blink">▋</span>
        </div>
      </div>
      <div v-if="reasoningBuffer" class="chat-bubble-row is-ai">
        <img :src="aiAvatar" class="avatar" draggable="false" />
        <div class="bubble reasoning-bubble">
          <span class="bubble-text" v-html="reasoningRendered"></span>
          <span class="cursor-blink">▋</span>
        </div>
      </div>
    </div>

    <ChatInput :disabled="isThinking || !!streamBuffer || !!reasoningBuffer" @send="handleSend" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import type { AiStreamEvent, ChatHistoryEntry, ChatMessage } from '../../shared/types'
import ChatBubble from '../chat/ChatBubble.vue'
import ChatInput from '../chat/ChatInput.vue'
import { THINKING_MODE_APPEND } from '../../shared/constants'
import { useConfig } from '../composables/useConfig'

const { config } = useConfig()

const messages = ref<ChatMessage[]>([])
const isThinking = ref(false)
const agentSearching = ref(false)
const streamBuffer = ref('')
const reasoningBuffer = ref('')
const messagesRef = ref<HTMLDivElement>()

const base = import.meta.env.BASE_URL
const aiAvatar = `${base}avatars/aemeath.png`
const userAvatar = computed(() =>
  config.value.roverGender === 'female' ? `${base}avatars/rover_f.png` : `${base}avatars/rover_m.png`,
)

const streamRendered = computed(() =>
  streamBuffer.value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>'),
)
const reasoningRendered = computed(() =>
  reasoningBuffer.value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>'),
)

const chatHistory = ref<ChatHistoryEntry[]>([])

let unsubStream: (() => void) | null = null
let unsubChatAutoSend: (() => void) | null = null

function closeWin() {
  window.bridge.closeCurrentWindow()
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
  })
}

async function handleSend(text: string) {
  messages.value.push({ role: 'user', text, timestamp: Date.now() })

  if (chatHistory.value.length === 0) {
    const systemContent = (config.value.thinkingMode || config.value.reasoningEnabled)
      ? config.value.systemPrompt + THINKING_MODE_APPEND
      : config.value.systemPrompt
    chatHistory.value.push({ role: 'system', content: systemContent })
  }
  chatHistory.value.push({ role: 'user', content: text })

  isThinking.value = true
  streamBuffer.value = ''
  reasoningBuffer.value = ''
  scrollToBottom()

  try {
    await window.bridge.sendChatMessage(chatHistory.value)
  } catch (e: any) {
    isThinking.value = false
    messages.value.push({ role: 'ai', text: `出错了: ${e.message || '未知错误'}`, timestamp: Date.now() })
    scrollToBottom()
  }
}

function handleStreamEvent(event: AiStreamEvent) {
  switch (event.type) {
    case 'agent_search':
      agentSearching.value = true
      scrollToBottom()
      break
    case 'start':
      agentSearching.value = false
      isThinking.value = false
      streamBuffer.value = ''
      reasoningBuffer.value = ''
      scrollToBottom()
      break
    case 'reasoning_token':
      reasoningBuffer.value += event.token
      scrollToBottom()
      break
    case 'token':
      streamBuffer.value += event.token
      scrollToBottom()
      break
    case 'end':
      {
        let finalText = event.fullReply
        if (event.fullReasoning) {
          finalText = `【思考过程】\n${event.fullReasoning}\n\n【回答】\n${finalText}`
        }
        if (event.fallbackUsed) {
          const modelName = event.usedModel || config.value.fallbackModel || config.value.apiModel
          finalText = `（已自动回退至普通模型：${modelName}）\n${finalText}`
        }
        messages.value.push({ role: 'ai', text: finalText, timestamp: Date.now() })
        chatHistory.value.push({ role: 'assistant', content: event.fullReply })
      }
      streamBuffer.value = ''
      reasoningBuffer.value = ''
      scrollToBottom()
      break
    case 'error':
      agentSearching.value = false
      isThinking.value = false
      streamBuffer.value = ''
      reasoningBuffer.value = ''
      messages.value.push({ role: 'ai', text: `出错了: ${event.message}`, timestamp: Date.now() })
      scrollToBottom()
      break
  }
}

onMounted(async () => {
  unsubStream = window.bridge.onAiStream(handleStreamEvent as any)
  unsubChatAutoSend = await window.bridge.onEvent('chat-auto-send', (e: any) => {
    const text = e.payload?.text
    if (text) handleSend(text)
  })
})

onUnmounted(() => {
  unsubStream?.()
  unsubChatAutoSend?.()
})
</script>

<style scoped>
.chat-window {
  width: 100vw;
  height: 100vh;
  background: var(--bg, #FFF8F0);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
}

.chat-title-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--title-bg, #FFB6C1);
  color: var(--title-fg, #FFFFFF);
  cursor: default;
  -webkit-app-region: drag;
}

.title-text {
  font-size: 14px;
  font-weight: bold;
  pointer-events: none;
}

.title-close {
  background: transparent;
  color: white;
  font-size: 16px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background 0.2s;
  -webkit-app-region: no-drag;
}

.title-close:hover {
  background: rgba(255, 255, 255, 0.3);
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.chat-bubble-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
  padding: 0 12px;
}

.chat-bubble-row.is-ai {
  justify-content: flex-start;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  object-fit: cover;
  border: 2px solid var(--border, #F0D0B0);
}

.bubble {
  max-width: 70%;
  padding: 10px 14px;
  border-radius: 14px;
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
}

.ai-bubble {
  background: var(--ai-bubble, #FFFFFF);
  border: 1px solid var(--border, #F0D0B0);
  border-top-left-radius: 4px;
  color: var(--text, #5A4030);
}

.reasoning-bubble {
  background: rgba(255, 145, 164, 0.08);
  border: 1px dashed var(--border, #F0D0B0);
  border-top-left-radius: 4px;
  color: var(--text-light, #A08060);
}

.bubble-text { white-space: pre-wrap; }

.cursor-blink {
  animation: blink 0.8s step-end infinite;
  color: var(--accent, #FF91A4);
}

@keyframes blink { 50% { opacity: 0; } }

.thinking-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 0 12px;
  margin-bottom: 12px;
}

.thinking-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--border, #F0D0B0);
}

.thinking-bubble {
  background: var(--ai-bubble, #FFFFFF);
  border: 1px solid var(--border, #F0D0B0);
  padding: 10px 14px;
  border-radius: 14px;
  border-top-left-radius: 4px;
}

.thinking-dots {
  color: var(--text-muted, #C8A882);
  font-size: 13px;
  animation: pulse 1.5s ease infinite;
}

@keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
</style>
