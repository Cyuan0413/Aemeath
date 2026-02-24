<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="context-menu-overlay"
      @click="close"
      @contextmenu.prevent="onOverlayContextMenu"
    >
      <div
        class="context-menu"
        :style="{ left: `${x}px`, top: `${y}px` }"
        @click.stop
      >
        <div class="menu-item" @click="emitAction('chat')">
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

        <div class="menu-item" @click="emitAction('area-select')">
          🎯 设置活动范围
        </div>
        <div class="menu-item" @click="resetArea">
          🔄 重置活动范围
        </div>

        <div class="menu-separator"></div>

        <div class="menu-item" @click="emitAction('settings')">
          ⚙ 设置
        </div>
        <div class="menu-item" @click="emitAction('about')">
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

let savedBounds: { x: number; y: number; width: number; height: number } | null = null
let justOpened = false

const emit = defineEmits<{
  (e: 'action', action: string): void
  (e: 'closed', hasAction: boolean): void
}>()

async function show(_event: MouseEvent) {
  // 保存当前窗口尺寸，用于关闭时恢复
  savedBounds = await window.bridge.getWindowBounds()
  const screenBounds = await window.bridge.getScreenBounds()

  // 菜单大约需要 220×420 空间（含子菜单余量）
  const menuW = 220
  const menuH = 420

  // 宠物在屏幕上的中心点（flex 居中，所以是窗口中心）
  const petCenterX = savedBounds.x + savedBounds.width / 2
  const petCenterY = savedBounds.y + savedBounds.height / 2
  const petHalfW = savedBounds.width / 2
  const petHalfH = savedBounds.height / 2

  // 菜单紧贴宠物右侧（空 4px 间距），如果右侧放不下则贴左侧
  let menuScreenX = petCenterX + petHalfW + 4
  if (menuScreenX + menuW > screenBounds.right) {
    menuScreenX = petCenterX - petHalfW - menuW - 4
  }
  // 菜单顶部与宠物顶部对齐，如果超出底部则上移
  let menuScreenY = petCenterY - petHalfH
  if (menuScreenY + menuH > screenBounds.bottom) {
    menuScreenY = screenBounds.bottom - menuH
  }
  if (menuScreenY < screenBounds.top) {
    menuScreenY = screenBounds.top
  }

  // 窗口以宠物中心为基准对称扩展，确保能容纳菜单
  const halfW = Math.max(
    petHalfW,
    petCenterX - menuScreenX,
    (menuScreenX + menuW) - petCenterX,
  )
  const halfH = Math.max(
    petHalfH,
    petCenterY - menuScreenY,
    (menuScreenY + menuH) - petCenterY,
  )

  const newWidth = Math.ceil(halfW * 2)
  const newHeight = Math.ceil(halfH * 2)
  const newX = Math.round(petCenterX - halfW)
  const newY = Math.round(petCenterY - halfH)

  await window.bridge.setWindowBounds({
    x: newX,
    y: newY,
    width: newWidth,
    height: newHeight,
  })

  // 菜单在新窗口内的相对位置
  x.value = menuScreenX - newX
  y.value = menuScreenY - newY
  visible.value = true

  // 防止右键松开时触发的 contextmenu 事件立即关闭菜单
  justOpened = true
  setTimeout(() => { justOpened = false }, 400)
}

function onOverlayContextMenu() {
  if (justOpened) return
  close()
}

async function close(withAction = false) {
  visible.value = false
  showSub.value = ''

  // 恢复窗口到原始尺寸
  if (savedBounds) {
    await window.bridge.setWindowBounds(savedBounds)
    savedBounds = null
  }
  emit('closed', withAction)
}

async function emitAction(action: string) {
  await close(true)
  emit('action', action)
}

async function setScale(index: number) {
  await setConfigValue('scaleIndex', index)
  await close()
}

async function setTransparency(index: number) {
  await setConfigValue('transparencyIndex', index)
  const opacity = TRANSPARENCY_OPTIONS[index]
  await window.bridge.setOpacity(opacity)
  await close()
}

async function toggleClipboard() {
  const newVal = !config.value.clipboardAssist
  await setConfigValue('clipboardAssist', newVal)
  await window.bridge.setClipboardEnabled(newVal)
  await close()
}

async function resetArea() {
  await window.bridge.resetArea()
  await setConfigValue('moveBounds', null)
  await close()
}

async function quit() {
  await window.bridge.quit()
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
