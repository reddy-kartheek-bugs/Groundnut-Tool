import { z } from 'zod'

export interface SourceReference {
  type: string
  id?: string
  label: string
  route: string
}

export interface ToolCallRecord {
  toolName: string
  args: Record<string, unknown>
  result?: unknown
  error?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
  toolCalls?: ToolCallRecord[]
  sources?: SourceReference[]
}

export interface AIToolResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
  source?: SourceReference
}

export interface AIToolContext {
  userId: string
  userName: string
  userEmail: string
  userRole: 'ADMIN' | 'DATA_ENTRY'
  tenantId?: string
  tenantName?: string
}

export interface AIToolDefinition<TArgs = unknown, TResult = unknown> {
  name: string
  description: string
  parameters: z.ZodType<TArgs>
  requiredRole: 'ADMIN' | 'DATA_ENTRY'
  execute: (args: TArgs, context: AIToolContext) => Promise<AIToolResult<TResult>>
}

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content?: string
  name?: string
  toolCallId?: string
  functionCall?: LLMFunctionCall
  functionResponse?: {
    name: string
    response: Record<string, unknown>
  }
}

export interface LLMFunctionCall {
  name: string
  args: Record<string, unknown>
}

export interface LLMResponse {
  content?: string
  functionCalls?: LLMFunctionCall[]
  isMock?: boolean
  providerName?: string
}

export interface LLMProvider {
  readonly name: string
  readonly type: 'mock' | 'gemini' | 'openai'
  readonly isConfigured: boolean
  chat(params: {
    messages: LLMMessage[]
    tools?: AIToolDefinition[]
    systemInstruction?: string
  }): Promise<LLMResponse>
}
