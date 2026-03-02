/**
 * Tauri 桥接层：封装 Tauri API 为统一的 window.bridge 接口。
 */
import { invoke } from '@tauri-apps/api/core'
import { LogicalPosition, LogicalSize } from '@tauri-apps/api/dpi'
import { listen, emit as tauriEmit, type UnlistenFn } from '@tauri-apps/api/event'
import { WebviewWindow } from '@tauri-apps/api/webviewWindow'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { PET_WINDOW_PADDING } from '../shared/constants'

const win = getCurrentWindow()

/** 获取当前 DPI 缩放因子 */
function dpr(): number {
  return window.devicePixelRatio || 1
}

const tauriAPI = {
  // ---- 配置 ----
  configGet: (key: string) => invoke('config_get', { key }),

  configSet: (key: string, value: unknown) => invoke('config_set', { key, value }),

  configGetAll: () => invoke('config_get_all'),

  // ---- 窗口（所有坐标统一使用 CSS 逻辑像素） ----
  async setWindowBounds(bounds: { x: number; y: number; width?: number; height?: number }) {
    if (bounds.width !== undefined && bounds.height !== undefined) {
      document.documentElement.style.visibility = 'hidden'
      await win.setSize(new LogicalSize(Math.round(bounds.width), Math.round(bounds.height)))
      await win.setPosition(new LogicalPosition(Math.round(bounds.x), Math.round(bounds.y)))
      document.documentElement.style.visibility = ''
    } else {
      await win.setPosition(new LogicalPosition(Math.round(bounds.x), Math.round(bounds.y)))
    }
  },

  async getWindowBounds() {
    const pos = await win.outerPosition()
    const size = await win.outerSize()
    const d = dpr()
    return { x: pos.x / d, y: pos.y / d, width: size.width / d, height: size.height / d }
  },

  async setIgnoreMouseEvents(ignore: boolean, _options?: { forward: boolean }) {
    await win.setIgnoreCursorEvents(ignore)
  },

  async setAlwaysOnTop(flag: boolean) {
    await win.setAlwaysOnTop(flag)
  },

  async setOpacity(opacity: number) {
    document.documentElement.style.opacity = String(opacity)
  },

  async setWindowSize(width: number, height: number) {
    await win.setSize(new LogicalSize(Math.round(width), Math.round(height)))
  },

  // ---- 屏幕（后端返回物理像素，转换为逻辑像素） ----
  async getScreenBounds() {
    const bounds = await invoke<{ left: number; top: number; right: number; bottom: number }>('get_screen_bounds')
    const d = dpr()
    return { left: bounds.left / d, top: bounds.top / d, right: bounds.right / d, bottom: bounds.bottom / d }
  },

  async getWorkAreaBounds() {
    const bounds = await invoke<{ left: number; top: number; right: number; bottom: number }>('get_work_area_bounds')
    const d = dpr()
    return { left: bounds.left / d, top: bounds.top / d, right: bounds.right / d, bottom: bounds.bottom / d }
  },

  /** 获取指定逻辑坐标所在显示器的工作区（多显示器适配） */
  async getWorkAreaBoundsAt(logicalX: number, logicalY: number) {
    const d = dpr()
    const px = Math.round(logicalX * d)
    const py = Math.round(logicalY * d)
    const bounds = await invoke<{ left: number; top: number; right: number; bottom: number }>(
      'get_work_area_bounds_at_point',
      { physicalX: px, physicalY: py },
    )
    return {
      left: bounds.left / d,
      top: bounds.top / d,
      right: bounds.right / d,
      bottom: bounds.bottom / d,
    }
  },

  async getCursorPosition() {
    const pos = await invoke<{ x: number; y: number }>('get_cursor_position')
    const d = dpr()
    return { x: pos.x / d, y: pos.y / d }
  },

  getAllDisplays: () => invoke<Array<{ bounds: object }>>('get_all_displays'),

  // ---- 系统 ----
  setAutoStartup: (enable: boolean) => invoke('set_auto_startup', { enable }),

  getAutoStartup: () => invoke<boolean>('get_auto_startup'),

  quit: () => invoke('quit_app'),

  // ---- AI 聊天 ----
  sendChatMessage: (history: Array<{ role: string; content: string }>) =>
    invoke('chat_send', { history }),

  onAiStream: (callback: (event: unknown) => void) => {
    let unlisten: UnlistenFn | null = null
    listen<unknown>('ai-stream', (e) => callback(e.payload)).then((fn) => {
      unlisten = fn
    })
    return () => unlisten?.()
  },

  // ---- 剪贴板 ----
  setClipboardEnabled: (enabled: boolean) =>
    invoke('set_clipboard_enabled_cmd', { enabled }),

  onClipboardChanged: (callback: (event: unknown) => void) => {
    let unlisten: UnlistenFn | null = null
    listen<unknown>('clipboard-changed', (e) => callback(e.payload)).then((fn) => {
      unlisten = fn
    })
    return () => unlisten?.()
  },

  // ---- 托盘 ----
  onTrayAction: (callback: (action: string) => void) => {
    let unlisten: UnlistenFn | null = null
    listen<string>('tray-action', (e) => callback(e.payload)).then((fn) => {
      unlisten = fn
    })
    return () => unlisten?.()
  },

  // ---- 活动范围 ----
  startAreaSelect: async () => {},
  resetArea: () => invoke('area_reset'),
  onAreaSelectResult: (_callback: (bounds: unknown) => void) => {
    return () => {}
  },

  // ---- 多窗口管理 ----

  /** 打开右键菜单窗口（紧贴宠物旁边） */
  async openContextMenu(petBounds: { x: number; y: number; width: number; height: number }) {
    // 如果已存在则先关闭
    const existing = await WebviewWindow.getByLabel('context-menu')
    if (existing) { await existing.destroy(); }

    const sb = await tauriAPI.getWorkAreaBoundsAt(petBounds.x, petBounds.y)
    const menuW = 210
    const menuH = 500

    const rightX = petBounds.x + petBounds.width + 4
    const leftX = petBounds.x - menuW - 4

    let mx: number
    if (rightX + menuW <= sb.right) {
      mx = rightX
    } else if (leftX >= sb.left) {
      mx = leftX
    } else {
      mx = sb.right - menuW
    }

    let my = petBounds.y

    // 最终钳位
    mx = Math.max(sb.left, Math.min(mx, sb.right - menuW))
    my = Math.max(sb.top, Math.min(my, sb.bottom - menuH))

    new WebviewWindow('context-menu', {
      url: 'index.html?window=menu',
      title: '',
      width: menuW,
      height: menuH,
      x: mx,
      y: my,
      transparent: true,
      decorations: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      shadow: false,
      focus: true,
      resizable: false,
    })
  },

  /** 打开气泡窗口（显示在宠物上方） */
  async openBubbleWindow(
    petBounds: { x: number; y: number; width: number; height: number },
    text: string,
    duration = 8000,
    options?: { action?: string; content?: string },
  ) {
    const existing = await WebviewWindow.getByLabel('bubble')
    if (existing) { await existing.destroy() }

    const bubbleW = 260
    const bubbleH = 56
    const sb = await tauriAPI.getWorkAreaBoundsAt(petBounds.x, petBounds.y)
    let bx = Math.round(petBounds.x + petBounds.width / 2 - bubbleW / 2)
    const petVisualTop = petBounds.y + PET_WINDOW_PADDING / 2
    let by = Math.round(petVisualTop - bubbleH + 6)
    bx = Math.max(sb.left, Math.min(bx, sb.right - bubbleW))
    by = Math.max(sb.top, Math.min(by, sb.bottom - bubbleH))

    let url = `index.html?window=bubble&text=${encodeURIComponent(text)}`
    if (options?.action) url += `&action=${encodeURIComponent(options.action)}`
    if (options?.content) url += `&content=${encodeURIComponent(options.content)}`
    const w = new WebviewWindow('bubble', {
      url,
      title: '',
      width: bubbleW,
      height: bubbleH,
      x: bx,
      y: by,
      transparent: true,
      decorations: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      shadow: false,
      focus: false,
      resizable: false,
    })

    w.once('tauri://created', async () => {
      try {
        await w.setIgnoreCursorEvents(false)
      } catch {}
    })
  },

  async closeBubbleWindow() {
    const existing = await WebviewWindow.getByLabel('bubble')
    if (existing) { await existing.destroy() }
  },

  /** 更新气泡窗口位置（跟随宠物） */
  async updateBubblePosition(petX: number, petY: number, petSize: number) {
    try {
      const bubble = await WebviewWindow.getByLabel('bubble')
      if (!bubble) return
      const bubbleW = 260
      const bubbleH = 56
      const sb = await tauriAPI.getWorkAreaBoundsAt(petX, petY)
      let bx = Math.round(petX + petSize / 2 - bubbleW / 2)
      const petVisualTop = petY + PET_WINDOW_PADDING / 2
      let by = Math.round(petVisualTop - bubbleH + 6)
      bx = Math.max(sb.left, Math.min(bx, sb.right - bubbleW))
      by = Math.max(sb.top, Math.min(by, sb.bottom - bubbleH))
      await bubble.setPosition(new LogicalPosition(bx, by))
    } catch {}
  },

  /** 计算窗口位置（紧贴宠物旁边，优先右侧，放不下则左侧） */
  async _calcWindowPos(
    petBounds: { x: number; y: number; width: number; height: number },
    winW: number,
    winH: number,
  ) {
    const cx = petBounds.x + petBounds.width / 2
    const cy = petBounds.y + petBounds.height / 2
    const sb = await tauriAPI.getWorkAreaBoundsAt(cx, cy)
    const petCY = petBounds.y + petBounds.height / 2

    // 水平：优先右侧 → 左侧 → 屏幕内回退
    let wx: number
    const rightX = petBounds.x + petBounds.width + 8
    const leftX = petBounds.x - winW - 8

    if (rightX + winW <= sb.right) {
      wx = rightX
    } else if (leftX >= sb.left) {
      wx = leftX
    } else {
      // 两侧都放不下，贴屏幕右边缘
      wx = sb.right - winW
    }

    // 垂直：窗口中心对齐宠物中心
    let wy = petCY - winH / 2

    // 最终钳位：确保不超出屏幕任何边
    wx = Math.max(sb.left, Math.min(wx, sb.right - winW))
    wy = Math.max(sb.top, Math.min(wy, sb.bottom - winH))

    return { x: Math.round(wx), y: Math.round(wy) }
  },

  /** 打开聊天窗口 */
  async openChatWindow(petBounds: { x: number; y: number; width: number; height: number }) {
    const existing = await WebviewWindow.getByLabel('chat')
    if (existing) { await existing.setFocus(); return }

    const w = 400, h = 560
    const pos = await tauriAPI._calcWindowPos(petBounds, w, h)

    new WebviewWindow('chat', {
      url: 'index.html?window=chat',
      title: '聊天 - 爱弥斯',
      width: w,
      height: h,
      x: pos.x,
      y: pos.y,
      decorations: false,
      transparent: false,
      resizable: true,
      skipTaskbar: false,
      focus: true,
    })
  },

  /** 打开设置窗口 */
  async openSettingsWindow(petBounds: { x: number; y: number; width: number; height: number }) {
    const existing = await WebviewWindow.getByLabel('settings')
    if (existing) { await existing.setFocus(); return }

    const w = 400, h = 520
    const pos = await tauriAPI._calcWindowPos(petBounds, w, h)

    new WebviewWindow('settings', {
      url: 'index.html?window=settings',
      title: '设置 - 爱弥斯',
      width: w,
      height: h,
      x: pos.x,
      y: pos.y,
      decorations: false,
      transparent: false,
      resizable: false,
      skipTaskbar: false,
      focus: true,
    })
  },

  /** 打开关于窗口 */
  async openAboutWindow(petBounds: { x: number; y: number; width: number; height: number }) {
    const existing = await WebviewWindow.getByLabel('about')
    if (existing) { await existing.setFocus(); return }

    const w = 340, h = 360
    const pos = await tauriAPI._calcWindowPos(petBounds, w, h)

    new WebviewWindow('about', {
      url: 'index.html?window=about',
      title: '关于 - 爱弥斯',
      width: w,
      height: h,
      x: pos.x,
      y: pos.y,
      decorations: false,
      transparent: false,
      resizable: false,
      skipTaskbar: false,
      focus: true,
    })
  },

  /** 打开活动范围选择窗口 */
  async openAreaSelectorWindow() {
    const existing = await WebviewWindow.getByLabel('area-selector')
    if (existing) { await existing.destroy(); }

    const screenBounds = await tauriAPI.getScreenBounds()
    new WebviewWindow('area-selector', {
      url: 'index.html?window=area',
      title: '',
      x: screenBounds.left,
      y: screenBounds.top,
      width: screenBounds.right - screenBounds.left,
      height: screenBounds.bottom - screenBounds.top,
      transparent: true,
      decorations: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      shadow: false,
      focus: true,
      resizable: false,
    })
  },

  /** 关闭当前窗口 */
  async closeCurrentWindow() {
    await win.destroy()
  },

  /** 向其他窗口发送事件 */
  emitEvent: tauriEmit,

  /** 监听跨窗口事件 */
  onEvent: listen,
}

// 挂载到全局
;(window as any).bridge = tauriAPI
