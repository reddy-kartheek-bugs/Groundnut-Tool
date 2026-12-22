import { db } from '@/lib/db'
import { AlertCategory, AlertPriority } from '@prisma/client'
import {
  getCustomerFollowUps,
  getSupplierFollowUps,
  getExpenseFollowUps,
} from '@/modules/finance/follow-up-queries'
import { getTasks } from '@/modules/tasks/queries'
import { getStorageLocations } from '@/modules/inventory/queries'
import { sendPushToUser } from './push'

export interface AlertCandidate {
  category: AlertCategory
  priority: AlertPriority
  title: string
  message: string
  link: string
  entityType?: string
  entityId?: string
  eventKey: string
  adminOnly?: boolean
}

/**
 * Gathers all raw candidate business alerts for a specific tenant.
 * Strictly reuses existing follow-up queries, task queries, processing, and stock states.
 */
export async function detectAlertCandidates(tenantId: string): Promise<AlertCandidate[]> {
  const candidates: AlertCandidate[] = []
  const todayStr = new Date().toISOString().split('T')[0]

  // 1. CUSTOMER PAYMENT ALERTS (Authoritative follow-up query)
  try {
    const customerFollowUps = await getCustomerFollowUps({ tenantId })
    for (const cust of customerFollowUps) {
      if (cust.totalOutstanding <= 0) continue

      const amountFormatted = Math.round(cust.totalOutstanding).toLocaleString('en-IN')

      if (cust.dueDateStatus === 'OVERDUE') {
        const dateKey = cust.promisedPaymentDate || 'overdue'
        candidates.push({
          category: 'PAYMENT',
          priority: 'URGENT',
          title: 'Customer Payment Overdue',
          message: `${cust.name} has ₹${amountFormatted} overdue.`,
          link: '/money/to-receive',
          entityType: 'CUSTOMER',
          entityId: cust.customerId,
          eventKey: `payment_overdue:cust_${cust.customerId}:${dateKey}`,
          adminOnly: true,
        })
      } else if (cust.dueDateStatus === 'DUE_TODAY') {
        const dateKey = cust.promisedPaymentDate || todayStr
        candidates.push({
          category: 'PAYMENT',
          priority: 'IMPORTANT',
          title: 'Customer Payment Due Today',
          message: `${cust.name} has ₹${amountFormatted} due today.`,
          link: '/money/to-receive',
          entityType: 'CUSTOMER',
          entityId: cust.customerId,
          eventKey: `payment_due_today:cust_${cust.customerId}:${dateKey}`,
          adminOnly: true,
        })
      }
    }
  } catch (error) {
    console.error('[Alert Engine] Error checking customer payment follow-ups:', error)
  }

  // 2. SUPPLIER PAYMENT ALERTS (Authoritative follow-up query)
  try {
    const supplierFollowUps = await getSupplierFollowUps({ tenantId })
    for (const supp of supplierFollowUps) {
      if (supp.totalOutstanding <= 0) continue

      const amountFormatted = Math.round(supp.totalOutstanding).toLocaleString('en-IN')

      if (supp.dueDateStatus === 'OVERDUE') {
        const dateKey = supp.promisedPaymentDate || 'overdue'
        candidates.push({
          category: 'PAYMENT',
          priority: 'URGENT',
          title: 'Supplier Payment Overdue',
          message: `Payment of ₹${amountFormatted} to ${supp.name} is overdue.`,
          link: '/money/to-pay',
          entityType: 'SUPPLIER',
          entityId: supp.supplierId,
          eventKey: `payable_overdue:supp_${supp.supplierId}:${dateKey}`,
          adminOnly: true,
        })
      } else if (supp.dueDateStatus === 'DUE_TODAY') {
        const dateKey = supp.promisedPaymentDate || todayStr
        candidates.push({
          category: 'PAYMENT',
          priority: 'IMPORTANT',
          title: 'Supplier Payment Due Today',
          message: `Payment of ₹${amountFormatted} to ${supp.name} is due today.`,
          link: '/money/to-pay',
          entityType: 'SUPPLIER',
          entityId: supp.supplierId,
          eventKey: `payable_due_today:supp_${supp.supplierId}:${dateKey}`,
          adminOnly: true,
        })
      }
    }
  } catch (error) {
    console.error('[Alert Engine] Error checking supplier payment follow-ups:', error)
  }

  // 3. EXPENSE PAYMENT ALERTS (Authoritative follow-up query)
  // Per Rule 6: Expense incurred != paid. Alert strictly states the outstanding amount.
  try {
    const expenseFollowUps = await getExpenseFollowUps({ tenantId })
    for (const exp of expenseFollowUps) {
      if (exp.amountOutstanding <= 0) continue

      const amountFormatted = Math.round(exp.amountOutstanding).toLocaleString('en-IN')

      if (exp.dueDateStatus === 'OVERDUE') {
        const dateKey = exp.dueDate || 'overdue'
        candidates.push({
          category: 'PAYMENT',
          priority: 'URGENT',
          title: 'Expense Payment Overdue',
          message: `Expense "${exp.description}" has ₹${amountFormatted} outstanding overdue.`,
          link: '/expenses',
          entityType: 'EXPENSE',
          entityId: exp.id,
          eventKey: `expense_overdue:exp_${exp.id}:${dateKey}`,
          adminOnly: true,
        })
      } else if (exp.dueDateStatus === 'DUE_TODAY') {
        const dateKey = exp.dueDate || todayStr
        candidates.push({
          category: 'PAYMENT',
          priority: 'IMPORTANT',
          title: 'Expense Payment Due Today',
          message: `Expense "${exp.description}" has ₹${amountFormatted} outstanding due today.`,
          link: '/expenses',
          entityType: 'EXPENSE',
          entityId: exp.id,
          eventKey: `expense_due_today:exp_${exp.id}:${dateKey}`,
          adminOnly: true,
        })
      }
    }
  } catch (error) {
    console.error('[Alert Engine] Error checking expense follow-ups:', error)
  }

  // 4. TASK ALERTS (Authoritative tasks query)
  try {
    const tasks = await getTasks({ status: 'PENDING', tenantId })
    for (const task of tasks) {
      const taskDueDateStr = task.dueDate.toISOString().split('T')[0]

      if (task.isOverdue) {
        candidates.push({
          category: 'TASK',
          priority: 'URGENT',
          title: 'Task Overdue',
          message: `Task "${task.title}" is overdue.`,
          link: '/tasks',
          entityType: 'TASK',
          entityId: task.id,
          eventKey: `task_overdue:task_${task.id}:${taskDueDateStr}`,
          adminOnly: false,
        })
      } else if (task.isToday) {
        candidates.push({
          category: 'TASK',
          priority: 'IMPORTANT',
          title: 'Task Due Today',
          message: `Task "${task.title}" is due today.`,
          link: '/tasks',
          entityType: 'TASK',
          entityId: task.id,
          eventKey: `task_due_today:task_${task.id}:${taskDueDateStr}`,
          adminOnly: false,
        })
      }
    }
  } catch (error) {
    console.error('[Alert Engine] Error checking tasks:', error)
  }

  // 5. PROCESSING ALERTS (Authoritative processing runs scoped to tenant)
  try {
    const plannedRuns = await db.processing.findMany({
      where: {
        tenantId,
        status: { in: ['PLANNED', 'IN_PROGRESS'] },
      },
      select: {
        id: true,
        processingNumber: true,
        millType: true,
        status: true,
      },
      take: 20,
    })

    for (const run of plannedRuns) {
      if (run.status === 'PLANNED') {
        candidates.push({
          category: 'PROCESSING',
          priority: 'INFO',
          title: 'Processing Run Planned',
          message: `Processing run #${run.processingNumber} (${run.millType}) is scheduled.`,
          link: '/processing',
          entityType: 'PROCESSING',
          entityId: run.id,
          eventKey: `proc_planned:proc_${run.id}`,
          adminOnly: false,
        })
      }
    }
  } catch (error) {
    console.error('[Alert Engine] Error checking processing runs:', error)
  }

  // 6. STOCK ALERTS (Only if configured on Tenant per Rule 8)
  try {
    const tenantConfig = await db.tenant.findUnique({
      where: { id: tenantId },
      select: { lowStockThresholdBags: true },
    })

    const thresholdBags = tenantConfig?.lowStockThresholdBags ?? 0
    if (thresholdBags > 0) {
      const locations = await getStorageLocations(tenantId)

      for (const loc of locations) {
        const totalBags = (loc.rawBags || 0) + (loc.processedBags || 0)
        if (totalBags < thresholdBags) {
          candidates.push({
            category: 'STOCK',
            priority: 'IMPORTANT',
            title: 'Low Stock Alert',
            message: `Location "${loc.name}" has ${totalBags.toFixed(1)} bags, below configured threshold of ${thresholdBags} bags.`,
            link: '/stock',
            entityType: 'STORAGE_LOCATION',
            entityId: loc.id,
            eventKey: `stock_low:loc_${loc.id}:${todayStr}`,
            adminOnly: false,
          })
        }
      }
    }
  } catch (error) {
    console.error('[Alert Engine] Error checking stock threshold:', error)
  }

  return candidates
}

