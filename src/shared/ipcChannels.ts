// 所有 IPC 通道名称集中管理，避免字符串拼写错误

export const IPC = {
  // ---- 配置 ----
  CONFIG_GET: 'config:get',
  CONFIG_SET: 'config:set',
  CONFIG_GET_ALL: 'config:get-all',

  // ---- 窗口控制 ----
  WINDOW_SET_BOUNDS: 'window:set-bounds',
  WINDOW_GET_BOUNDS: 'window:get-bounds',
  WINDOW_SET_IGNORE_MOUSE: 'window:set-ignore-mouse',
  WINDOW_SET_ALWAYS_ON_TOP: 'window:set-always-on-top',
  WINDOW_SET_OPACITY: 'window:set-opacity',
  WINDOW_SET_SIZE: 'window:set-size',

  // ---- 屏幕信息 ----
  SCREEN_GET_BOUNDS: 'screen:get-bounds',
  SCREEN_GET_CURSOR: 'screen:get-cursor',
  SCREEN_GET_ALL_DISPLAYS: 'screen:get-all-displays',

  // ---- 系统 ----
  SYSTEM_SET_AUTO_STARTUP: 'system:set-auto-startup',
  SYSTEM_GET_AUTO_STARTUP: 'system:get-auto-startup',
  SYSTEM_QUIT: 'system:quit',

  // ---- AI 聊天 ----
  AI_CHAT_SEND: 'ai:chat-send',
  AI_CHAT_STREAM: 'ai:chat-stream', // 主进程 -> 渲染进程的流式事件

  // ---- 剪贴板 ----
  CLIPBOARD_CHANGED: 'clipboard:changed', // 主进程 -> 渲染进程
  CLIPBOARD_SET_ENABLED: 'clipboard:set-enabled',

  // ---- 托盘事件 ----
  TRAY_ACTION: 'tray:action',

  // ---- 活动范围 ----
  AREA_START_SELECT: 'area:start-select',
  AREA_SELECT_RESULT: 'area:select-result',
  AREA_RESET: 'area:reset',
} as const
