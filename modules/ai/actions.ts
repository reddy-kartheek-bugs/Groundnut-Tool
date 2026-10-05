'use server'

import { requireAuth } from '@/lib/auth'
import { askAssistant } from './service'
import { ChatMessage, SourceReference, ToolCallRecord } from './types'

export interface SendAssistantMessageResponse {
  success: boolean
  message?: ChatMessage
  toolCalls?: ToolCallRecord[]
  sources?: SourceReference[]
  error?: string
}

/**
 * Server action to interact with the AI Business Assistant.
 * Strictly verifies the caller's authenticated session and role server-side.
 */
export async function sendAssistantMessageAction(
  history: ChatMessage[],
  userMessage: string
): Promise<SendAssistantMessageResponse> {
  try {
    const session = await requireAuth()

    const result = await askAssistant({
      messages: history,
      userMessage,
      context: {
        userId: session.userId,
        userName: session.name,
        userEmail: session.email,
        userRole: session.role,
      },
    })

    return {
      success: true,
      message: result.message,
      toolCalls: result.toolCalls,
      sources: result.sources,
    }
  } catch (error) {
    console.error('[sendAssistantMessageAction] Error:', error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while communicating with the AI Assistant.',
    }
  }
}
