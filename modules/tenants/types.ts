import { TenantStatus, Role } from '@prisma/client'

export interface TenantListItem {
  id: string
  name: string
  slug: string
  status: TenantStatus
  rawBagWeightKg: number
  processedBagWeightKg: number
  lowStockThresholdBags: number | null
  createdAt: Date
  updatedAt: Date
  membersCount: number
  owners: {
    userId: string
    name: string
    email: string
  }[]
  pendingInvitationsCount: number
}

export interface TenantInvitationItem {
  id: string
  tenantId: string
  email: string
  role: Role
  token: string
  expiresAt: Date
  acceptedAt: Date | null
  createdAt: Date
}
