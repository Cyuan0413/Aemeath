import { computed, onUnmounted, ref } from 'vue'
import { SCALE_OPTIONS } from '../../shared/constants'

export type AnimState = 'idle' | 'move' | 'drag'

const base = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || './'

const gifMap: Record<string, string[]> = {
  idle: [`${base}gifs/idle1.gif`, `${base}gifs/idle2.gif`, `${base}gifs/idle3.gif`, `${base}gifs/idle4.gif`],
  move: [`${base}gifs/move.gif`],
  drag: [`${base}gifs/drag.gif`],
}

export function usePetAnimation(scaleIndex: () => number) {
  const animState = ref<AnimState>('idle')
  const currentGif = ref(gifMap.idle[0])
  const flipped = ref(false)
  let idleTimer: ReturnType<typeof setInterval> | null = null

  const scale = computed(() => SCALE_OPTIONS[scaleIndex()] ?? 1.0)

  function resolveGifPath(relativePath: string): string {
    // 在 Electron 中，资源在 resources 目录
    // 开发时相对路径，生产时通过 extraResources
    return relativePath
  }

  function setAnimState(state: AnimState) {
    animState.value = state
    if (state === 'idle') {
      pickRandomIdle()
      startIdleCycle()
    } else {
      stopIdleCycle()
      const gifs = gifMap[state] || gifMap.idle
      currentGif.value = resolveGifPath(gifs[0])
    }
  }

  function pickRandomIdle() {
    const idles = gifMap.idle
    currentGif.value = resolveGifPath(idles[Math.floor(Math.random() * idles.length)])
  }

  function startIdleCycle() {
    stopIdleCycle()
    idleTimer = setInterval(() => {
      if (animState.value === 'idle') {
        pickRandomIdle()
      }
    }, 5000)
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
