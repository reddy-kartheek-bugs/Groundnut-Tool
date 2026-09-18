import { PrismaClient } from '@prisma/client'

function createPrismaClient() {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

  return client.$extends({
    query: {
      $allOperations({ args, query }) {
        const execute = async (attempt = 1): Promise<unknown> => {
          try {
            return await query(args)
          } catch (error: unknown) {
            const err = error as { code?: string; message?: string }
            const isConnectionError =
              err?.code === 'P1001' ||
              err?.message?.includes('Closed') ||
              err?.message?.includes("Can't reach database server")
            if (isConnectionError && attempt <= 2) {
              console.warn(
                `[Neon DB] Transient connection drop / wake-up delay. Reconnecting (attempt ${attempt}/2)...`
              )
              await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
              return execute(attempt + 1)
            }
            throw error
          }
        }
        return execute()
      },
    },
  })
}

type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined
}

export const db = (() => {
  if (process.env.NODE_ENV === 'production') {
    return createPrismaClient()
  }

  // In development, ensure we have a fresh, valid client instance
  if (
    !globalForPrisma.prisma ||
    !('sale' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('worker' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('expense' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('expensePayment' in (globalForPrisma.prisma as unknown as Record<string, unknown>)) ||
    !('procurementTrip' in (globalForPrisma.prisma as unknown as Record<string, unknown>))
  ) {
    globalForPrisma.prisma = createPrismaClient()
  }

  return globalForPrisma.prisma
})()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
