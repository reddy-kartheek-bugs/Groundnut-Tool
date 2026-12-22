'use server'

import { z } from 'zod'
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

const chatHistorySchema = z
  .array(
    z.object({
      id: z.string().optional(),
      role: z.enum(['user', 'assistant']),
      content: z.string().max(8000),
      createdAt: z.string().optional(),
    })
  )
  .max(30)

/**
 * Server action to interact with the AI Business Assistant.
 * Strictly verifies the caller's authenticated session, active workspace, and tenant role server-side.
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
    await requireAuth()
    const tenantCtx = await getTenantContext()

    const parsedHistory = chatHistorySchema.safeParse(history || [])
    const safeHistory: ChatMessage[] = parsedHistory.success
      ? parsedHistory.data.map((m, idx) => ({
          id: m.id || `hist_${idx}`,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt || new Date().toISOString(),
        }))
      : []

    const result = await askAssistant({
      messages: safeHistory,
      userMessage,
      context: {
        userId: tenantCtx.userId,
        userName: tenantCtx.userName,
        userEmail: tenantCtx.userEmail,
        userRole: tenantCtx.role,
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
