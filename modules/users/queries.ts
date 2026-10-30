import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'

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
  const context = await getTenantContext()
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
  }))
}

export async function getUserById(id: string): Promise<SafeUser | null> {
  const context = await getTenantContext()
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
  }
}

export async function getActiveAdminCount(): Promise<number> {
  const context = await getTenantContext()
  return db.tenantMember.count({
    where: {
      tenantId: context.tenantId,
      role: 'ADMIN',
      user: { isActive: true },
    },
  })
}
