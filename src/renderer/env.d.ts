/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface AppBridge {
  // 配置
  configGet: (key: string) => Promise<unknown>
  configSet: (key: string, value: unknown) => Promise<void>
  configGetAll: () => Promise<unknown>

  // 窗口
  setWindowBounds: (bounds: { x: number; y: number; width?: number; height?: number }) => Promise<void>
  getWindowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => Promise<void>
  setAlwaysOnTop: (flag: boolean) => Promise<void>
  setOpacity: (opacity: number) => Promise<void>
  setWindowSize: (width: number, height: number) => Promise<void>

  // 屏幕
  getScreenBounds: () => Promise<{ left: number; top: number; right: number; bottom: number }>
  getWorkAreaBounds: () => Promise<{ left: number; top: number; right: number; bottom: number }>
  getWorkAreaBoundsAt: (logicalX: number, logicalY: number) => Promise<{ left: number; top: number; right: number; bottom: number }>
  getCursorPosition: () => Promise<{ x: number; y: number }>
  getAllDisplays: () => Promise<Array<{ bounds: object }>>

  // 系统
  setAutoStartup: (enable: boolean) => Promise<void>
  getAutoStartup: () => Promise<boolean>
  quit: () => Promise<void>

  // AI 聊天
  sendChatMessage: (history: Array<{ role: string; content: string }>) => Promise<unknown>
  onAiStream: (callback: (event: unknown) => void) => () => void

  // 剪贴板
  setClipboardEnabled: (enabled: boolean) => Promise<void>
  onClipboardChanged: (callback: (event: unknown) => void) => () => void

  // 托盘
  onTrayAction: (callback: (action: string) => void) => () => void

  // 活动范围
  startAreaSelect: () => Promise<void>
  resetArea: () => Promise<void>
  onAreaSelectResult: (callback: (bounds: unknown) => void) => () => void

  // 多窗口管理
  openContextMenu: (petBounds: { x: number; y: number; width: number; height: number }) => Promise<void>
  openChatWindow: (petBounds: { x: number; y: number; width: number; height: number }) => Promise<void>
  openSettingsWindow: (petBounds: { x: number; y: number; width: number; height: number }) => Promise<void>
  openAboutWindow: (petBounds: { x: number; y: number; width: number; height: number }) => Promise<void>
  openBubbleWindow: (petBounds: { x: number; y: number; width: number; height: number }, text: string, duration?: number, options?: { action?: string; content?: string }) => Promise<void>
  closeBubbleWindow: () => Promise<void>
  updateBubblePosition: (petX: number, petY: number, petSize: number) => Promise<void>
  openAreaSelectorWindow: () => Promise<void>
  closeCurrentWindow: () => Promise<void>

  // 跨窗口事件
  emitEvent: (event: string, payload?: unknown) => Promise<void>
  onEvent: (event: string, callback: (event: any) => void) => Promise<() => void>
}

interface Window {
  bridge: AppBridge
}

