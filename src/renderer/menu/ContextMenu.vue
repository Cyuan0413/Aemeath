<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="context-menu-overlay"
      @click="close"
      @contextmenu.prevent="close"
    >
      <div
        class="context-menu"
        :style="{ left: `${x}px`, top: `${y}px` }"
        @click.stop
      >
        <div class="menu-item" @click="emit('action', 'chat')">
          💬 聊天
        </div>
        <div class="menu-separator"></div>

        <!-- 缩放子菜单 -->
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

        <!-- 透明度子菜单 -->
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

        <div class="menu-item" @click="emit('action', 'area-select')">
          🎯 设置活动范围
        </div>
        <div class="menu-item" @click="resetArea">
          🔄 重置活动范围
        </div>

        <div class="menu-separator"></div>

        <div class="menu-item" @click="emit('action', 'settings')">
          ⚙ 设置
        </div>
        <div class="menu-item" @click="emit('action', 'about')">
          ℹ 关于
        </div>

        <div class="menu-separator"></div>

        <div class="menu-item danger" @click="quit">
          ❌ 退出
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { SCALE_OPTIONS, TRANSPARENCY_OPTIONS } from '../../shared/constants'
import { useConfig } from '../composables/useConfig'

const { config, setConfigValue } = useConfig()

const visible = ref(false)
const x = ref(0)
const y = ref(0)
const showSub = ref('')

const scaleOptions = SCALE_OPTIONS
const transparencyOptions = TRANSPARENCY_OPTIONS

const emit = defineEmits<{
  (e: 'action', action: string): void
}>()

function show(event: MouseEvent) {
  x.value = event.clientX
  y.value = event.clientY
  visible.value = true
}

function close() {
  visible.value = false
  showSub.value = ''
}

function setScale(index: number) {
  setConfigValue('scaleIndex', index)
  close()
}

async function setTransparency(index: number) {
  await setConfigValue('transparencyIndex', index)
  const opacity = TRANSPARENCY_OPTIONS[index]
  await window.electronAPI.setOpacity(opacity)
  close()
}

async function toggleClipboard() {
  const newVal = !config.value.clipboardAssist
  await setConfigValue('clipboardAssist', newVal)
  await window.electronAPI.setClipboardEnabled(newVal)
  close()
}

async function resetArea() {
  await window.electronAPI.resetArea()
  await setConfigValue('moveBounds', null)
  close()
}

async function quit() {
  await window.electronAPI.quit()
}

defineExpose({ show, close })
</script>

<style scoped>
.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9999;
}

.context-menu {
  position: fixed;
  background: var(--bg, #FFF8F0);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 12px;
  padding: 6px 0;
  min-width: 180px;
  box-shadow: 0 4px 16px rgba(200, 168, 130, 0.4);
  z-index: 10000;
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

.submenu {
  position: absolute;
  left: 100%;
  top: -6px;
  background: var(--bg, #FFF8F0);
  border: 2px solid var(--border, #F0D0B0);
  border-radius: 12px;
  padding: 6px 0;
  min-width: 100px;
  box-shadow: 0 4px 16px rgba(200, 168, 130, 0.4);
}
</style>
