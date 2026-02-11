/**
 * 工具注册中心 - 预留模块
 *
 * 未来 Agent 模式可通过此模块动态注册和调用工具。
 * 每个工具实现统一接口，方便 Function Calling 调度。
 */

export interface ToolDefinition {
  name: string
  description: string
  parameters: Record<string, unknown>
  execute: (args: Record<string, unknown>) => Promise<unknown>
}

const toolRegistry = new Map<string, ToolDefinition>()

export function registerTool(tool: ToolDefinition) {
  toolRegistry.set(tool.name, tool)
}

export function getTool(name: string): ToolDefinition | undefined {
  return toolRegistry.get(name)
}

export function getAllTools(): ToolDefinition[] {
  return Array.from(toolRegistry.values())
}

export function getToolDefinitions() {
  return getAllTools().map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }))
}