/**
 * Synchronizes alerts for a specific user:
 * - Filters candidates by user role (ADMIN vs DATA_ENTRY)
 * - Checks user notification preferences
 * - Deduplicates using @@unique([userId, eventKey])
 * - Sends Web Push if preference allows
 */
export async function syncUserAlerts(
  userId: string,
  precalculatedCandidates?: AlertCandidate[],
  overrideTenantId?: string
): Promise<{ created: number; skipped: number }> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isActive: true },
  })

  if (!user || !user.isActive) {
    return { created: 0, skipped: 0 }
  }

  const member = await db.tenantMember.findFirst({
    where: {
      userId,
      status: 'ACTIVE',
      ...(overrideTenantId ? { tenantId: overrideTenantId } : {}),
      tenant: { status: 'ACTIVE' },
    },
    select: { tenantId: true, role: true },
  })

  if (!member) {
    return { created: 0, skipped: 0 }
  }

  const pref = await db.notificationPreference.findUnique({
    where: { userId },
  })

  // Defaults if no custom preference row exists yet
  const paymentsEnabled = pref ? pref.paymentsEnabled : true
  const tasksEnabled = pref ? pref.tasksEnabled : true
  const stockEnabled = pref ? pref.stockEnabled : true
  const processingEnabled = pref ? pref.processingEnabled : true
  const businessEnabled = pref ? pref.businessEnabled : true
  const pushEnabled = pref ? pref.pushEnabled : true

  const candidates =
    precalculatedCandidates ?? (await detectAlertCandidates(member.tenantId))

  let created = 0
  let skipped = 0

  for (const candidate of candidates) {
    // 1. Role Authorization check using authoritative tenant membership role
    if (candidate.adminOnly && member.role !== 'ADMIN') {
      skipped++
      continue
    }

    // 2. User Category Preference check
    if (candidate.category === 'PAYMENT' && !paymentsEnabled) {
      skipped++
      continue
    }
    if (candidate.category === 'TASK' && !tasksEnabled) {
      skipped++
      continue
    }
    if (candidate.category === 'STOCK' && !stockEnabled) {
      skipped++
      continue
    }
    if (candidate.category === 'PROCESSING' && !processingEnabled) {
      skipped++
      continue
    }
    if (candidate.category === 'BUSINESS' && !businessEnabled) {
      skipped++
      continue
    }

    // 3. Deduplication check
    const existing = await db.businessAlert.findUnique({
      where: {
        userId_eventKey: {
          userId,
          eventKey: candidate.eventKey,
        },
      },
    })

    if (existing) {
      skipped++
      continue
    }

    // 4. Create new BusinessAlert
    try {
      await db.businessAlert.create({
        data: {
          tenantId: member.tenantId,
          userId,
          category: candidate.category,
          priority: candidate.priority,
          title: candidate.title,
          message: candidate.message,
          link: candidate.link,
          entityType: candidate.entityType ?? null,
          entityId: candidate.entityId ?? null,
          eventKey: candidate.eventKey,
        },
      })
      created++

      // 5. Send push notification if enabled
      if (pushEnabled) {
        sendPushToUser(userId, {
          title: candidate.title,
          body: candidate.message,
          url: candidate.link,
          eventKey: candidate.eventKey,
          priority: candidate.priority,
        }).catch((err) => {
          console.warn(`[Alert Engine] Failed to dispatch push for user ${userId}:`, err)
        })
      }
    } catch (err: unknown) {
      const dbErr = err as { code?: string }
      if (dbErr?.code === 'P2002') {
        // Unique constraint race condition handled safely
        skipped++
      } else {
        console.error('[Alert Engine] Error creating business alert:', err)
      }
    }
  }

  return { created, skipped }
}

/**
 * System-wide alert synchronization strictly isolated per active tenant.
 * Evaluates candidates once per tenant and dispatches only to that tenant's active members.
 */
export async function syncAllAlerts(): Promise<{
  tenantsProcessed: number
  usersProcessed: number
  alertsCreated: number
}> {
  const tenants = await db.tenant.findMany({
    where: { status: 'ACTIVE' },
    select: {
      id: true,
      members: {
        where: {
          status: 'ACTIVE',
          user: { isActive: true },
        },
        select: { userId: true },
      },
    },
  })

  let usersProcessed = 0
  let totalCreated = 0

  for (const tenant of tenants) {
    if (tenant.members.length === 0) continue

    const candidates = await detectAlertCandidates(tenant.id)
    for (const m of tenant.members) {
      usersProcessed++
      const res = await syncUserAlerts(m.userId, candidates, tenant.id)
      totalCreated += res.created
    }
  }

  return {
    tenantsProcessed: tenants.length,
    usersProcessed,
    alertsCreated: totalCreated,
  }
}
