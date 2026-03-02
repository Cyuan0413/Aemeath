<template>
  <div id="app-root">
    <PetView ref="petViewRef" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { TRANSPARENCY_OPTIONS } from '../shared/constants'
import type { MoveBounds } from '../shared/types'
import { useConfig } from './composables/useConfig'
import PetView from './pet/PetView.vue'

const { config, setConfigValue, loadConfig } = useConfig()

async function loadAndApplyConfig() {
  await loadConfig()
  const opacity = TRANSPARENCY_OPTIONS[config.value.transparencyIndex] ?? 1.0
  await window.bridge.setOpacity(opacity)
  const ct = !!config.value.clickThrough
  await window.bridge.setIgnoreMouseEvents(ct)
  await window.bridge.emitEvent('update-click-through-label', { enabled: ct })
}
const petViewRef = ref<InstanceType<typeof PetView>>()

// ---- 监听跨窗口事件 ----
let unsubMenuAction: (() => void) | null = null
let unsubConfigChanged: (() => void) | null = null
let unsubAreaSelected: (() => void) | null = null
let unsubTray: (() => void) | null = null

async function handleAction(action: string) {
  const bounds = await window.bridge.getWindowBounds()
  switch (action) {
    case 'chat':
      await window.bridge.openChatWindow(bounds)
      break
    case 'settings':
      await window.bridge.openSettingsWindow(bounds)
      break
    case 'about':
      await window.bridge.openAboutWindow(bounds)
      break
    case 'area-select':
      await window.bridge.openAreaSelectorWindow()
      break
    case 'context-menu':
      await window.bridge.openContextMenu(bounds)
      break
  }
}

onMounted(async () => {
  await loadAndApplyConfig()

  // 菜单窗口发来的操作
  unsubMenuAction = await window.bridge.onEvent('menu-action', (e: any) => {
    handleAction(e.payload.action)
  }) as any

  // 配置变更（从设置/菜单窗口）
  unsubConfigChanged = await window.bridge.onEvent('config-changed', () => {
    loadAndApplyConfig()
  }) as any

  // 活动范围选择结果
  unsubAreaSelected = await window.bridge.onEvent('area-selected', (e: any) => {
    const bounds = e.payload as MoveBounds
    setConfigValue('moveBounds', bounds)
  }) as any

  // 托盘事件
  unsubTray = window.bridge.onTrayAction((action: string) => {
    switch (action) {
      case 'open-chat':
        handleAction('chat')
        break
      case 'open-settings':
        handleAction('settings')
        break
      case 'open-about':
        handleAction('about')
        break
      case 'area-select':
        handleAction('area-select')
        break
      case 'toggle-click-through':
        setConfigValue('clickThrough', !config.value.clickThrough)
          .then(() => loadAndApplyConfig())
        break
      case 'refresh-config':
        loadAndApplyConfig()
        break
    }
  })
})

onUnmounted(() => {
  ;(unsubMenuAction as any)?.()
  ;(unsubConfigChanged as any)?.()
  ;(unsubAreaSelected as any)?.()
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
