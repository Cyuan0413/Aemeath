<template>
  <Teleport to="body">
    <div v-if="visible" class="area-overlay" @mousedown="startDraw" @contextmenu.prevent="cancel">
      <div class="area-hint">
        拖拽鼠标选择桌宠活动范围，右键取消
      </div>
      <div
        v-if="drawing || rect.w > 0"
        class="area-rect"
        :style="{
          left: `${rect.x}px`,
          top: `${rect.y}px`,
          width: `${rect.w}px`,
          height: `${rect.h}px`,
        }"
      ></div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { MoveBounds } from '../../shared/types';

const emit = defineEmits<{
  (e: 'selected', bounds: MoveBounds): void
  (e: 'cancelled'): void
}>()

const visible = ref(false)
const drawing = ref(false)
const startPos = { x: 0, y: 0 }
const rect = reactive({ x: 0, y: 0, w: 0, h: 0 })

function open() {
  visible.value = true
  drawing.value = false
  rect.x = rect.y = rect.w = rect.h = 0
}

function cancel() {
  visible.value = false
  emit('cancelled')
}

function startDraw(e: MouseEvent) {
  if (e.button !== 0) return
  drawing.value = true
  startPos.x = e.clientX
  startPos.y = e.clientY
  rect.x = e.clientX
  rect.y = e.clientY
  rect.w = 0
  rect.h = 0

  window.addEventListener('mousemove', onDraw)
  window.addEventListener('mouseup', endDraw)
}

function onDraw(e: MouseEvent) {
  if (!drawing.value) return
  const x1 = Math.min(startPos.x, e.clientX)
  const y1 = Math.min(startPos.y, e.clientY)
  const x2 = Math.max(startPos.x, e.clientX)
  const y2 = Math.max(startPos.y, e.clientY)
  rect.x = x1
  rect.y = y1
  rect.w = x2 - x1
  rect.h = y2 - y1
}

async function endDraw(e: MouseEvent) {
  drawing.value = false
  window.removeEventListener('mousemove', onDraw)
  window.removeEventListener('mouseup', endDraw)

  if (rect.w < 50 || rect.h < 50) {
    // 太小则忽略
    return
  }

  // 获取窗口位置来转换坐标到屏幕坐标
  try {
    const winBounds = await window.electronAPI.getWindowBounds()
    const bounds: MoveBounds = {
      left: winBounds.x + rect.x,
      top: winBounds.y + rect.y,
      right: winBounds.x + rect.x + rect.w,
      bottom: winBounds.y + rect.y + rect.h,
    }
    emit('selected', bounds)
  } catch {}

  visible.value = false
}

defineExpose({ open, cancel })
</script>

<style scoped>
.area-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 8000;
  background: rgba(0, 0, 0, 0.3);
  cursor: crosshair;
}

.area-hint {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 16px 24px;
  background: rgba(255, 248, 240, 0.95);
  border: 2px solid var(--accent, #FF91A4);
  border-radius: 12px;
  color: var(--text, #5A4030);
  font-size: 14px;
  font-weight: bold;
  pointer-events: none;
  box-shadow: 0 4px 16px rgba(200, 168, 130, 0.4);
}

.area-rect {
  position: fixed;
  border: 3px dashed var(--accent, #FF91A4);
  background: rgba(255, 145, 164, 0.15);
  border-radius: 8px;
  pointer-events: none;
}
</style>
