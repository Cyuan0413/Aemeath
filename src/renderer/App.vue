<template>
  <div id="app-root">
    <!-- 桌宠主视图 -->
    <PetView
      @open-chat="openChat"
      @open-context-menu="showContextMenu"
    />

    <!-- 右键菜单 -->
    <ContextMenu
      ref="contextMenuRef"
      @action="handleMenuAction"
    />

    <!-- 聊天对话框 -->
    <ChatDialog ref="chatDialogRef" />

    <!-- 设置面板 -->
    <SettingsDialog ref="settingsDialogRef" />

    <!-- 关于窗口 -->
    <AboutDialog ref="aboutDialogRef" />

    <!-- 活动范围选择 -->
    <AreaSelector
      ref="areaSelectorRef"
      @selected="handleAreaSelected"
      @cancelled="handleAreaCancelled"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import type { MoveBounds } from '../shared/types'
import AboutDialog from './about/AboutDialog.vue'
import AreaSelector from './area/AreaSelector.vue'
import ChatDialog from './chat/ChatDialog.vue'
import { useConfig } from './composables/useConfig'
import ContextMenu from './menu/ContextMenu.vue'
import PetView from './pet/PetView.vue'
import SettingsDialog from './settings/SettingsDialog.vue'

const { config, setConfigValue, loadConfig } = useConfig()

const contextMenuRef = ref<InstanceType<typeof ContextMenu>>()
const chatDialogRef = ref<InstanceType<typeof ChatDialog>>()
const settingsDialogRef = ref<InstanceType<typeof SettingsDialog>>()
const aboutDialogRef = ref<InstanceType<typeof AboutDialog>>()
const areaSelectorRef = ref<InstanceType<typeof AreaSelector>>()

function openChat() {
  chatDialogRef.value?.open()
}

function showContextMenu(event: MouseEvent) {
  contextMenuRef.value?.show(event)
}

function handleMenuAction(action: string) {
  switch (action) {
    case 'chat':
      chatDialogRef.value?.open()
      break
    case 'settings':
      settingsDialogRef.value?.open()
      break
    case 'about':
      aboutDialogRef.value?.open()
      break
    case 'area-select':
      areaSelectorRef.value?.open()
      break
  }
}

async function handleAreaSelected(bounds: MoveBounds) {
  await setConfigValue('moveBounds', bounds)
}

function handleAreaCancelled() {
  // 取消选择，无需操作
}

// 监听托盘事件
let unsubTray: (() => void) | null = null

onMounted(async () => {
  await loadConfig()

  unsubTray = window.electronAPI.onTrayAction((action: string) => {
    switch (action) {
      case 'open-chat':
        openChat()
        break
      case 'open-settings':
        settingsDialogRef.value?.open()
        break
      case 'open-about':
        aboutDialogRef.value?.open()
        break
      case 'area-select':
        areaSelectorRef.value?.open()
        break
      case 'refresh-config':
        loadConfig()
        break
    }
  })
})

onUnmounted(() => {
  unsubTray?.()
})
</script>

<style scoped>
#app-root {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: transparent;
}
</style>
