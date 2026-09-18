<template>
  <div class="settings-window">
    <div class="settings-title-bar" data-tauri-drag-region>
      <span class="title-text">⚙ 设置</span>
      <button class="title-close" @click="closeWin">✕</button>
    </div>

    <div class="tab-bar">
      <button class="tab-btn" :class="{ active: currentTab === 'api' }" @click="currentTab = 'api'">
        API 配置
      </button>
      <button class="tab-btn" :class="{ active: currentTab === 'role' }" @click="currentTab = 'role'">
        角色设定
      </button>
    </div>

    <div class="tab-content">
      <ApiTab v-if="currentTab === 'api'" />
      <RoleTab v-if="currentTab === 'role'" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ApiTab from '../settings/ApiTab.vue'
import RoleTab from '../settings/RoleTab.vue'

const currentTab = ref<'api' | 'role'>('api')

async function closeWin() {
  await window.bridge.emitEvent('config-changed', {})
  await window.bridge.closeCurrentWindow()
}
</script>

<style scoped>
.settings-window {
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--bg, #FFF8F0);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
}

.settings-title-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--title-bg, #FFB6C1);
  color: var(--title-fg, #FFFFFF);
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

.tab-bar {
  display: flex;
  border-bottom: 1px solid var(--border, #F0D0B0);
}

.tab-btn {
  flex: 1;
  padding: 10px;
  font-size: 13px;
  color: var(--text-light, #A08060);
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
}

.tab-btn.active {
  color: var(--accent, #FF91A4);
  border-bottom-color: var(--accent, #FF91A4);
  font-weight: bold;
}

.tab-btn:hover:not(.active) {
  background: var(--bg-dark, #FFF0E0);
}

.tab-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px;
}
</style>
