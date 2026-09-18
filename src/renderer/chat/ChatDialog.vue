<template>
  <Teleport to="body">
    <div v-if="visible" class="chat-overlay" @click.self="close">
      <div class="chat-dialog" @click.stop>
        <!-- 自定义标题栏 -->
        <div class="chat-title-bar">
          <span class="title-text">💬 {{ config.petName || '爱弥斯' }} 的聊天</span>
          <button class="title-close" @click="close">✕</button>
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
          <!-- 思考中 -->
          <div v-if="isThinking" class="thinking-row">
            <img :src="aiAvatar" class="thinking-avatar" draggable="false" />
            <div class="thinking-bubble">
              <span class="thinking-dots">{{ agentSearching ? '检索中…' : '思考中...' }}</span>
            </div>
          </div>
          <!-- 流式输出 -->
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

        <!-- 输入区域 -->
        <ChatInput :disabled="isThinking || !!streamBuffer || !!reasoningBuffer" @send="handleSend" />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { THINKING_MODE_APPEND } from '../../shared/constants'
import type { AiStreamEvent, ChatHistoryEntry, ChatMessage } from '../../shared/types'
import { useConfig } from '../composables/useConfig'
import ChatBubble from './ChatBubble.vue'
import ChatInput from './ChatInput.vue'

const { config } = useConfig()

const visible = ref(false)
const messages = ref<ChatMessage[]>([])
const isThinking = ref(false)
const agentSearching = ref(false)
const streamBuffer = ref('')
const reasoningBuffer = ref('')
const messagesRef = ref<HTMLDivElement>()

// 头像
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

// 聊天历史（给 API 的格式）
const chatHistory = ref<ChatHistoryEntry[]>([])

const emit = defineEmits<{
  (e: 'closed'): void
}>()

let unsubStream: (() => void) | null = null

function open() {
  visible.value = true
  nextTick(() => scrollToBottom())
}

function close() {
  visible.value = false
  emit('closed')
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
  })
}

async function handleSend(text: string) {
  // 添加用户消息
  messages.value.push({ role: 'user', text, timestamp: Date.now() })

  // 构建 API 历史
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
    messages.value.push({
      role: 'ai',
      text: `出错了: ${e.message || '未知错误'}`,
      timestamp: Date.now(),
    })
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
      messages.value.push({
        role: 'ai',
          text: finalText,
        timestamp: Date.now(),
      })
      }
      chatHistory.value.push({ role: 'assistant', content: event.fullReply })
      streamBuffer.value = ''
      reasoningBuffer.value = ''
      scrollToBottom()
      break
    case 'error':
      agentSearching.value = false
      isThinking.value = false
      streamBuffer.value = ''
      reasoningBuffer.value = ''
      messages.value.push({
        role: 'ai',
        text: `出错了: ${event.message}`,
        timestamp: Date.now(),
      })
      scrollToBottom()
      break
  }
}

onMounted(() => {
  unsubStream = window.bridge.onAiStream(handleStreamEvent as any)
})

onUnmounted(() => {
  unsubStream?.()
})

defineExpose({ open, close, visible })
</script>

<style scoped>
.chat-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 5000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chat-dialog {
  width: 380px;
  height: 520px;
  background: var(--bg, #FFF8F0);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(200, 168, 130, 0.4);
}

.chat-title-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--title-bg, #FFB6C1);
  color: var(--title-fg, #FFFFFF);
  cursor: default;
}

.title-text {
  font-size: 14px;
  font-weight: bold;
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
}

.title-close:hover {
  background: rgba(255, 255, 255, 0.3);
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

/* AI 消息气泡（用于流式输出） */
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

.bubble-text {
  white-space: pre-wrap;
}

.cursor-blink {
  animation: blink 0.8s step-end infinite;
  color: var(--accent, #FF91A4);
}

@keyframes blink {
  50% { opacity: 0; }
}

/* 思考中 */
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

@keyframes pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}
</style>
