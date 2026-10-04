import { requireRole } from '@/lib/auth'
import { getAuditLogs, getAuditActors, getAuditStats } from '@/modules/audit/queries'
import { AuditAction } from '@/modules/audit/types'
import AuditClientView from './audit-client-view'

export const dynamic = 'force-dynamic'

interface AuditPageProps {
  searchParams: Promise<{
    startDate?: string
    endDate?: string
    actorUserId?: string
    action?: string
    entityType?: string
    searchTerm?: string
    page?: string
    pageSize?: string
  }>
}

export default async function AuditPage({ searchParams }: AuditPageProps) {
  // Server-side authorization guard: strictly ADMIN only
  await requireRole('ADMIN')

  const params = await searchParams
  const page = parseInt(params.page || '1', 10) || 1
  const pageSize = parseInt(params.pageSize || '25', 10) || 25

  const filters = {
    startDate: params.startDate || undefined,
    endDate: params.endDate || undefined,
    actorUserId: params.actorUserId || undefined,
    action: (params.action as AuditAction) || undefined,
    entityType: params.entityType || undefined,
    searchTerm: params.searchTerm || undefined,
    page,
    pageSize,
  }

  const [logsResult, actors, stats] = await Promise.all([
    getAuditLogs(filters),
    getAuditActors(),
    getAuditStats(),
  ])

  return (
    <AuditClientView
      logsResult={logsResult}
      actors={actors}
      stats={stats}
      currentFilters={filters}
    />
  )
}
