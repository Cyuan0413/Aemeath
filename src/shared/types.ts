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
  /** Agent 模式：回答前先检索网络，再结合检索结果整理回答 */
  thinkingMode: boolean
  /** Tavily 搜索 API Key，Agent 模式开启时用于检索（可选） */
  tavilyApiKey: string
  /** 是否启用链式推理（显示思考过程） */
  reasoningEnabled: boolean
  /** 推理模型（优先） */
  reasoningModel: string
  /** 回退模型（推理不可用时） */
  fallbackModel: string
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
  usedModel?: string
  fallbackUsed?: boolean
}

export interface AiStreamTokenEvent {
  type: 'token'
  token: string
}

export interface AiStreamEndEvent {
  type: 'end'
  fullReply: string
  fullReasoning?: string
  usedModel?: string
  fallbackUsed?: boolean
}

export interface AiStreamErrorEvent {
  type: 'error'
  message: string
}

export interface AiStreamAgentSearchEvent {
  type: 'agent_search'
}

export interface AiStreamReasoningTokenEvent {
  type: 'reasoning_token'
  token: string
}

export type AiStreamEvent =
  | AiStreamStartEvent
  | AiStreamTokenEvent
  | AiStreamReasoningTokenEvent
  | AiStreamEndEvent
  | AiStreamErrorEvent
  | AiStreamAgentSearchEvent

// ============ 窗口位置 ============

export interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
}
