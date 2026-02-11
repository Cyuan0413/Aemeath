/**
 * 电脑控制工具 - 预留模块
 *
 * 计划功能：
 * - 模拟键盘输入
 * - 模拟鼠标点击和移动
 * - 屏幕截图
 * - 窗口操作（切换、最小化、最大化）
 *
 * 可能的依赖：
 * - robotjs 或 nut.js (Node.js 原生模块)
 * - screenshot-desktop
 */

export interface ComputerControlTool {
  type: 'computer-control'
  mouseClick(x: number, y: number, button?: 'left' | 'right'): Promise<void>
  mouseMove(x: number, y: number): Promise<void>
  keyPress(key: string, modifiers?: string[]): Promise<void>
  typeText(text: string): Promise<void>
  screenshot(): Promise<Buffer>
}

// TODO: 实现
export function createComputerControlTool(): ComputerControlTool {
  throw new Error('Computer control tool is not implemented yet')
}
