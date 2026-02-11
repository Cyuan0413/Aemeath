import { app, ipcMain, screen } from 'electron'
import { IPC } from '../../shared/ipcChannels'
import { sendChatStream } from '../ai/chatService'
import { getAllConfig, getConfig, setConfig } from '../config/store'
import { setClipboardEnabled } from '../system/clipboard'
import { getPetWindow } from '../window/petWindow'

export function registerIpcHandlers() {
  // ---- 配置 ----
  ipcMain.handle(IPC.CONFIG_GET, (_e, key: string) => {
    return getConfig(key as any)
  })

  ipcMain.handle(IPC.CONFIG_SET, (_e, key: string, value: unknown) => {
    setConfig(key as any, value as any)
  })

  ipcMain.handle(IPC.CONFIG_GET_ALL, () => {
    return getAllConfig()
  })

  // ---- 窗口控制 ----
  ipcMain.handle(IPC.WINDOW_SET_BOUNDS, (_e, bounds) => {
    const win = getPetWindow()
    if (win) {
      win.setBounds(bounds)
    }
  })

  ipcMain.handle(IPC.WINDOW_GET_BOUNDS, () => {
    const win = getPetWindow()
    return win ? win.getBounds() : null
  })

  ipcMain.handle(IPC.WINDOW_SET_IGNORE_MOUSE, (_e, ignore: boolean, options?: { forward: boolean }) => {
    const win = getPetWindow()
    if (win) {
      win.setIgnoreMouseEvents(ignore, options)
    }
  })

  ipcMain.handle(IPC.WINDOW_SET_ALWAYS_ON_TOP, (_e, flag: boolean) => {
    const win = getPetWindow()
    if (win) win.setAlwaysOnTop(flag)
  })

  ipcMain.handle(IPC.WINDOW_SET_OPACITY, (_e, opacity: number) => {
    const win = getPetWindow()
    if (win) win.setOpacity(opacity)
  })

  ipcMain.handle(IPC.WINDOW_SET_SIZE, (_e, width: number, height: number) => {
    const win = getPetWindow()
    if (win) win.setSize(width, height)
  })

  // ---- 屏幕信息 ----
  ipcMain.handle(IPC.SCREEN_GET_BOUNDS, () => {
    const displays = screen.getAllDisplays()
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
    for (const d of displays) {
      left = Math.min(left, d.bounds.x)
      top = Math.min(top, d.bounds.y)
      right = Math.max(right, d.bounds.x + d.bounds.width)
      bottom = Math.max(bottom, d.bounds.y + d.bounds.height)
    }
    return { left, top, right, bottom }
  })

  ipcMain.handle(IPC.SCREEN_GET_CURSOR, () => {
    return screen.getCursorScreenPoint()
  })

  ipcMain.handle(IPC.SCREEN_GET_ALL_DISPLAYS, () => {
    return screen.getAllDisplays().map((d) => ({
      bounds: d.bounds,
      workArea: d.workArea,
      scaleFactor: d.scaleFactor,
    }))
  })

  // ---- 系统 ----
  ipcMain.handle(IPC.SYSTEM_SET_AUTO_STARTUP, (_e, enable: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enable })
  })

  ipcMain.handle(IPC.SYSTEM_GET_AUTO_STARTUP, () => {
    return app.getLoginItemSettings().openAtLogin
  })

  ipcMain.handle(IPC.SYSTEM_QUIT, () => {
    const win = getPetWindow()
    if (win) {
      win.removeAllListeners('close')
      win.close()
    }
    app.quit()
  })

  // ---- AI 聊天 ----
  ipcMain.handle(IPC.AI_CHAT_SEND, async (_e, history: Array<{ role: string; content: string }>) => {
    const win = getPetWindow()
    if (win) {
      await sendChatStream(history, (event) => {
        win.webContents.send(IPC.AI_CHAT_STREAM, event)
      })
    }
  })

  // ---- 剪贴板 ----
  ipcMain.handle(IPC.CLIPBOARD_SET_ENABLED, (_e, enabled: boolean) => {
    setClipboardEnabled(enabled)
  })

  // ---- 活动范围 ----
  ipcMain.handle(IPC.AREA_START_SELECT, () => {
    // 由渲染进程自行处理 overlay
  })

  ipcMain.handle(IPC.AREA_RESET, () => {
    setConfig('moveBounds', null)
  })
}
