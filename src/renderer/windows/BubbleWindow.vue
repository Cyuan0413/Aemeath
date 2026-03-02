<template>
  <div class="bubble-window" @click="onClick">
    <div class="bubble-content">
      <span class="bubble-text">{{ text }}</span>
    </div>
    <div class="bubble-arrow"></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const text = ref('')
const action = ref('')
const actionContent = ref('')
let closeTimer: ReturnType<typeof setTimeout> | null = null

async function closeSelf() {
  try {
    await window.bridge.closeCurrentWindow()
  } catch {}
}

async function onClick() {
  if (action.value) {
    await window.bridge.emitEvent('bubble-action', {
      action: action.value,
      content: actionContent.value,
    })
  }
  closeSelf()
}

onMounted(async () => {
  const params = new URLSearchParams(window.location.search)
  const urlText = params.get('text')
  if (urlText) text.value = decodeURIComponent(urlText)
  action.value = params.get('action') || ''
  actionContent.value = decodeURIComponent(params.get('content') || '')
  resetTimer(8000)

  onUnmounted(() => {
    if (closeTimer) clearTimeout(closeTimer)
  })
})

function resetTimer(duration: number) {
  if (closeTimer) clearTimeout(closeTimer)
  closeTimer = setTimeout(closeSelf, duration)
}
</script>

<style scoped>
.bubble-window {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2px 4px 0;
  cursor: pointer;
  animation: bubbleFadeIn 0.3s ease;
}

.bubble-content {
  background: #FFFFFF;
  border: 2px solid #F0D0B0;
  border-radius: 10px;
  padding: 6px 12px;
  box-shadow: 0 2px 8px rgba(200, 168, 130, 0.3);
  white-space: nowrap;
}

.bubble-arrow {
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 6px solid #F0D0B0;
}

.bubble-text {
  font-size: 12px;
  color: #5A4030;
  line-height: 1.4;
}

@keyframes bubbleFadeIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
