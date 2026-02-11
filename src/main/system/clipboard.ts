import { BrowserWindow, clipboard } from 'electron'
import { IPC } from '../../shared/ipcChannels'
import type { ClipboardEvent, ClipboardType } from '../../shared/types'
import { getConfig } from '../config/store'

let enabled = true
let lastText = ''
let cooldownTime = 0
const recentHashes = new Map<number, number>()
let intervalId: ReturnType<typeof setInterval> | null = null

export function initClipboardWatcher(win: BrowserWindow) {
  enabled = getConfig('clipboardAssist')

  intervalId = setInterval(() => {
    if (!enabled) return

    const now = Date.now()
    // 冷却 5 秒
    if (now - cooldownTime < 5000) return

    // 清理 60 秒前的记录
    for (const [hash, time] of recentHashes) {
      if (now - time > 60000) recentHashes.delete(hash)
    }

    try {
      const text = clipboard.readText()
      if (!text || text === lastText) return
      lastText = text

      // 内容哈希去重
      const hash = simpleHash(text.trim())
      if (recentHashes.has(hash)) return

      const type = detectClipboardType(text)
      if (type === 'foreign' || type === 'text') {
        cooldownTime = now
        recentHashes.set(hash, now)
        const event: ClipboardEvent = { type, content: text }
        win.webContents.send(IPC.CLIPBOARD_CHANGED, event)
      }
    } catch {
      // 剪贴板不可用时静默
    }
  }, 1000)
}

export function setClipboardEnabled(value: boolean) {
  enabled = value
}

function detectClipboardType(text: string): ClipboardType {
  const trimmed = text.trim()
  if (!trimmed || trimmed.length < 2) return 'empty'

  // URL
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'skip'

  // 文件路径
  if (/^[A-Za-z]:\\/.test(trimmed) || /^(\/[a-zA-Z0-9._\-]+)+\/?$/.test(trimmed)) return 'skip'

  // 代码片段
  const codeSymbols = new Set('{}();=[]<>|&^~`$@#')
  const symCount = [...trimmed].filter((c) => codeSymbols.has(c)).length
  if (trimmed.length > 0 && symCount / trimmed.length > 0.15) return 'skip'
  if (trimmed.split('{').length >= 3 && trimmed.split('}').length >= 3 && trimmed.includes('\n'))
    return 'skip'

  // 纯数字/UUID
  const cleaned = trimmed.replace(/[\s\-_.:,]/g, '')
  if (/^\d+$/.test(cleaned)) return 'skip'
  if (/^[0-9a-fA-F\-]{32,36}$/.test(trimmed)) return 'skip'

  // 太短
  if (trimmed.length < 10) return 'short'

  // 外语检测
  const nonAscii = [...trimmed].filter((c) => c.charCodeAt(0) > 127).length
  const ratio = nonAscii / trimmed.length
  if (ratio < 0.3) return 'foreign'
  if (trimmed.length > 50) return 'text'

  return 'short'
}

function simpleHash(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i)
    hash = (hash << 5) - hash + chr
    hash |= 0
  }
  return hash
}
