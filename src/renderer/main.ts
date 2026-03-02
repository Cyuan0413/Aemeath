// Tauri 桥接层必须在 Vue 之前加载
import './bridge'

import { createApp, type Component } from 'vue'
import './styles/global.css'

// 根据 URL 参数决定渲染哪个窗口
const params = new URLSearchParams(window.location.search)
const windowType = params.get('window') || 'pet'

async function mount(loader: () => Promise<{ default: Component }>) {
  const mod = await loader()
  const app = createApp(mod.default)
  app.mount('#app')
}

switch (windowType) {
  case 'menu':
    mount(() => import('./windows/MenuWindow.vue'))
    break
  case 'chat':
    mount(() => import('./windows/ChatWindow.vue'))
    break
  case 'settings':
    mount(() => import('./windows/SettingsWindow.vue'))
    break
  case 'about':
    mount(() => import('./windows/AboutWindow.vue'))
    break
  case 'area':
    mount(() => import('./windows/AreaWindow.vue'))
    break
  case 'bubble':
    mount(() => import('./windows/BubbleWindow.vue'))
    break
  default:
    mount(() => import('./App.vue'))
}
