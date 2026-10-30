'use server'

import { requireAuth } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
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
function sanitizeErrorMessage(msg: string): string {
  if (/password|secret|database|postgres|prisma|jwt|api_key|bearer/i.test(msg)) {
    return 'A secure system error occurred. Please try again or contact support.'
  }
  return msg
}

export async function sendAssistantMessageAction(
  history: ChatMessage[],
  userMessage: string
): Promise<SendAssistantMessageResponse> {
  try {
    const session = await requireAuth()
    const tenantCtx = await getTenantContext()

    const result = await askAssistant({
      messages: history,
      userMessage,
      context: {
        userId: session.userId,
        userName: session.name,
        userEmail: session.email,
        userRole: session.role,
        tenantId: tenantCtx.tenantId,
        tenantName: tenantCtx.tenantName,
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
    const rawMessage =
      error instanceof Error
        ? error.message
        : 'An unexpected error occurred while communicating with the AI Assistant.'
    return {
      success: false,
      error: sanitizeErrorMessage(rawMessage),
    }
  }
}
