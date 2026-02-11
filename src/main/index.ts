import { app, BrowserWindow } from 'electron'
import { initStore } from './config/store'
import { registerIpcHandlers } from './ipc/handlers'
import { initClipboardWatcher } from './system/clipboard'
import { createTrayManager } from './tray/trayManager'
import { createPetWindow } from './window/petWindow'

// 单实例锁
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
}

let mainWindow: BrowserWindow | null = null

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

app.whenReady().then(async () => {
  // 初始化配置
  initStore()

  // 注册 IPC 处理器
  registerIpcHandlers()

  // 创建桌宠窗口
  mainWindow = createPetWindow()

  // 创建系统托盘
  createTrayManager(mainWindow)

  // 启动剪贴板监听
  initClipboardWatcher(mainWindow)
})

app.on('window-all-closed', () => {
  app.quit()
})

// 导出窗口引用供其他模块使用
export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}
