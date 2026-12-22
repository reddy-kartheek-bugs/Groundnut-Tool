import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { TenantStatus } from '@prisma/client'
import { redirect } from 'next/navigation'

export interface TenantContext {
  tenantId: string
  tenantName: string
  tenantSlug: string
  role: 'ADMIN' | 'DATA_ENTRY'
  userRole: 'ADMIN' | 'DATA_ENTRY'
  userId: string
  userEmail: string
  userName: string
  isPlatformAdmin: boolean
}

/**
 * Authoritatively resolves the active tenant context for the current session.
 * Fails closed if the user is unauthenticated, has no active tenant membership,
 * or the tenant is suspended/disabled.
 */
export async function getTenantContext(): Promise<TenantContext> {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }

  // 1. If session already has cached active tenant claims, verify against DB
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      isPlatformAdmin: true,
      isActive: true,
      memberships: {
        where: { status: 'ACTIVE' },
        include: {
          tenant: true,
        },
        take: 1,
      },
    },
  })

  if (!user || !user.isActive) {
    redirect('/login')
  }

  const activeMembership = user.memberships[0]

  if (!activeMembership) {
    // If user is platform admin with no tenant membership, they might be accessing /platform-admin
    if (user.isPlatformAdmin) {
      // Find default or first active tenant for platform admin operational access if available
      const firstTenant = await db.tenant.findFirst({
        where: { status: TenantStatus.ACTIVE },
        orderBy: { createdAt: 'asc' },
      })

      if (firstTenant) {
        return {
          tenantId: firstTenant.id,
          tenantName: firstTenant.name,
          tenantSlug: firstTenant.slug,
          role: 'ADMIN',
          userRole: 'ADMIN',
          userId: user.id,
          userEmail: user.email,
          userName: user.name,
          isPlatformAdmin: true,
        }
      }
    }

    throw new Error('Unauthorized: No active business workspace assigned to your account.')
  }

  const tenant = activeMembership.tenant

  if (tenant.status === TenantStatus.SUSPENDED) {
    throw new Error(
      'Business Workspace Suspended: Your business account has been suspended. Please contact platform administration.'
    )
  }

  if (tenant.status === TenantStatus.DISABLED) {
    throw new Error(
      'Business Workspace Deactivated: Your business account has been deactivated. Access is denied.'
    )
  }

  return {
    tenantId: tenant.id,
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    role: activeMembership.role as 'ADMIN' | 'DATA_ENTRY',
    userRole: activeMembership.role as 'ADMIN' | 'DATA_ENTRY',
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    isPlatformAdmin: user.isPlatformAdmin,
  }
}

/**
 * Asserts that the current user has tenant-level ADMIN role.
 */
export async function requireTenantAdmin(): Promise<TenantContext> {
  const context = await getTenantContext()
  if (context.role !== 'ADMIN' && !context.isPlatformAdmin) {
    throw new Error('Unauthorized: Tenant Administrator access required.')
  }
  return context
}

/**
 * Asserts that the current user is a global Platform Admin.
 */
export async function requirePlatformAdmin(): Promise<{
  userId: string
  email: string
  name: string
}> {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      isPlatformAdmin: true,
      isActive: true,
    },
  })

  if (!user || !user.isActive || !user.isPlatformAdmin) {
    redirect('/')
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
  }
}

export interface TenantOwnershipChecks {
  contactId?: string | null
  storageLocationId?: string | null
  procurementTripId?: string | null
  workerId?: string | null
  purchaseId?: string | null
  saleId?: string | null
  expenseId?: string | null
}

type TenantCheckClient = Pick<
  typeof db,
  'contact' | 'storageLocation' | 'procurementTrip' | 'worker' | 'purchase' | 'sale' | 'expense'
>

/**
 * Verifies that any referenced foreign-key IDs belong to the caller's tenant.
 * Prevents cross-tenant record linking during create, update, or return operations.
 */
export async function assertTenantOwnership(
  tenantId: string,
  checks: TenantOwnershipChecks,
  client: TenantCheckClient = db
): Promise<void> {
  const tasks: Array<Promise<void>> = []

  const checkOne = async (
    id: string | null | undefined,
    label: string,
    query: (cleanId: string) => Promise<{ id: string } | null>
  ) => {
    const trimmed = id?.trim()
    if (!trimmed) return
    const found = await query(trimmed)
    if (!found) {
      throw new Error(`Selected ${label} was not found in your business workspace.`)
    }
  }

  tasks.push(
    checkOne(checks.contactId, 'contact', (id) =>
      client.contact.findFirst({ where: { id, tenantId }, select: { id: true } })
    ),
    checkOne(checks.storageLocationId, 'storage location', (id) =>
      client.storageLocation.findFirst({ where: { id, tenantId }, select: { id: true } })
    ),
    checkOne(checks.procurementTripId, 'procurement trip', (id) =>
      client.procurementTrip.findFirst({ where: { id, tenantId }, select: { id: true } })
    ),
    checkOne(checks.workerId, 'worker', (id) =>
      client.worker.findFirst({ where: { id, tenantId }, select: { id: true } })
    ),
    checkOne(checks.purchaseId, 'purchase', (id) =>
      client.purchase.findFirst({ where: { id, tenantId }, select: { id: true } })
    ),
    checkOne(checks.saleId, 'sale', (id) =>
      client.sale.findFirst({ where: { id, tenantId }, select: { id: true } })
    ),
    checkOne(checks.expenseId, 'expense', (id) =>
      client.expense.findFirst({ where: { id, tenantId }, select: { id: true } })
    )
  )

  await Promise.all(tasks)
}
