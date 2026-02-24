<template>
  <Teleport to="body">
    <div v-if="visible" class="about-overlay" @click.self="close">
      <div class="about-dialog" @click.stop>
        <!-- 标题栏 -->
        <div class="about-title-bar">
          <span class="title-text">ℹ 关于</span>
          <button class="title-close" @click="close">✕</button>
        </div>

        <div class="about-body">
          <img :src="avatarPath" class="about-avatar" draggable="false" />
          <h2 class="about-name">爱弥斯桌宠</h2>
          <p class="about-version">v{{ version }}</p>
          <p class="about-desc">飞吧，朝向春天</p>

          <div class="about-divider"></div>

          <p class="about-thanks">
            角色来自《鸣潮》— 星炬学院学生·歌手「飞行雪绒」爱弥斯
          </p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { VERSION } from '../../shared/constants';

const emit = defineEmits<{
  (e: 'closed'): void
}>()

const visible = ref(false)
const version = VERSION
const avatarPath = `${import.meta.env.BASE_URL}avatars/aemeath.png`

function open() {
  visible.value = true
}

function close() {
  visible.value = false
  emit('closed')
}

defineExpose({ open, close })
</script>

<style scoped>
.about-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 7000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.about-dialog {
  width: 320px;
  background: var(--bg, #FFF8F0);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(200, 168, 130, 0.4);
}

.about-title-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--title-bg, #FFB6C1);
  color: var(--title-fg, #FFFFFF);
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

.about-body {
  padding: 24px;
  text-align: center;
}

.about-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  border: 3px solid var(--accent, #FF91A4);
  margin-bottom: 12px;
}

.about-name {
  font-size: 18px;
  color: var(--text, #5A4030);
  margin-bottom: 4px;
}

.about-version {
  font-size: 12px;
  color: var(--text-muted, #C8A882);
  margin-bottom: 4px;
}

.about-desc {
  font-size: 13px;
  color: var(--text-light, #A08060);
  font-style: italic;
}

.about-divider {
  height: 1px;
  background: var(--border, #F0D0B0);
  margin: 16px 0;
}

.about-thanks {
  font-size: 11px;
  color: var(--text-muted, #C8A882);
  line-height: 1.6;
}
</style>
