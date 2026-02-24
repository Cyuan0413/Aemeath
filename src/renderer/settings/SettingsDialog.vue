<template>
  <Teleport to="body">
    <div v-if="visible" class="settings-overlay" @click.self="close">
      <div class="settings-dialog" @click.stop>
        <!-- 标题栏 -->
        <div class="settings-title-bar">
          <span class="title-text">⚙ 设置</span>
          <button class="title-close" @click="close">✕</button>
        </div>

        <!-- Tab 切换 -->
        <div class="tab-bar">
          <button
            class="tab-btn"
            :class="{ active: currentTab === 'api' }"
            @click="currentTab = 'api'"
          >
            API 配置
          </button>
          <button
            class="tab-btn"
            :class="{ active: currentTab === 'role' }"
            @click="currentTab = 'role'"
          >
            角色设定
          </button>
        </div>

        <!-- Tab 内容 -->
        <div class="tab-content">
          <ApiTab v-if="currentTab === 'api'" />
          <RoleTab v-if="currentTab === 'role'" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import ApiTab from './ApiTab.vue';
import RoleTab from './RoleTab.vue';

const emit = defineEmits<{
  (e: 'closed'): void
}>()

const visible = ref(false)
const currentTab = ref<'api' | 'role'>('api')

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
.settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 6000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.settings-dialog {
  width: 380px;
  max-height: 500px;
  background: var(--bg, #FFF8F0);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(200, 168, 130, 0.4);
}

.settings-title-bar {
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
  overflow-y: auto;
  padding: 16px;
}
</style>
