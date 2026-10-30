import { AuditAction } from '@prisma/client'

export { AuditAction }

export type AuditEntityType =
  | 'PURCHASE'
  | 'SALE'
  | 'PAYMENT'
  | 'STOCK'
  | 'PROCESSING'
  | 'EXPENSE'
  | 'WORKER_PAYMENT'
  | 'PROCUREMENT_TRIP'
  | 'MARKET_PRICE'
  | 'TASK'
  | 'USER'
  | 'AUTH'
  | 'SETTINGS'
  | 'CONTACT'
  | 'AI_ASSISTANT'

export interface FieldDiff {
  field: string
  label?: string
  oldValue: unknown
  newValue: unknown
}

export interface AuditLogActor {
  id?: string | null
  name?: string
  email?: string | null
  role?: string | null
}

export interface RecordAuditParams {
  tenantId?: string | null
  actor?: AuditLogActor | null
  action: AuditAction
  entityType: AuditEntityType | string
  entityId?: string | null
  entityCode?: string | null
  description: string
  beforeData?: unknown
  afterData?: unknown
  metadata?: Record<string, unknown>
}

export interface AuditLogFilters {
  tenantId?: string
  startDate?: string | Date
  endDate?: string | Date
  actorUserId?: string
  action?: AuditAction
  entityType?: string
  entityId?: string
  searchTerm?: string
  page?: number
  pageSize?: number
}

export interface AuditLogItem {
  id: string
  actorUserId: string | null
  actorName: string
  actorEmail: string | null
  actorRole: string | null
  action: AuditAction
  entityType: string
  entityId: string | null
  entityCode: string | null
  description: string
  beforeData: unknown
  afterData: unknown
  metadata: unknown
  createdAt: Date
  actor?: {
    id: string
    name: string
    email: string
    role: string
  } | null
}

export interface AuditLogsResult {
  items: AuditLogItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}
