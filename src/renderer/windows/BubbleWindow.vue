<template>
  <div class="bubble-window" @click="onClick">
    <div class="bubble-content">
      <span class="bubble-text">{{ text }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const params = new URLSearchParams(window.location.search)
const text = ref(decodeURIComponent(params.get('text') || ''))
const action = params.get('action') || ''
const content = params.get('content') || ''

const DURATION = 8000
let timer: ReturnType<typeof setTimeout> | null = null

function close() {
  window.bridge.closeCurrentWindow()
}

function onClick() {
  if (action && content) {
    window.bridge.emitEvent('bubble-action', { action, content })
  }
  close()
}

onMounted(() => {
  timer = setTimeout(close, DURATION)
})

onUnmounted(() => {
  if (timer) clearTimeout(timer)
})
</script>

<style scoped>
.bubble-window {
  width: 100%;
  min-height: 100%;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.bubble-content {
  background: var(--ai-bubble, #FFFFFF);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 12px;
  padding: 10px 16px;
  max-width: 280px;
  min-width: 100px;
  box-shadow: 0 4px 16px rgba(200, 168, 130, 0.35);
}

.bubble-text {
  font-size: 13px;
  color: var(--text, #5A4030);
  line-height: 1.5;
  word-break: break-word;
  white-space: pre-wrap;
}
</style>
