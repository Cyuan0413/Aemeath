<template>
  <div class="menu-window" @contextmenu.prevent>
    <div class="menu-item" @click="action('chat')">💬 聊天</div>
    <div class="menu-separator"></div>

    <div class="menu-item has-sub" @mouseenter="showSub = 'scale'" @mouseleave="showSub = ''">
      📐 缩放
      <div v-if="showSub === 'scale'" class="submenu">
        <div
          v-for="(s, i) in scaleOptions"
          :key="i"
          class="menu-item"
          :class="{ active: i === config.scaleIndex }"
          @click="setScale(i)"
        >
          {{ Math.round(s * 100) }}%
        </div>
      </div>
    </div>

    <div class="menu-item has-sub" @mouseenter="showSub = 'opacity'" @mouseleave="showSub = ''">
      👁 透明度
      <div v-if="showSub === 'opacity'" class="submenu">
        <div
          v-for="(t, i) in transparencyOptions"
          :key="i"
          class="menu-item"
          :class="{ active: i === config.transparencyIndex }"
          @click="setTransparency(i)"
        >
          {{ Math.round(t * 100) }}%
        </div>
      </div>
    </div>

    <div class="menu-separator"></div>

    <div class="menu-item" :class="{ checked: config.clipboardAssist }" @click="toggleClipboard">
      📋 剪贴板助手 {{ config.clipboardAssist ? '✓' : '' }}
    </div>

    <div class="menu-separator"></div>

    <div class="menu-item" @click="action('area-select')">🎯 设置活动范围</div>
    <div class="menu-item" @click="resetArea">🔄 重置活动范围</div>

    <div class="menu-separator"></div>

    <div class="menu-item" @click="action('settings')">⚙ 设置</div>
    <div class="menu-item" @click="action('about')">ℹ 关于</div>

    <div class="menu-separator"></div>

    <div class="menu-item danger" @click="quit">❌ 退出</div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { SCALE_OPTIONS, TRANSPARENCY_OPTIONS } from '../../shared/constants'
import { useConfig } from '../composables/useConfig'

const { config, setConfigValue } = useConfig()
const showSub = ref('')

const scaleOptions = SCALE_OPTIONS
const transparencyOptions = TRANSPARENCY_OPTIONS

async function action(name: string) {
  await window.bridge.emitEvent('menu-action', { action: name })
  await window.bridge.closeCurrentWindow()
}

async function closeSelf() {
  await window.bridge.closeCurrentWindow()
}

async function setScale(index: number) {
  await setConfigValue('scaleIndex', index)
  await window.bridge.emitEvent('config-changed', {})
  await closeSelf()
}

async function setTransparency(index: number) {
  await setConfigValue('transparencyIndex', index)
  await window.bridge.emitEvent('config-changed', {})
  await closeSelf()
}

async function toggleClipboard() {
  const newVal = !config.value.clipboardAssist
  await setConfigValue('clipboardAssist', newVal)
  await window.bridge.setClipboardEnabled(newVal)
  await window.bridge.emitEvent('config-changed', {})
  await closeSelf()
}

async function resetArea() {
  await window.bridge.resetArea()
  await setConfigValue('moveBounds', null)
  await window.bridge.emitEvent('config-changed', {})
  await closeSelf()
}

async function quit() {
  await window.bridge.quit()
}

// 失焦自动关闭
function onWindowBlur() {
  closeSelf()
}

onMounted(() => {
  window.addEventListener('blur', onWindowBlur)
})

onUnmounted(() => {
  window.removeEventListener('blur', onWindowBlur)
})
</script>

<style scoped>
.menu-window {
  background: var(--bg, #FFF8F0);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 12px;
  padding: 6px 0;
  min-width: 180px;
  box-shadow: 0 4px 16px rgba(200, 168, 130, 0.4);
}

.menu-item {
  padding: 8px 16px;
  font-size: 13px;
  color: var(--text, #5A4030);
  cursor: pointer;
  position: relative;
  transition: background 0.15s;
}

.menu-item:hover {
  background: var(--bg-dark, #FFF0E0);
}

.menu-item.active {
  color: var(--accent, #FF91A4);
  font-weight: bold;
}

.menu-item.checked {
  color: var(--accent, #FF91A4);
}

.menu-item.danger {
  color: #e74c3c;
}

.menu-item.danger:hover {
  background: #fde8e8;
}

.menu-separator {
  height: 1px;
  background: var(--border, #F0D0B0);
  margin: 4px 8px;
}

.has-sub {
  position: relative;
}

/* 子菜单在项下方内联展开，避免超出 200px 窗口被裁切 */
.submenu {
  position: relative;
  left: 0;
  margin: 2px 0 2px 12px;
  padding: 4px 0;
  background: rgba(240, 208, 176, 0.2);
  border-left: 3px solid var(--border, #F0D0B0);
  border-radius: 0 8px 8px 0;
  min-width: 80px;
}
</style>
