import { PrismaClient } from '@prisma/client'

const READ_OPERATIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
])

function createPrismaClient() {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn'] : ['error'],
  })

  return client.$extends({
    query: {
      $allOperations({ operation, args, query }) {
        const execute = async (attempt = 1): Promise<unknown> => {
          try {
            return await query(args)
          } catch (error: unknown) {
            const err = error as { code?: string; message?: string }
            const isConnectionError =
              err?.code === 'P1001' ||
              err?.code === 'P2024' ||
              err?.message?.includes('Closed') ||
              err?.message?.includes("Can't reach database server") ||
              err?.message?.includes('Timed out fetching a new connection')
            // Only retry idempotent read queries; never blindly replay mutations after partial commits
            if (READ_OPERATIONS.has(operation) && isConnectionError && attempt <= 2) {
              console.warn(
                `[Neon DB] Transient connection/pool issue on ${operation} (${err?.code ?? 'timeout'}). Retrying (attempt ${attempt}/2)...`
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

export const db: ExtendedPrismaClient = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}

