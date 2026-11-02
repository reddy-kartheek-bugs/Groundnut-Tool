import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { AuditLogActor, RecordAuditParams } from './types'
import { Prisma } from '@prisma/client'
import { stripSensitiveFields } from './diff'

export {
  SENSITIVE_KEYS,
  DEFAULT_IGNORE_KEYS,
  isSensitiveKey,
  stripSensitiveFields,
  diffObjects,
} from './diff'

/**
 * Server-side audit logging function.
 * Strictly uses authoritative server-side session if actor is not explicitly provided.
 * Strips all sensitive data before saving.
 */
export async function recordAuditLog(
  params: RecordAuditParams,
  tx?: unknown
) {
  try {
    if (process.env.SKIP_AUDIT_DB === 'true') {
      return {
        id: 'mock-audit-id',
        actorUserId: params.actor?.id || null,
        actorName: params.actor?.name || 'System',
        actorEmail: params.actor?.email || null,
        actorRole: params.actor?.role || null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        entityCode: params.entityCode || null,
        description: params.description,
        beforeData: params.beforeData ? stripSensitiveFields(params.beforeData) : null,
        afterData: params.afterData ? stripSensitiveFields(params.afterData) : null,
        metadata: params.metadata ? stripSensitiveFields(params.metadata) : null,
        createdAt: new Date(),
      }
    }

    let actor: AuditLogActor | null = params.actor || null
    let tenantId: string | null = params.tenantId || null

    if (!actor || !tenantId) {
      try {
        const session = await getSession()
        if (session) {
          if (!actor) {
            actor = {
              id: session.userId,
              name: session.name,
              email: session.email,
              role: session.role,
            }
          }
          if (!tenantId && session.tenantId) {
            tenantId = session.tenantId
          }
        }
      } catch {
        // Outside Next.js request context (e.g. tests, background jobs)
      }
    }

    let actorUserId = actor?.id || null
    const actorName = actor?.name || 'System'
    const actorEmail = actor?.email || null
    const actorRole = actor?.role || null

    const safeJsonValue = (val: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull => {
      if (val === null || val === undefined) return Prisma.DbNull
      try {
        const cleaned = stripSensitiveFields(val)
        return cleaned !== undefined ? (JSON.parse(JSON.stringify(cleaned)) as Prisma.InputJsonValue) : Prisma.DbNull
      } catch {
        return Prisma.DbNull
      }
    }

    const sanitizedBefore = safeJsonValue(params.beforeData)
    const sanitizedAfter = safeJsonValue(params.afterData)
    const sanitizedMeta = safeJsonValue(params.metadata)

    const client = (tx || db) as typeof db

    // Ensure actorUserId satisfies foreign key constraint
    if (actorUserId) {
      try {
        const userExists = await client.user.findUnique({
          where: { id: actorUserId },
          select: { id: true },
        })
        if (!userExists) {
          actorUserId = null
        }
      } catch {
        // If DB cannot be reached or in test environment, clear actorUserId to prevent constraint violation
        actorUserId = null
      }
    }

    const result = await client.auditLog.create({
      data: {
        tenantId,
        actorUserId,
        actorName,
        actorEmail,
        actorRole,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        entityCode: params.entityCode || null,
        description: params.description,
        beforeData: sanitizedBefore,
        afterData: sanitizedAfter,
        metadata: sanitizedMeta,
      },
    })
    return result
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR] Failed to record audit log:', err)
    // If inside an explicit transaction, rethrow to maintain atomicity
    if (tx) {
      throw err
    }
    return null
  }
}
