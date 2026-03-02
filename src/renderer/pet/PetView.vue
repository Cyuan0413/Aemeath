<template>
  <div
    class="pet-container"
    :class="{ dragging: isDragging }"
    @pointerdown.prevent="onPointerDown"
    @contextmenu.prevent
  >
    <div class="pet-inner">
      <img
        :src="currentGif"
        class="pet-image"
        decoding="async"
        :style="{
          transform: `scale(${flipped ? -scale : scale}, ${scale})`,
          width: `${baseSize}px`,
          height: `${baseSize}px`,
        }"
        draggable="false"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { calcPetWindowSize } from '../../shared/constants'
import { useConfig } from '../composables/useConfig'
import { usePetAnimation } from './usePetAnimation'
import { usePetDrag } from './usePetDrag'
import { usePetMovement } from './usePetMovement'

const { config } = useConfig()

const baseSize = 120

const { currentGif, flipped, scale, setAnimState } = usePetAnimation(
  () => config.value.scaleIndex,
)

const petWindowSize = computed(() => calcPetWindowSize(config.value.scaleIndex))

const bubbleOpen = ref(false)

function onPetMove(x: number, y: number) {
  if (bubbleOpen.value) {
    window.bridge.updateBubblePosition(x, y, petWindowSize.value)
  }
}

const { startMovement, stopMovement, setPosition } = usePetMovement({
  onStateChange(state) {
    if (state === 'wander' || state === 'follow' || state === 'curious') {
      setAnimState('move')
    } else {
      setAnimState('idle')
    }
  },
  onFlip(f) {
    flipped.value = f
  },
  onMove: onPetMove,
  getConfig: () => config.value,
  getWindowSize: () => petWindowSize.value,
})

// 缩放变化时动态调整窗口大小
watch(petWindowSize, async (newSize) => {
  try {
    const bounds = await window.bridge.getWindowBounds()
    const centerX = bounds.x + bounds.width / 2
    const centerY = bounds.y + bounds.height / 2
    await window.bridge.setWindowBounds({
      x: Math.round(centerX - newSize / 2),
      y: Math.round(centerY - newSize / 2),
      width: newSize,
      height: newSize,
    })
  } catch {}
})

// 拖拽 & 点击
const { isDragging, onPointerDown } = usePetDrag({
  onDragStart() {
    stopMovement()
    setAnimState('drag')
  },
  async onDragEnd(x, y) {
    setPosition(x, y)
    setAnimState('idle')
    startMovement()
  },
  onMove: onPetMove,
  onClick() {
    window.bridge.getWindowBounds().then((bounds) => {
      window.bridge.openChatWindow(bounds)
    })
  },
  onRightClick(_e) {
    window.bridge.getWindowBounds().then((bounds) => {
      window.bridge.openContextMenu(bounds)
    })
  },
})

let unsubClipboard: (() => void) | null = null
let unsubBubbleAction: (() => void) | null = null
let bubbleTimer: ReturnType<typeof setTimeout> | null = null

async function showBubble(text: string, options?: { action?: string; content?: string }) {
  try {
    const bounds = await window.bridge.getWindowBounds()
    await window.bridge.openBubbleWindow(bounds, text, 8000, options)
    bubbleOpen.value = true
    if (bubbleTimer) clearTimeout(bubbleTimer)
    bubbleTimer = setTimeout(() => { bubbleOpen.value = false }, 8500)
  } catch {}
}

onMounted(async () => {
  // 设置正确的窗口大小
  try {
    const size = petWindowSize.value
    const bounds = await window.bridge.getWindowBounds()
    const centerX = bounds.x + bounds.width / 2
    const centerY = bounds.y + bounds.height / 2
    await window.bridge.setWindowBounds({
      x: Math.round(centerX - size / 2),
      y: Math.round(centerY - size / 2),
      width: size,
      height: size,
    })
  } catch {}

  startMovement()

  unsubClipboard = window.bridge.onClipboardChanged((event: any) => {
    if (config.value.clipboardAssist) {
      if (event.type === 'foreign') {
        showBubble('📋 检测到外语内容，点我翻译~', {
          action: 'translate',
          content: event.content,
        })
      } else if (event.type === 'text') {
        showBubble('📋 已复制到剪贴板~')
      }
    }
  })

  unsubBubbleAction = await window.bridge.onEvent('bubble-action', async (e: any) => {
    const { action, content } = e.payload
    if (action === 'translate' && content) {
      bubbleOpen.value = false
      const bounds = await window.bridge.getWindowBounds()
      await window.bridge.openChatWindow(bounds)
      setTimeout(() => {
        window.bridge.emitEvent('chat-auto-send', {
          text: `请帮我翻译以下内容：\n${content}`,
        })
      }, 500)
    }
  }) as any
})

onUnmounted(() => {
  stopMovement()
  if (bubbleTimer) clearTimeout(bubbleTimer)
  unsubClipboard?.()
  unsubBubbleAction?.()
})
</script>

<style scoped>
.pet-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100vw;
  height: 100vh;
  cursor: grab;
}

.pet-container:active {
  cursor: grabbing;
}

.pet-container.dragging {
  background: rgba(0, 0, 0, 0.01);
}

.pet-inner {
  position: relative;
}

.pet-image {
  display: block;
  image-rendering: pixelated;
  pointer-events: none;
}
</style>
