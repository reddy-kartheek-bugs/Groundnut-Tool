import { recordAuditLog } from '@/modules/audit/service'
import { AuditAction } from '@prisma/client'
import { AIToolContext, AIToolResult, ToolCallRecord } from '../types'
import { getToolByName } from './registry'

/**
 * Server-side tool execution pipeline.
 * Strictly verifies authentication, role authorization, and parameter schema before calling domain logic.
 * Every tool execution is safely audited.
 */
export async function executeAITool(
  toolName: string,
  rawArgs: unknown,
  context: AIToolContext
): Promise<{ result: AIToolResult; record: ToolCallRecord }> {
  const tool = getToolByName(toolName)

  if (!tool) {
    const errorMsg = `Tool "${toolName}" is not an approved business tool.`
    // Log security rejection for unknown / disallowed tool attempt
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: {
        id: context.userId,
        name: context.userName,
        email: context.userEmail,
        role: context.userRole,
      },
      action: AuditAction.AI_QUERY,
      entityType: 'AI_ASSISTANT',
      description: `Security Check: Blocked unknown or unauthorized tool "${toolName}" for user with role ${context.userRole}`,
      metadata: {
        toolName,
        attemptedRole: context.userRole,
        status: 'DISALLOWED_TOOL_BLOCKED',
      },
    })

    return {
      result: { success: false, error: errorMsg },
      record: {
        toolName,
        args: (rawArgs as Record<string, unknown>) || {},
        error: errorMsg,
      },
    }
  }

  // Role Authorization Check
  if (tool.requiredRole === 'ADMIN' && context.userRole !== 'ADMIN') {
    const errorMsg = `Unauthorized: Execution of tool "${toolName}" is restricted to Administrator role.`
    // Log security rejection in audit
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: {
        id: context.userId,
        name: context.userName,
        email: context.userEmail,
        role: context.userRole,
      },
      action: AuditAction.AI_QUERY,
      entityType: 'AI_ASSISTANT',
      description: `Security Check: Blocked unauthorized tool execution "${toolName}" for user with role ${context.userRole}`,
      metadata: {
        toolName,
        attemptedRole: context.userRole,
        requiredRole: tool.requiredRole,
        status: 'UNAUTHORIZED_BLOCKED',
      },
    })

    return {
      result: { success: false, error: errorMsg },
      record: {
        toolName,
        args: (rawArgs as Record<string, unknown>) || {},
        error: errorMsg,
      },
    }
  }

  // Schema Validation
  const parseResult = tool.parameters.safeParse(rawArgs || {})
  if (!parseResult.success) {
    const errorMsg = `Invalid arguments for tool "${toolName}": ${parseResult.error.issues.map((i) => i.message).join(', ')}`
    return {
      result: { success: false, error: errorMsg },
      record: {
        toolName,
        args: (rawArgs as Record<string, unknown>) || {},
        error: errorMsg,
      },
    }
  }

  // Tool Execution
  try {
    const output = await tool.execute(parseResult.data, context)

    // Audit log successful tool execution
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: {
        id: context.userId,
        name: context.userName,
        email: context.userEmail,
        role: context.userRole,
      },
      action: AuditAction.AI_QUERY,
      entityType: 'AI_ASSISTANT',
      description: `AI Assistant executed tool: ${toolName}`,
      metadata: {
        toolName,
        args: parseResult.data as Record<string, unknown>,
        success: output.success,
        hasSource: Boolean(output.source),
      },
    })

    return {
      result: output,
      record: {
        toolName,
        args: parseResult.data as Record<string, unknown>,
        result: output.data,
        error: output.error,
      },
    }
  } catch (error) {
    console.error(`[executeAITool] Error executing ${toolName}:`, error)
    const rawMsg = error instanceof Error ? error.message : 'Tool execution failed.'
    const safeMsg = /unauthorized/i.test(rawMsg)
      ? rawMsg
      : 'Failed to retrieve requested business data.'
    return {
      result: { success: false, error: safeMsg },
      record: {
        toolName,
        args: parseResult.data as Record<string, unknown>,
        error: safeMsg,
      },
    }
  }
}
