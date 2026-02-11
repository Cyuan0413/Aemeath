import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/ipcChannels';

// 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // ---- 配置 ----
  configGet: (key: string) => ipcRenderer.invoke(IPC.CONFIG_GET, key),
  configSet: (key: string, value: unknown) => ipcRenderer.invoke(IPC.CONFIG_SET, key, value),
  configGetAll: () => ipcRenderer.invoke(IPC.CONFIG_GET_ALL),

  // ---- 窗口 ----
  setWindowBounds: (bounds: { x: number; y: number; width?: number; height?: number }) =>
    ipcRenderer.invoke(IPC.WINDOW_SET_BOUNDS, bounds),
  getWindowBounds: () => ipcRenderer.invoke(IPC.WINDOW_GET_BOUNDS),
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) =>
    ipcRenderer.invoke(IPC.WINDOW_SET_IGNORE_MOUSE, ignore, options),
  setAlwaysOnTop: (flag: boolean) => ipcRenderer.invoke(IPC.WINDOW_SET_ALWAYS_ON_TOP, flag),
  setOpacity: (opacity: number) => ipcRenderer.invoke(IPC.WINDOW_SET_OPACITY, opacity),
  setWindowSize: (width: number, height: number) =>
    ipcRenderer.invoke(IPC.WINDOW_SET_SIZE, width, height),

  // ---- 屏幕 ----
  getScreenBounds: () => ipcRenderer.invoke(IPC.SCREEN_GET_BOUNDS),
  getCursorPosition: () => ipcRenderer.invoke(IPC.SCREEN_GET_CURSOR),
  getAllDisplays: () => ipcRenderer.invoke(IPC.SCREEN_GET_ALL_DISPLAYS),

  // ---- 系统 ----
  setAutoStartup: (enable: boolean) => ipcRenderer.invoke(IPC.SYSTEM_SET_AUTO_STARTUP, enable),
  getAutoStartup: () => ipcRenderer.invoke(IPC.SYSTEM_GET_AUTO_STARTUP),
  quit: () => ipcRenderer.invoke(IPC.SYSTEM_QUIT),

  // ---- AI 聊天 ----
  sendChatMessage: (history: Array<{ role: string; content: string }>) =>
    ipcRenderer.invoke(IPC.AI_CHAT_SEND, history),
  onAiStream: (callback: (event: unknown) => void) => {
    const listener = (_: unknown, data: unknown) => callback(data)
    ipcRenderer.on(IPC.AI_CHAT_STREAM, listener)
    return () => ipcRenderer.removeListener(IPC.AI_CHAT_STREAM, listener)
  },

  // ---- 剪贴板 ----
  setClipboardEnabled: (enabled: boolean) =>
    ipcRenderer.invoke(IPC.CLIPBOARD_SET_ENABLED, enabled),
  onClipboardChanged: (callback: (event: unknown) => void) => {
    const listener = (_: unknown, data: unknown) => callback(data)
    ipcRenderer.on(IPC.CLIPBOARD_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC.CLIPBOARD_CHANGED, listener)
  },

  // ---- 托盘 ----
  onTrayAction: (callback: (action: string) => void) => {
    const listener = (_: unknown, action: string) => callback(action)
    ipcRenderer.on(IPC.TRAY_ACTION, listener)
    return () => ipcRenderer.removeListener(IPC.TRAY_ACTION, listener)
  },

  // ---- 活动范围 ----
  startAreaSelect: () => ipcRenderer.invoke(IPC.AREA_START_SELECT),
  resetArea: () => ipcRenderer.invoke(IPC.AREA_RESET),
  onAreaSelectResult: (callback: (bounds: unknown) => void) => {
    const listener = (_: unknown, bounds: unknown) => callback(bounds)
    ipcRenderer.on(IPC.AREA_SELECT_RESULT, listener)
    return () => ipcRenderer.removeListener(IPC.AREA_SELECT_RESULT, listener)
  },
})

// TypeScript 类型声明
export interface ElectronAPI {
  configGet: (key: string) => Promise<unknown>
  configSet: (key: string, value: unknown) => Promise<void>
  configGetAll: () => Promise<Record<string, unknown>>
  setWindowBounds: (bounds: { x: number; y: number; width?: number; height?: number }) => Promise<void>
  getWindowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => Promise<void>
  setAlwaysOnTop: (flag: boolean) => Promise<void>
  setOpacity: (opacity: number) => Promise<void>
  setWindowSize: (width: number, height: number) => Promise<void>
  getScreenBounds: () => Promise<{ left: number; top: number; right: number; bottom: number }>
  getCursorPosition: () => Promise<{ x: number; y: number }>
  getAllDisplays: () => Promise<Array<{ bounds: { x: number; y: number; width: number; height: number } }>>
  setAutoStartup: (enable: boolean) => Promise<void>
  getAutoStartup: () => Promise<boolean>
  quit: () => Promise<void>
  sendChatMessage: (history: Array<{ role: string; content: string }>) => Promise<void>
  onAiStream: (callback: (event: unknown) => void) => () => void
  setClipboardEnabled: (enabled: boolean) => Promise<void>
  onClipboardChanged: (callback: (event: unknown) => void) => () => void
  onTrayAction: (callback: (action: string) => void) => () => void
  startAreaSelect: () => Promise<void>
  resetArea: () => Promise<void>
  onAreaSelectResult: (callback: (bounds: unknown) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
