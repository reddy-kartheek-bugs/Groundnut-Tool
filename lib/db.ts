import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
}

export const db = (() => {
  if (process.env.NODE_ENV === 'production') {
    return createPrismaClient()
  }

  // In development, if cached instance in memory lacks newly added models (like sale, worker, expense), refresh it
  if (
    !globalForPrisma.prisma ||
    !('sale' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('worker' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('expense' in (globalForPrisma.prisma as unknown as Record<string, unknown>))
  ) {
    globalForPrisma.prisma = createPrismaClient()
  }

  return globalForPrisma.prisma
})()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
