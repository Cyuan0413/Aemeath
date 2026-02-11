<template>
  <div class="chat-input-area">
    <input
      ref="inputRef"
      v-model="text"
      class="chat-input"
      placeholder="和爱弥斯说点什么..."
      @keydown.enter.prevent="send"
      :disabled="disabled"
    />
    <button class="send-btn" :disabled="!text.trim() || disabled" @click="send">
      发送
    </button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';

const props = defineProps<{
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'send', text: string): void
}>()

const text = ref('')
const inputRef = ref<HTMLInputElement>()

function send() {
  const msg = text.value.trim()
  if (!msg || props.disabled) return
  emit('send', msg)
  text.value = ''
}

function focus() {
  nextTick(() => inputRef.value?.focus())
}

onMounted(() => focus())

defineExpose({ focus })
</script>

<style scoped>
.chat-input-area {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--border, #F0D0B0);
  background: var(--bg, #FFF8F0);
}

.chat-input {
  flex: 1;
  padding: 8px 12px;
  border: 2px solid var(--entry-border, #F0C0A0);
  border-radius: 20px;
  background: var(--input-bg, #FFF5EE);
  color: var(--text, #5A4030);
  font-size: 13px;
  transition: border-color 0.2s;
}

.chat-input:focus {
  border-color: var(--accent, #FF91A4);
}

.chat-input::placeholder {
  color: var(--text-muted, #C8A882);
}

.send-btn {
  padding: 8px 18px;
  background: var(--accent, #FF91A4);
  color: white;
  border-radius: 20px;
  font-size: 13px;
  font-weight: bold;
  transition: background 0.2s;
}

.send-btn:hover:not(:disabled) {
  background: var(--accent-hover, #FF7B93);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
