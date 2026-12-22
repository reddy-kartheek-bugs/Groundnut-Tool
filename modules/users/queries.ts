import { db } from '@/lib/db'
import { requireTenantAdmin } from '@/lib/tenant'

export type SafeUser = {
  id: string
  email: string
  name: string
  role: 'ADMIN' | 'DATA_ENTRY'
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export async function getAllUsers(): Promise<SafeUser[]> {
  const context = await requireTenantAdmin()
  const members = await db.tenantMember.findMany({
    where: { tenantId: context.tenantId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return members.map((m) => ({
    ...m.user,
    role: m.role as 'ADMIN' | 'DATA_ENTRY',
    isActive: m.status === 'ACTIVE' && m.user.isActive,
  }))
}

export async function getUserById(id: string): Promise<SafeUser | null> {
  const context = await requireTenantAdmin()
  const member = await db.tenantMember.findFirst({
    where: { userId: id, tenantId: context.tenantId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  })

  if (!member) return null

  return {
    ...member.user,
    role: member.role as 'ADMIN' | 'DATA_ENTRY',
    isActive: member.status === 'ACTIVE' && member.user.isActive,
  }
}

export async function getActiveAdminCount(): Promise<number> {
  const context = await requireTenantAdmin()
  return db.tenantMember.count({
    where: {
      tenantId: context.tenantId,
      role: 'ADMIN',
      status: 'ACTIVE',
      user: { isActive: true },
    },
  })
}
