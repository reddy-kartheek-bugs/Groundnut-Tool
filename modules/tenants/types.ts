import { TenantStatus, Role } from '@prisma/client'

export interface TenantInvitationSummary {
  id: string
  token: string
  email: string
  name: string | null
  phone: string | null
  role: Role
  expiresAt: Date
  acceptedAt: Date | null
  createdAt: Date
  isExpired: boolean
  isAccepted: boolean
}

export interface TenantListItem {
  id: string
  name: string
  slug: string
  phone: string | null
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
    phone: string | null
    joinedAt: Date
  }[]
  pendingInvitationsCount: number
  latestInvitation: TenantInvitationSummary | null
}

export interface TenantInvitationItem {
  id: string
  tenantId: string
  email: string
  name: string | null
  phone: string | null
  role: Role
  token: string
  expiresAt: Date
  acceptedAt: Date | null
  createdAt: Date
}
