<template>
  <div class="bubble-toast" @click.stop="$emit('close')">
    <div class="bubble-arrow"></div>
    <div class="bubble-content">
      <span class="bubble-text">{{ text }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  text: string
  petScale?: number
}>()

defineEmits<{
  (e: 'close'): void
}>()
</script>

<style scoped>
.bubble-toast {
  position: absolute;
  bottom: calc(100% - 20px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  animation: bubbleFadeIn 0.3s ease;
}

.bubble-content {
  background: var(--ai-bubble, #FFFFFF);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 12px;
  padding: 8px 14px;
  max-width: 260px;
  min-width: 80px;
  box-shadow: 0 4px 12px rgba(200, 168, 130, 0.3);
}

.bubble-arrow {
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-top: 8px solid var(--border, #F0D0B0);
}

.bubble-text {
  font-size: 12px;
  color: var(--text, #5A4030);
  line-height: 1.5;
  word-break: break-word;
  white-space: pre-wrap;
}

@keyframes bubbleFadeIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
