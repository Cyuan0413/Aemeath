// ============ 配置类型 ============

export interface AppConfig {
  scaleIndex: number
  transparencyIndex: number
  autoStartup: boolean
  clickThrough: boolean
  followMouse: boolean
  apiKey: string
  apiBase: string
  apiModel: string
  petName: string
  systemPrompt: string
  clipboardAssist: boolean
  moveBounds: MoveBounds | null
  roverGender: 'male' | 'female'
}

export interface MoveBounds {
  left: number
  top: number
  right: number
  bottom: number
}

// ============ 运动系统类型 ============

export type MotionState = 'wander' | 'follow' | 'curious' | 'rest'

export interface PetPosition {
  x: number
  y: number
}

export interface ScreenBounds {
  left: number
  top: number
  right: number
  bottom: number
}

// ============ 聊天类型 ============

export type ChatRole = 'user' | 'ai' | 'system'

export interface ChatMessage {
  role: ChatRole
  text: string
  timestamp: number
}

export interface ChatHistoryEntry {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// ============ 剪贴板类型 ============

export type ClipboardType = 'foreign' | 'text' | 'short' | 'skip' | 'empty'

export interface ClipboardEvent {
  type: ClipboardType
  content: string
}

// ============ AI 流式事件 ============

export interface AiStreamStartEvent {
  type: 'start'
}

export interface AiStreamTokenEvent {
  type: 'token'
  token: string
}

export interface AiStreamEndEvent {
  type: 'end'
  fullReply: string
}

export interface AiStreamErrorEvent {
  type: 'error'
  message: string
}

export type AiStreamEvent =
  | AiStreamStartEvent
  | AiStreamTokenEvent
  | AiStreamEndEvent
  | AiStreamErrorEvent

// ============ 窗口位置 ============

export interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
}
