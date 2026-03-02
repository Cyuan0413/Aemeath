import { ref } from 'vue'
import { MOTION } from '../../shared/constants'

interface DragOptions {
  onDragStart?: () => void
  onDragEnd?: (x: number, y: number) => void
  onMove?: (x: number, y: number) => void
  onClick?: () => void
  onRightClick?: (e: MouseEvent) => void
}

export function usePetDrag(options: DragOptions = {}) {
  const isDragging = ref(false)
  const dragStartPos = { x: 0, y: 0 }
  let winStartBounds = { x: 0, y: 0 }
  let dragStarted = false
  let boundsReady = false
  // Pointer Capture 相关
  let capturedPointerId = -1
  let captureTarget: HTMLElement | null = null

  function cleanup() {
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    // 释放指针捕获
    if (captureTarget && capturedPointerId >= 0) {
      try { captureTarget.releasePointerCapture(capturedPointerId) } catch {}
    }
    capturedPointerId = -1
    captureTarget = null
  }

  async function onPointerDown(e: PointerEvent) {
    if (e.button === 2) {
      // PointerEvent 继承 MouseEvent，类型兼容
      options.onRightClick?.(e)
      return
    }
    if (e.button !== 0) return

    // 上次拖拽如果因 pointerup 丢失而未正常结束，先清理
    if (isDragging.value) {
      cleanup()
      if (dragStarted) {
        const bounds = await window.bridge.getWindowBounds()
        options.onDragEnd?.(bounds.x, bounds.y)
      }
    }

    isDragging.value = true
    dragStarted = false
    boundsReady = false
    dragStartPos.x = e.screenX
    dragStartPos.y = e.screenY

    // Pointer Capture：让后续所有 pointer 事件（即使鼠标移出透明窗口）都路由到此元素
    // 底层调用 OS 的 SetCapture，彻底解决透明窗口鼠标事件丢失问题
    captureTarget = e.currentTarget as HTMLElement
    capturedPointerId = e.pointerId
    try { captureTarget.setPointerCapture(e.pointerId) } catch {}

    // 先注册事件监听再 await，避免丢失早期事件
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

    const bounds = await window.bridge.getWindowBounds()
    winStartBounds = { x: bounds.x, y: bounds.y }
    boundsReady = true
  }

  // 同步函数，不 await —— 避免多次 pointermove 竞争导致窗口反跳
  function onPointerMove(e: PointerEvent) {
    if (!isDragging.value || !boundsReady) return

    const dx = e.screenX - dragStartPos.x
    const dy = e.screenY - dragStartPos.y

    if (!dragStarted && Math.abs(dx) + Math.abs(dy) >= MOTION.CLICK_THRESHOLD) {
      dragStarted = true
      options.onDragStart?.()
    }

    if (dragStarted) {
      const newX = winStartBounds.x + dx
      const newY = winStartBounds.y + dy
      window.bridge.setWindowBounds({ x: newX, y: newY }).catch(() => {})
      options.onMove?.(newX, newY)
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!isDragging.value) return
    isDragging.value = false
    cleanup()

    const dx = e.screenX - dragStartPos.x
    const dy = e.screenY - dragStartPos.y
    const totalDist = Math.abs(dx) + Math.abs(dy)

    if (totalDist < MOTION.CLICK_THRESHOLD) {
      options.onClick?.()
    } else {
      options.onDragEnd?.(winStartBounds.x + dx, winStartBounds.y + dy)
    }
  }

  return {
    isDragging,
    onPointerDown,
  }
}
