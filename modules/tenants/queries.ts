import { db } from '@/lib/db'
import { requirePlatformAdmin } from '@/lib/tenant'
import { TenantStatus } from '@prisma/client'
import { TenantListItem, TenantInvitationItem } from './types'

export async function getTenants(options?: {
  search?: string
  status?: TenantStatus | 'ALL'
}): Promise<TenantListItem[]> {
  await requirePlatformAdmin()

  const where: Record<string, unknown> = {}

  if (options?.status && options.status !== 'ALL') {
    where.status = options.status
  }

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { slug: { contains: term, mode: 'insensitive' } },
    ]
  }

  const tenants = await db.tenant.findMany({
    where,
    include: {
      members: {
        where: { status: 'ACTIVE' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
            },
          },
        },
      },
      invitations: {
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return tenants.map((t) => {
    const pendingInvites = t.invitations.filter((i) => !i.acceptedAt)
    const latestInviteRaw = t.invitations[0] || null

    const latestInvitation = latestInviteRaw
      ? {
          id: latestInviteRaw.id,
          token: latestInviteRaw.token,
          email: latestInviteRaw.email,
          name: latestInviteRaw.name,
          phone: latestInviteRaw.phone,
          role: latestInviteRaw.role,
          expiresAt: latestInviteRaw.expiresAt,
          acceptedAt: latestInviteRaw.acceptedAt,
          createdAt: latestInviteRaw.createdAt,
          isExpired: new Date() > latestInviteRaw.expiresAt,
          isAccepted: Boolean(latestInviteRaw.acceptedAt),
        }
      : null

    const owners = t.members
      .filter((m) => m.role === 'ADMIN')
      .map((m) => ({
        userId: m.user.id,
        name: m.user.name,
        email: m.user.email,
        phone: t.phone || latestInvitation?.phone || null,
        joinedAt: m.createdAt,
      }))

    return {
      id: t.id,
      name: t.name,
      slug: t.slug,
      phone: t.phone,
      status: t.status,
      rawBagWeightKg: Number(t.rawBagWeightKg),
      processedBagWeightKg: Number(t.processedBagWeightKg),
      lowStockThresholdBags: t.lowStockThresholdBags,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
      membersCount: t.members.length,
      owners,
      pendingInvitationsCount: pendingInvites.length,
      latestInvitation,
    }
  })
}

export async function getTenantById(id: string): Promise<TenantListItem | null> {
  await requirePlatformAdmin()

  const t = await db.tenant.findUnique({
    where: { id },
    include: {
      members: {
        where: { status: 'ACTIVE' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
            },
          },
        },
      },
      invitations: {
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!t) return null

  const pendingInvites = t.invitations.filter((i) => !i.acceptedAt)
  const latestInviteRaw = t.invitations[0] || null

  const latestInvitation = latestInviteRaw
    ? {
        id: latestInviteRaw.id,
        token: latestInviteRaw.token,
        email: latestInviteRaw.email,
        name: latestInviteRaw.name,
        phone: latestInviteRaw.phone,
        role: latestInviteRaw.role,
        expiresAt: latestInviteRaw.expiresAt,
        acceptedAt: latestInviteRaw.acceptedAt,
        createdAt: latestInviteRaw.createdAt,
        isExpired: new Date() > latestInviteRaw.expiresAt,
        isAccepted: Boolean(latestInviteRaw.acceptedAt),
      }
    : null

  const owners = t.members
    .filter((m) => m.role === 'ADMIN')
    .map((m) => ({
      userId: m.user.id,
      name: m.user.name,
      email: m.user.email,
      phone: t.phone || latestInvitation?.phone || null,
      joinedAt: m.createdAt,
    }))

  return {
    id: t.id,
    name: t.name,
    slug: t.slug,
    phone: t.phone,
    status: t.status,
    rawBagWeightKg: Number(t.rawBagWeightKg),
    processedBagWeightKg: Number(t.processedBagWeightKg),
    lowStockThresholdBags: t.lowStockThresholdBags,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    membersCount: t.members.length,
    owners,
    pendingInvitationsCount: pendingInvites.length,
    latestInvitation,
  }
}

export async function getTenantInvitations(tenantId: string): Promise<TenantInvitationItem[]> {
  await requirePlatformAdmin()

  const invitations = await db.tenantInvitation.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
  })

  return invitations.map((i) => ({
    id: i.id,
    tenantId: i.tenantId,
    email: i.email,
    name: i.name,
    phone: i.phone,
    role: i.role,
    token: i.token,
    expiresAt: i.expiresAt,
    acceptedAt: i.acceptedAt,
    createdAt: i.createdAt,
  }))
}

export async function getInvitationByToken(token: string) {
  const invitation = await db.tenantInvitation.findUnique({
    where: { token },
    include: {
      tenant: {
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
        },
      },
    },
  })

  if (!invitation) return null

  const isExpired = new Date() > invitation.expiresAt
  const isUsed = Boolean(invitation.acceptedAt)

  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    tenant: invitation.tenant,
    isExpired,
    isUsed,
    isValid: !isExpired && !isUsed && invitation.tenant.status === 'ACTIVE',
  }
}
