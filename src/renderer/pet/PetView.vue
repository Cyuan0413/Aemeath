<template>
  <div
    class="pet-container"
    @mousedown.prevent="onMouseDown"
    @contextmenu.prevent
  >
    <img
      :src="currentGif"
      class="pet-image"
      :style="{
        transform: `scale(${flipped ? -scale : scale}, ${scale})`,
        width: `${baseSize}px`,
        height: `${baseSize}px`,
      }"
      draggable="false"
    />
    <!-- 剪贴板气泡 -->
    <BubbleToast
      v-if="bubbleVisible"
      :text="bubbleText"
      :pet-scale="scale"
      @close="bubbleVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import BubbleToast from '../bubble/BubbleToast.vue'
import { useConfig } from '../composables/useConfig'
import { usePetAnimation } from './usePetAnimation'
import { usePetDrag } from './usePetDrag'
import { usePetMovement } from './usePetMovement'

const emit = defineEmits<{
  (e: 'open-chat'): void
  (e: 'open-context-menu', event: MouseEvent): void
}>()

const { config } = useConfig()

const baseSize = 120

// 动画
const { currentGif, flipped, scale, setAnimState } = usePetAnimation(
  () => config.value.scaleIndex,
)

// 移动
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
})

// 拖拽
const { isDragging, onMouseDown } = usePetDrag({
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
    emit('open-chat')
  },
  onRightClick(e) {
    emit('open-context-menu', e)
  },
})

// 剪贴板气泡
const bubbleVisible = ref(false)
const bubbleText = ref('')
let unsubClipboard: (() => void) | null = null

function showBubble(text: string) {
  bubbleText.value = text
  bubbleVisible.value = true
  setTimeout(() => {
    bubbleVisible.value = false
  }, 8000)
}

onMounted(() => {
  startMovement()

  // 监听剪贴板事件
  unsubClipboard = window.electronAPI.onClipboardChanged((event: any) => {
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

.pet-image {
  image-rendering: pixelated;
  pointer-events: none;
}
</style>
