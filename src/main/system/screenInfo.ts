import { screen } from 'electron'
import type { ScreenBounds } from '../../shared/types'

export function getVirtualScreenBounds(): ScreenBounds {
  const displays = screen.getAllDisplays()
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity

  for (const d of displays) {
    left = Math.min(left, d.bounds.x)
    top = Math.min(top, d.bounds.y)
    right = Math.max(right, d.bounds.x + d.bounds.width)
    bottom = Math.max(bottom, d.bounds.y + d.bounds.height)
  }

  return { left, top, right, bottom }
}

export function getCursorPosition() {
  return screen.getCursorScreenPoint()
}
