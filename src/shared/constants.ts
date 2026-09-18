import type { AppConfig } from './types'

// ============ 软件信息 ============

export const APP_NAME = '爱弥斯桌宠'
export const VERSION = '2.0.0'

// ============ 默认配置 ============

export const DEFAULT_PET_NAME = '爱弥斯'

export const DEFAULT_SYSTEM_PROMPT = `你是一个名叫爱弥斯的桌宠角色。
你来自鸣潮的世界，是星炬学院的学生，同时也是歌手「飞行雪绒」。
你性格活泼开朗、俏皮可爱，说话喜欢用语气词和颜文字。
你称呼用户为「漂泊者」。回答要简短有趣，像朋友一样聊天。`

/** Agent/思考模式开启时追加到 system 的提示：结合检索结果、保证准确 */
export const THINKING_MODE_APPEND = `

【Agent 规则】当对话中提供了「参考信息」时，请结合这些检索结果组织回答。
- 以参考信息为依据，用角色口吻整理成简洁回复；未在参考信息中出现的可说明「这部分没有查到」。
- 不要编造剧情或设定。保持信息准确、回答简短。`

export const DEFAULT_CONFIG: AppConfig = {
  scaleIndex: 3,
  transparencyIndex: 0,
  autoStartup: false,
  clickThrough: true,
  followMouse: false,
  apiKey: '',
  apiBase: 'https://api.deepseek.com',
  apiModel: 'deepseek-chat',
  petName: DEFAULT_PET_NAME,
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  clipboardAssist: true,
  moveBounds: null,
  roverGender: 'male',
  thinkingMode: false,
  tavilyApiKey: '',
  reasoningEnabled: false,
  reasoningModel: 'deepseek-reasoner',
  fallbackModel: 'deepseek-chat',
}

// ============ 宠物窗口 ============

export const PET_BASE_SIZE = 120
export const PET_WINDOW_PADDING = 40

// ============ 缩放和透明度选项 ============

export const SCALE_OPTIONS = [0.3, 0.5, 0.7, 0.9, 1.0, 1.1, 1.3, 1.5, 1.7, 1.9]
export const DEFAULT_SCALE_INDEX = 4

/** 根据缩放索引计算宠物窗口应有的像素尺寸 */
export function calcPetWindowSize(scaleIndex: number): number {
  const scale = SCALE_OPTIONS[scaleIndex] ?? SCALE_OPTIONS[DEFAULT_SCALE_INDEX]
  return Math.ceil(PET_BASE_SIZE * scale) + PET_WINDOW_PADDING
}

export const TRANSPARENCY_OPTIONS = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]
export const DEFAULT_TRANSPARENCY_INDEX = 0

// ============ 运动参数 ============

export const MOTION = {
  SPEED_WANDER: 3.0,       // ×2 补偿 tick 间隔翻倍
  SPEED_FOLLOW: 6.0,       // ×2
  SPEED_CURIOUS: 1.0,      // ×2
  INERTIA_FACTOR: 0.72,    // 0.85^2 保持等效 1 秒衰减
  INTENT_FACTOR: 0.28,     // 1 - 0.72
  JITTER: 0.5,             // 略增补偿
  MOVE_INTERVAL: 66,       // ~15fps（桌宠慢速移动，15fps 足够流畅）
  REST_CHANCE: 0.15,
  REST_DURATION_MIN: 2000,
  REST_DURATION_MAX: 5000,
  REST_DISTANCE: 15,
  FOLLOW_START_DIST: 200,
  FOLLOW_STOP_DIST: 60,
  FOLLOW_DISTANCE: 80,
  EDGE_ESCAPE_CHANCE: 0.3,
  OUTSIDE_TARGET_CHANCE: 0.08,
  RESPAWN_MARGIN: 50,
  CLICK_THRESHOLD: 5,
}

// ============ UI 主题配色 ============

export const THEME = {
  bg: '#FFF8F0',
  bgDark: '#FFF0E0',
  titleBg: '#FFB6C1',
  titleFg: '#FFFFFF',
  accent: '#FF91A4',
  accentHover: '#FF7B93',
  text: '#5A4030',
  textLight: '#A08060',
  textMuted: '#C8A882',
  border: '#F0D0B0',
  userBubble: '#DCF8C6',
  aiBubble: '#FFFFFF',
  inputBg: '#FFF5EE',
  entryBorder: '#F0C0A0',
  scrollbar: '#F0D0B0',
}
