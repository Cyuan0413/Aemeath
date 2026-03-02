<template>
  <div class="menu-window" @contextmenu.prevent>
    <div class="menu-item" @click="action('chat')">💬 聊天</div>
    <div class="menu-separator"></div>

    <div class="menu-item" @click="toggleSub('scale')">
      📐 缩放 <span class="arrow">{{ showSub === 'scale' ? '▾' : '▸' }}</span>
    </div>
    <div v-if="showSub === 'scale'" class="inline-sub">
      <div
        v-for="(s, i) in scaleOptions"
        :key="i"
        class="sub-item"
        :class="{ active: i === config.scaleIndex }"
        @click="setScale(i)"
      >
        {{ Math.round(s * 100) }}%
      </div>
    </div>

    <div class="menu-item" @click="toggleSub('opacity')">
      👁 透明度 <span class="arrow">{{ showSub === 'opacity' ? '▾' : '▸' }}</span>
    </div>
    <div v-if="showSub === 'opacity'" class="inline-sub">
      <div
        v-for="(t, i) in transparencyOptions"
        :key="i"
        class="sub-item"
        :class="{ active: i === config.transparencyIndex }"
        @click="setTransparency(i)"
      >
        {{ Math.round(t * 100) }}%
      </div>
    </div>

    <div class="menu-separator"></div>

    <div class="menu-item" :class="{ checked: config.clipboardAssist }" @click="toggleClipboard">
      📋 剪贴板助手 {{ config.clipboardAssist ? '✓' : '' }}
    </div>
    <div class="menu-item" :class="{ checked: config.clickThrough }" @click="toggleClickThrough">
      🖱 鼠标穿透 {{ config.clickThrough ? '✓' : '' }}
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

function toggleSub(name: string) {
  showSub.value = showSub.value === name ? '' : name
}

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

async function toggleClickThrough() {
  const newVal = !config.value.clickThrough
  await setConfigValue('clickThrough', newVal)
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
  max-height: 100vh;
  overflow-y: auto;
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

.arrow {
  float: right;
  opacity: 0.5;
}

.inline-sub {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 4px 12px 6px;
  background: var(--bg-dark, #FFF0E0);
}

.sub-item {
  padding: 4px 10px;
  font-size: 12px;
  color: var(--text, #5A4030);
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}

.sub-item:hover {
  background: rgba(255, 145, 164, 0.15);
}

.sub-item.active {
  color: #fff;
  background: var(--accent, #FF91A4);
  font-weight: bold;
}
</style>
