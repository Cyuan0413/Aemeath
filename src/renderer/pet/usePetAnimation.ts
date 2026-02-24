import { computed, onUnmounted, ref } from 'vue'
import { SCALE_OPTIONS } from '../../shared/constants'

export type AnimState = 'idle' | 'move' | 'drag'

const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || './'

const gifMap: Record<string, string[]> = {
  idle: [`${base}gifs/idle1.gif`, `${base}gifs/idle2.gif`, `${base}gifs/idle3.gif`, `${base}gifs/idle4.gif`],
  move: [`${base}gifs/move.gif`],
  drag: [`${base}gifs/drag.gif`],
}

// 1x1 透明像素，切换 GIF 时先赋此值，促使 Chromium 释放旧帧解码缓存
const BLANK_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

export function usePetAnimation(scaleIndex: () => number) {
  const animState = ref<AnimState>('idle')
  const currentGif = ref(gifMap.idle[0])
  const flipped = ref(false)
  let idleTimer: ReturnType<typeof setInterval> | null = null
  let lastIdleIndex = 0

  const scale = computed(() => SCALE_OPTIONS[scaleIndex()] ?? 1.0)

  /** 切换 GIF 并释放旧帧内存 */
  function switchGif(newSrc: string) {
    if (currentGif.value === newSrc) return
    // 先设为空白像素，触发旧 GIF 解码数据释放
    currentGif.value = BLANK_PIXEL
    // 微任务后设置新 GIF（让浏览器有机会释放旧帧）
    queueMicrotask(() => {
      currentGif.value = newSrc
    })
  }

  function setAnimState(state: AnimState) {
    animState.value = state
    if (state === 'idle') {
      pickRandomIdle()
      startIdleCycle()
    } else {
      stopIdleCycle()
      const gifs = gifMap[state] || gifMap.idle
      switchGif(gifs[0])
    }
  }

  function pickRandomIdle() {
    const idles = gifMap.idle
    // 避免连续选同一个
    let idx = Math.floor(Math.random() * idles.length)
    if (idx === lastIdleIndex && idles.length > 1) {
      idx = (idx + 1) % idles.length
    }
    lastIdleIndex = idx
    switchGif(idles[idx])
  }

  function startIdleCycle() {
    stopIdleCycle()
    // 15 秒轮换一次（减少解码频率，降低内存抖动）
    idleTimer = setInterval(() => {
      if (animState.value === 'idle') {
        pickRandomIdle()
      }
    }, 15000)
  }

  function stopIdleCycle() {
    if (idleTimer) {
      clearInterval(idleTimer)
      idleTimer = null
    }
  }

  // 启动时自动进入 idle
  setAnimState('idle')

  onUnmounted(() => stopIdleCycle())

  return {
    animState,
    currentGif,
    flipped,
    scale,
    setAnimState,
  }
}
