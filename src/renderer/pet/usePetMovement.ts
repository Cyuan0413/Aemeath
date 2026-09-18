import { onUnmounted, ref } from 'vue'
import { MOTION } from '../../shared/constants'
import type { AppConfig, MotionState, MoveBounds, ScreenBounds } from '../../shared/types'

interface MovementOptions {
  onStateChange: (state: MotionState) => void
  onFlip: (flipped: boolean) => void
  onMove?: (x: number, y: number) => void
  getConfig: () => AppConfig
  getWindowSize: () => number
}

export function usePetMovement(options: MovementOptions) {
  const state = ref<MotionState>('wander')
  const position = ref({ x: 0, y: 0 })
  const velocity = ref({ x: 0, y: 0 })
  let intentX = 0
  let intentY = 0
  let target = { x: 0, y: 0 }
  let bounds: ScreenBounds = { left: 0, top: 0, right: 1920, bottom: 1080 }
  let moveBounds: MoveBounds | null = null
  let moveTimer: ReturnType<typeof setTimeout> | null = null
  let running = false // 标记运动循环是否运行中
  let restTimer: ReturnType<typeof setTimeout> | null = null

  function getEffectiveBounds(): ScreenBounds {
    const cfg = options.getConfig()
    if (cfg.moveBounds) {
      return {
        left: cfg.moveBounds.left,
        top: cfg.moveBounds.top,
        right: cfg.moveBounds.right,
        bottom: cfg.moveBounds.bottom,
      }
    }
    return bounds
  }

  async function refreshScreenBounds() {
    try {
      bounds = await window.bridge.getScreenBounds()
    } catch {
      // 保持默认值
    }
  }

  function pickRandomTarget() {
    const b = getEffectiveBounds()
    const ws = options.getWindowSize()
    target.x = b.left + Math.random() * (b.right - b.left - ws)
    target.y = b.top + Math.random() * (b.bottom - b.top - ws)
  }

  function transition(newState: MotionState) {
    state.value = newState
    options.onStateChange(newState)

    if (newState === 'rest') {
      const dur = MOTION.REST_DURATION_MIN +
        Math.random() * (MOTION.REST_DURATION_MAX - MOTION.REST_DURATION_MIN)
      restTimer = setTimeout(() => {
        transition('wander')
      }, dur)
    }

    if (newState === 'wander') {
      pickRandomTarget()
    }
  }

  async function tick() {
    if (!running) return

    const cfg = options.getConfig()

    if (state.value === 'rest') return

    // 获取鼠标位置
    let cursorPos = { x: 0, y: 0 }
    if (cfg.followMouse && state.value !== 'wander') {
      try {
        cursorPos = await window.bridge.getCursorPosition()
      } catch {}
    }

    const b = getEffectiveBounds()
    let speed = MOTION.SPEED_WANDER

    switch (state.value) {
      case 'follow': {
        speed = MOTION.SPEED_FOLLOW
        target.x = cursorPos.x - 60
        target.y = cursorPos.y - 60
        const dist = Math.hypot(target.x - position.value.x, target.y - position.value.y)
        if (dist < MOTION.FOLLOW_STOP_DIST) {
          transition('curious')
          return
        }
        break
      }
      case 'curious': {
        speed = MOTION.SPEED_CURIOUS
        if (cfg.followMouse) {
          const dist = Math.hypot(cursorPos.x - position.value.x, cursorPos.y - position.value.y)
          if (dist > MOTION.FOLLOW_START_DIST) {
            transition('follow')
            return
          }
        }
        // 随机转为 wander
        if (Math.random() < 0.02) {
          transition('wander')
          return
        }
        break
      }
      case 'wander':
      default: {
        speed = MOTION.SPEED_WANDER
        const dist = Math.hypot(target.x - position.value.x, target.y - position.value.y)
        if (dist < MOTION.REST_DISTANCE) {
          if (Math.random() < MOTION.REST_CHANCE) {
            transition('rest')
            return
          }
          pickRandomTarget()
        }
        // 随机跟随鼠标
        if (cfg.followMouse && Math.random() < 0.01) {
          transition('follow')
          return
        }
        break
      }
    }

    // 计算意向方向
    const dx = target.x - position.value.x
    const dy = target.y - position.value.y
    const dist = Math.hypot(dx, dy)
    if (dist > 1) {
      intentX = (dx / dist) * speed
      intentY = (dy / dist) * speed
    }

    // 添加随机抖动
    intentX += (Math.random() - 0.5) * MOTION.JITTER
    intentY += (Math.random() - 0.5) * MOTION.JITTER

    // 惯性平滑
    velocity.value.x = velocity.value.x * MOTION.INERTIA_FACTOR + intentX * MOTION.INTENT_FACTOR
    velocity.value.y = velocity.value.y * MOTION.INERTIA_FACTOR + intentY * MOTION.INTENT_FACTOR

    // 更新位置
    position.value.x += velocity.value.x
    position.value.y += velocity.value.y

    // 边界检测（用实际窗口尺寸而非硬编码值）
    const ws = options.getWindowSize()
    if (position.value.x < b.left) {
      position.value.x = b.left
      velocity.value.x = Math.abs(velocity.value.x)
    }
    if (position.value.x > b.right - ws) {
      position.value.x = b.right - ws
      velocity.value.x = -Math.abs(velocity.value.x)
    }
    if (position.value.y < b.top) {
      position.value.y = b.top
      velocity.value.y = Math.abs(velocity.value.y)
    }
    if (position.value.y > b.bottom - ws) {
      position.value.y = b.bottom - ws
      velocity.value.y = -Math.abs(velocity.value.y)
    }

    // 方向翻转
    options.onFlip(velocity.value.x < 0)

    // 同步窗口位置
    try {
      await window.bridge.setWindowBounds({
        x: Math.round(position.value.x),
        y: Math.round(position.value.y),
      })
      options.onMove?.(position.value.x, position.value.y)
    } catch {}
  }

  // 递归 setTimeout：等当前 tick 完成后再调度下一次，避免异步重叠
  async function scheduleNextTick() {
    try {
      await tick()
    } catch (e) {
      // tick 抛错不能让整个运动循环永久死掉
      console.error('[petMovement] tick error:', e)
    }
    if (running) {
      moveTimer = setTimeout(scheduleNextTick, MOTION.MOVE_INTERVAL)
    }
  }

  async function startMovement(opts?: { skipSyncPosition?: boolean }) {
    // 先停旧循环，防止重复调用时产生多个并发循环
    stopMovement()

    await refreshScreenBounds()
    if (!opts?.skipSyncPosition) {
      try {
        const winBounds = await window.bridge.getWindowBounds()
        if (winBounds) {
          position.value.x = winBounds.x
          position.value.y = winBounds.y
        }
      } catch (e) {
        console.error('[petMovement] getWindowBounds error:', e)
      }
    }
    pickRandomTarget()
    transition('wander')

    running = true
    moveTimer = setTimeout(scheduleNextTick, MOTION.MOVE_INTERVAL)
  }

  function stopMovement() {
    running = false
    if (moveTimer) {
      clearTimeout(moveTimer)
      moveTimer = null
    }
    if (restTimer) {
      clearTimeout(restTimer)
      restTimer = null
    }
  }

  function setPosition(x: number, y: number) {
    position.value.x = x
    position.value.y = y
  }

  onUnmounted(() => stopMovement())

  return {
    state,
    position,
    startMovement,
    stopMovement,
    setPosition,
  }
}
