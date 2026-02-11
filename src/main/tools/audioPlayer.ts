/**
 * 音频播放工具 - 预留模块
 *
 * 计划功能：
 * - 播放本地音频文件
 * - TTS 文本转语音
 * - 音量控制
 * - 音效系统（交互反馈音效）
 *
 * 可能的依赖：
 * - Electron 内置 <audio> 标签
 * - node-speaker
 * - edge-tts / 其他 TTS 服务
 */

export interface AudioPlayerTool {
  type: 'audio-player'
  play(filePath: string): Promise<void>
  stop(): Promise<void>
  setVolume(volume: number): Promise<void>
  speak(text: string, voice?: string): Promise<void>
}

// TODO: 实现
export function createAudioPlayerTool(): AudioPlayerTool {
  throw new Error('Audio player tool is not implemented yet')
}
