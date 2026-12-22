import { db } from '@/lib/db'
import { TenantStatus } from '@prisma/client'

export async function getUserAuthByEmail(email: string) {
  return db.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      role: true,
      isActive: true,
      isPlatformAdmin: true,
      tokenVersion: true,
      memberships: {
        where: {
          status: 'ACTIVE',
          tenant: { status: TenantStatus.ACTIVE },
        },
        include: {
          tenant: {
            select: {
              id: true,
              name: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
}

export async function getUserByEmail(email: string) {
  return db.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      isPlatformAdmin: true,
      createdAt: true,
    },
  })
}

export async function getUserById(id: string) {
  return db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
    },
  })
}
