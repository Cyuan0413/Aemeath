<template>
  <div class="chat-bubble-row" :class="{ 'is-user': isUser, 'is-ai': !isUser }">
    <img
      v-if="!isUser"
      :src="avatarSrc"
      class="avatar"
      draggable="false"
    />
    <div class="bubble" :class="{ 'user-bubble': isUser, 'ai-bubble': !isUser }">
      <span class="bubble-text" v-html="renderedText"></span>
    </div>
    <img
      v-if="isUser"
      :src="avatarSrc"
      class="avatar"
      draggable="false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  text: string
  isUser: boolean
  avatarSrc: string
}>()

const renderedText = computed(() => {
  // 简单转义 + 换行处理
  return props.text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
})
</script>

<style scoped>
.chat-bubble-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
  padding: 0 12px;
}

.chat-bubble-row.is-user {
  flex-direction: row;
  justify-content: flex-end;
}

.chat-bubble-row.is-ai {
  flex-direction: row;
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

.user-bubble {
  background: var(--user-bubble, #DCF8C6);
  border-top-right-radius: 4px;
  color: var(--text, #5A4030);
}

.ai-bubble {
  background: var(--ai-bubble, #FFFFFF);
  border: 1px solid var(--border, #F0D0B0);
  border-top-left-radius: 4px;
  color: var(--text, #5A4030);
}

.bubble-text {
  white-space: pre-wrap;
}
</style>
