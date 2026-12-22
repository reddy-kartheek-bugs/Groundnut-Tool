import { db } from '@/lib/db'
import { requireTenantAdmin } from '@/lib/tenant'
import { AuditLogFilters, AuditLogsResult, AuditLogItem } from './types'
import { Prisma } from '@prisma/client'

export async function getAuditLogs(filters: AuditLogFilters = {}): Promise<AuditLogsResult> {
  const context = await requireTenantAdmin()
  // Strictly lock audit queries to the authenticated administrator's active tenant
  const tenantId = context.tenantId

  const {
    startDate,
    endDate,
    actorUserId,
    action,
    entityType,
    entityId,
    searchTerm,
    page = 1,
    pageSize = 25,
  } = filters

  const safePage = Math.max(1, page)
  const safePageSize = Math.min(100, Math.max(1, pageSize))
  const skip = (safePage - 1) * safePageSize

  const where: Prisma.AuditLogWhereInput = {
    tenantId,
  }

  if (startDate || endDate) {
    where.createdAt = {}
    if (startDate) {
      where.createdAt.gte = new Date(startDate)
    }
    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      where.createdAt.lte = end
    }
  }

  if (actorUserId) {
    where.actorUserId = actorUserId
  }

  if (action) {
    where.action = action
  }

  if (entityType) {
    where.entityType = {
      equals: entityType,
      mode: 'insensitive',
    }
  }

  if (entityId) {
    where.entityId = entityId
  }

  if (searchTerm && searchTerm.trim()) {
    const term = searchTerm.trim()
    where.OR = [
      { description: { contains: term, mode: 'insensitive' } },
      { entityCode: { contains: term, mode: 'insensitive' } },
      { actorName: { contains: term, mode: 'insensitive' } },
      { actorEmail: { contains: term, mode: 'insensitive' } },
    ]
  }

  const [totalCount, records] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      skip,
      take: safePageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    }),
  ])

  const totalPages = Math.ceil(totalCount / safePageSize) || 1

  return {
    items: records as AuditLogItem[],
    totalCount,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  }
}

export async function getAuditLogById(id: string): Promise<AuditLogItem | null> {
  const context = await requireTenantAdmin()

  const record = await db.auditLog.findFirst({
    where: { id, tenantId: context.tenantId },
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  })

  return record as AuditLogItem | null
}

export async function getAuditActors(): Promise<{ id: string; name: string; email: string | null }[]> {
  const context = await requireTenantAdmin()

  const members = await db.tenantMember.findMany({
    where: { tenantId: context.tenantId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { user: { name: 'asc' } },
  })

  return members.map((m) => m.user)
}

export async function getAuditStats(): Promise<{
  totalLogs: number
  todayLogs: number
  securityLogs: number
  operationalLogs: number
}> {
  const context = await requireTenantAdmin()
  const tenantId = context.tenantId

  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)

  const [totalLogs, todayLogs, securityLogs] = await Promise.all([
    db.auditLog.count({ where: { tenantId } }),
    db.auditLog.count({
      where: { tenantId, createdAt: { gte: startOfToday } },
    }),
    db.auditLog.count({
      where: {
        tenantId,
        action: {
          in: [
            'LOGIN',
            'LOGIN_FAILED',
            'LOGOUT',
            'PASSWORD_RESET',
            'ROLE_CHANGED',
            'USER_DISABLED',
            'USER_ENABLED',
            'USER_CREATED',
            'USER_UPDATED',
          ],
        },
      },
    }),
  ])

  return {
    totalLogs,
    todayLogs,
    securityLogs,
    operationalLogs: Math.max(0, totalLogs - securityLogs),
  }
}
