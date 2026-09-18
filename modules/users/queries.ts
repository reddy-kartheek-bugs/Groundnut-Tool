import { db } from '@/lib/db'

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
  const users = await db.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return users as SafeUser[]
}

export async function getUserById(id: string): Promise<SafeUser | null> {
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  return user as SafeUser | null
}

export async function getActiveAdminCount(): Promise<number> {
  return db.user.count({
    where: {
      role: 'ADMIN',
      isActive: true,
    },
  })
}
