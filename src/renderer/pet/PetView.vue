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
      <BubbleToast
        v-if="bubbleVisible"
        :text="bubbleText"
        :pet-scale="scale"
        @close="bubbleVisible = false"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { calcPetWindowSize } from '../../shared/constants'
import BubbleToast from '../bubble/BubbleToast.vue'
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
  onClick() {
    // 左键点击 → 打开聊天窗口（在宠物旁边）
    window.bridge.getWindowBounds().then((bounds) => {
      window.bridge.openChatWindow(bounds)
    })
  },
  onRightClick(_e) {
    // 右键点击 → 打开菜单窗口
    window.bridge.getWindowBounds().then((bounds) => {
      window.bridge.openContextMenu(bounds)
    })
  },
})

// 剪贴板气泡（不再需要扩展窗口，pet-inner 容器可 overflow 显示）
const bubbleVisible = ref(false)
const bubbleText = ref('')
let unsubClipboard: (() => void) | null = null
let bubbleTimer: ReturnType<typeof setTimeout> | null = null

function showBubble(text: string) {
  bubbleText.value = text
  bubbleVisible.value = true
  if (bubbleTimer) clearTimeout(bubbleTimer)
  bubbleTimer = setTimeout(() => { bubbleVisible.value = false }, 8000)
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
        showBubble(`📋 检测到外语内容，要翻译吗？\n${event.content.slice(0, 80)}...`)
      } else if (event.type === 'text') {
        showBubble(`📋 复制了一段文字~\n${event.content.slice(0, 80)}...`)
      }
    }
  })
})

onUnmounted(() => {
  stopMovement()
  if (bubbleTimer) clearTimeout(bubbleTimer)
  unsubClipboard?.()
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
