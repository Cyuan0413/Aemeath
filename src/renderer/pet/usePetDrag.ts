import { ref } from 'vue'
import { MOTION } from '../../shared/constants'

interface DragOptions {
  onDragStart?: () => void
  onDragEnd?: (x: number, y: number) => void
  onClick?: () => void
  onRightClick?: (e: MouseEvent) => void
}

export function usePetDrag(options: DragOptions = {}) {
  const isDragging = ref(false)
  const dragStartPos = { x: 0, y: 0 }
  let winStartBounds = { x: 0, y: 0 }
  let totalDist = 0

  async function onMouseDown(e: MouseEvent) {
    if (e.button === 2) {
      options.onRightClick?.(e)
      return
    }
    if (e.button !== 0) return

    isDragging.value = true
    totalDist = 0
    dragStartPos.x = e.screenX
    dragStartPos.y = e.screenY

    const bounds = await window.electronAPI.getWindowBounds()
    winStartBounds = { x: bounds.x, y: bounds.y }

    options.onDragStart?.()

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  async function onMouseMove(e: MouseEvent) {
    if (!isDragging.value) return

    const dx = e.screenX - dragStartPos.x
    const dy = e.screenY - dragStartPos.y
    totalDist += Math.abs(dx) + Math.abs(dy)

    await window.electronAPI.setWindowBounds({
      x: winStartBounds.x + dx,
      y: winStartBounds.y + dy,
    })
  }

  function onMouseUp(e: MouseEvent) {
    isDragging.value = false

    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)

    if (totalDist < MOTION.CLICK_THRESHOLD) {
      options.onClick?.()
    } else {
      const dx = e.screenX - dragStartPos.x
      const dy = e.screenY - dragStartPos.y
      options.onDragEnd?.(winStartBounds.x + dx, winStartBounds.y + dy)
    }
  }

  return {
    isDragging,
    onMouseDown,
  }
}
