import { db } from '@/lib/db'
import { getTenantContext, requireTenantAdmin } from '@/lib/tenant'
import { Priority, Prisma, TaskStatus, TaskType } from '@prisma/client'

export interface TaskItem {
  id: string
  title: string
  description: string | null
  taskType: string
  dueDate: Date
  priority: string
  status: string
  notes: string | null
  isOverdue: boolean
  isToday: boolean
  createdAt: Date
  updatedAt: Date
  relatedContact: {
    id: string
    name: string
    phone: string | null
    contactType: string
  } | null
  relatedPurchase: {
    id: string
    purchaseNumber: string
    totalAmount: number
    amountDue: number
  } | null
  relatedSale: {
    id: string
    saleNumber: string
    totalAmount: number
    amountDue: number
    deductedAmount: number
    hasReturns: boolean
  } | null
  relatedExpense?: {
    id: string
    description: string
    amount: number
    amountDue: number
  } | null
}

export type PendingTaskItem = TaskItem

export async function getTasks(options?: {
  view?: 'TODAY' | 'OVERDUE' | 'UPCOMING' | 'ALL' | 'DONE'
  type?: string
  priority?: string
  status?: string
  search?: string
  limit?: number
  tenantId?: string
}): Promise<TaskItem[]> {
  const tenantId = options?.tenantId || (await getTenantContext()).tenantId
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  const where: Prisma.TaskWhereInput = {
    tenantId,
  }

  // View-based filtering
  if (options?.view === 'TODAY') {
    where.dueDate = { gte: startOfToday, lte: endOfToday }
    where.status = { not: 'DONE' }
  } else if (options?.view === 'OVERDUE') {
    where.dueDate = { lt: startOfToday }
    where.status = { not: 'DONE' }
  } else if (options?.view === 'UPCOMING') {
    where.dueDate = { gt: endOfToday }
    where.status = { not: 'DONE' }
  } else if (options?.view === 'DONE') {
    where.status = 'DONE'
  }

  // Explicit type filtering
  if (options?.type && options.type !== 'ALL') {
    where.taskType = options.type as TaskType
  }

  // Explicit priority filtering
  if (options?.priority && options.priority !== 'ALL') {
    where.priority = options.priority as Priority
  }

  // Explicit status filtering (if provided and view not overriding)
  if (options?.status && options.status !== 'ALL' && !options?.view) {
    where.status = options.status as TaskStatus
  }

  // Search filtering
  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    where.OR = [
      { title: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { notes: { contains: term, mode: 'insensitive' } },
      { relatedContact: { name: { contains: term, mode: 'insensitive' } } },
    ]
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const taskModel = (db as any).task
  const tasks = await taskModel.findMany({
    where,
    include: {
      relatedContact: { select: { id: true, name: true, phone: true, contactType: true } },
      relatedPurchase: { select: { id: true, purchaseNumber: true, totalAmount: true, amountDue: true } },
      relatedExpense: { select: { id: true, description: true, amount: true, amountDue: true } },
      relatedSale: {
        select: {
          id: true,
          saleNumber: true,
          totalAmount: true,
          amountDue: true,
          returns: {
            select: {
              deductedAmount: true,
            },
          },
        },
      },
    },
    orderBy: [
      { status: 'asc' },
      { dueDate: 'asc' },
      { createdAt: 'desc' },
    ],
    take: options?.limit,
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return tasks.map((t: any): TaskItem => {
    const d = new Date(t.dueDate)
    const isOverdue = d < startOfToday && t.status !== 'DONE'
    const isToday = d >= startOfToday && d <= endOfToday

    return {
      id: t.id,
      title: t.title,
      description: t.description,
      taskType: t.taskType,
      dueDate: d,
      priority: t.priority,
      status: t.status,
      notes: t.notes,
      isOverdue,
      isToday,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
      relatedContact: t.relatedContact || null,
      relatedExpense: t.relatedExpense
        ? {
            id: t.relatedExpense.id,
            description: t.relatedExpense.description,
            amount: Number(t.relatedExpense.amount),
            amountDue: Number(t.relatedExpense.amountDue),
          }
        : null,
      relatedPurchase: t.relatedPurchase
        ? {
            id: t.relatedPurchase.id,
            purchaseNumber: t.relatedPurchase.purchaseNumber,
            totalAmount: Number(t.relatedPurchase.totalAmount),
            amountDue: Number(t.relatedPurchase.amountDue),
          }
        : null,
      relatedSale: t.relatedSale
        ? (() => {
            const deducted = (t.relatedSale.returns || []).reduce(
              (sum: number, r: { deductedAmount?: unknown }) => sum + Number(r.deductedAmount || 0),
              0
            )
            return {
              id: t.relatedSale.id,
              saleNumber: t.relatedSale.saleNumber,
              totalAmount: Number(t.relatedSale.totalAmount),
              amountDue: Number(t.relatedSale.amountDue),
              deductedAmount: deducted,
              hasReturns: deducted > 0,
            }
          })()
        : null,
    }
  })
}

export async function getPendingTasks(limit = 5): Promise<PendingTaskItem[]> {
  return getTasks({
    status: 'ALL',
    limit,
  }).then((tasks) =>
    tasks
      .filter((t) => t.status !== 'DONE')
      .slice(0, limit)
  )
}

export async function getTaskById(id: string): Promise<TaskItem | null> {
  const context = await getTenantContext()
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const taskModel = (db as any).task
  const t = await taskModel.findFirst({
    where: { id, tenantId: context.tenantId },
    include: {
      relatedContact: { select: { id: true, name: true, phone: true, contactType: true } },
      relatedPurchase: { select: { id: true, purchaseNumber: true, totalAmount: true, amountDue: true } },
      relatedExpense: { select: { id: true, description: true, amount: true, amountDue: true } },
      relatedSale: {
        select: {
          id: true,
          saleNumber: true,
          totalAmount: true,
          amountDue: true,
          returns: {
            select: {
              deductedAmount: true,
            },
          },
        },
      },
    },
  })

  if (!t) return null

  const d = new Date(t.dueDate)
  const isOverdue = d < startOfToday && t.status !== 'DONE'
  const isToday = d >= startOfToday && d <= endOfToday

  return {
    id: t.id,
    title: t.title,
    description: t.description,
    taskType: t.taskType,
    dueDate: d,
    priority: t.priority,
    status: t.status,
    notes: t.notes,
    isOverdue,
    isToday,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    relatedContact: t.relatedContact || null,
    relatedExpense: t.relatedExpense
      ? {
          id: t.relatedExpense.id,
          description: t.relatedExpense.description,
          amount: Number(t.relatedExpense.amount),
          amountDue: Number(t.relatedExpense.amountDue),
        }
      : null,
    relatedPurchase: t.relatedPurchase
      ? {
          id: t.relatedPurchase.id,
          purchaseNumber: t.relatedPurchase.purchaseNumber,
          totalAmount: Number(t.relatedPurchase.totalAmount),
          amountDue: Number(t.relatedPurchase.amountDue),
        }
      : null,
    relatedSale: t.relatedSale
      ? (() => {
          const deducted = (t.relatedSale.returns || []).reduce(
            (sum: number, r: { deductedAmount?: unknown }) => sum + Number(r.deductedAmount || 0),
            0
          )
          return {
            id: t.relatedSale.id,
            saleNumber: t.relatedSale.saleNumber,
            totalAmount: Number(t.relatedSale.totalAmount),
            amountDue: Number(t.relatedSale.amountDue),
            deductedAmount: deducted,
            hasReturns: deducted > 0,
          }
        })()
      : null,
  }
}

export async function getTaskCounts() {
  const context = await getTenantContext()
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  const allTasks = await db.task.findMany({
    where: { tenantId: context.tenantId },
    select: {
      status: true,
      dueDate: true,
    },
  })

  let today = 0
  let overdue = 0
  let upcoming = 0
  let inProgress = 0
  let done = 0

  for (const t of allTasks) {
    if (t.status === 'DONE') {
      done++
    } else {
      if (t.dueDate >= startOfToday && t.dueDate <= endOfToday) {
        today++
      } else if (t.dueDate < startOfToday) {
        overdue++
      } else if (t.dueDate > endOfToday) {
        upcoming++
      }
    }
    if (t.status === 'IN_PROGRESS') {
      inProgress++
    }
  }

  return {
    today,
    overdue,
    upcoming,
    inProgress,
    done,
    total: allTasks.length,
    totalActive: today + overdue + upcoming,
  }
}

export interface TodayOperationsSummary {
  purchasesToday: {
    id: string
    purchaseNumber: string
    supplierName: string
    variety: string
    totalWeightKg: number
    equivalentBags: number
    totalAmount: number
    amountDue: number
  }[]
  processingToday: {
    id: string
    processingNumber: string
    status: string
    millType: string
    inputQuantityKg: number
    inputEquivalentBags: number
    outputBags: number
  }[]
  salesToday: {
    id: string
    saleNumber: string
    customerName: string
    totalAmount: number
    amountDue: number
    totalWeightKg: number
  }[]
  operationalTasks: TaskItem[]
}

export async function getDashboardOperations(targetDate?: Date): Promise<TodayOperationsSummary> {
  const context = await requireTenantAdmin()
  const ref = targetDate ? new Date(targetDate) : new Date()
  const startOfDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 0, 0, 0, 0)
  const endOfDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 23, 59, 59, 999)

  const [purchases, processingRuns, sales, operationalTasks] = await Promise.all([
    db.purchase.findMany({
      where: {
        tenantId: context.tenantId,
        purchaseDate: { gte: startOfDay, lte: endOfDay },
      },
      include: { supplier: { select: { name: true } } },
      orderBy: { purchaseDate: 'desc' },
      take: 5,
    }),
    db.processing.findMany({
      where: {
        tenantId: context.tenantId,
        OR: [
          { processingDate: { gte: startOfDay, lte: endOfDay } },
          { status: 'IN_PROGRESS' },
        ],
      },
      include: { outputs: true },
      orderBy: { processingDate: 'desc' },
      take: 5,
    }),
    db.sale.findMany({
      where: {
        tenantId: context.tenantId,
        saleDate: { gte: startOfDay, lte: endOfDay },
      },
      include: {
        customer: { select: { name: true } },
        items: { select: { quantityKg: true } },
        returns: { select: { quantityKg: true } },
      },
      orderBy: { saleDate: 'desc' },
      take: 5,
    }),
    getTasks({
      view: 'TODAY',
      limit: 10,
    }).then((tasks) =>
      tasks.filter((t) =>
        ['PROCUREMENT', 'PROCESSING', 'DELIVERY'].includes(t.taskType)
      )
    ),
  ])

  return {
    purchasesToday: purchases.map((p) => ({
      id: p.id,
      purchaseNumber: p.purchaseNumber,
      supplierName: p.supplier.name,
      variety: p.variety,
      totalWeightKg: Number(p.totalWeightKg),
      equivalentBags: Number(p.equivalentBags),
      totalAmount: Number(p.totalAmount),
      amountDue: Number(p.amountDue),
    })),
    processingToday: processingRuns.map((r) => {
      let outputBags = 0
      r.outputs.forEach((o) => {
        outputBags += Number(o.equivalentBags)
      })
      return {
        id: r.id,
        processingNumber: r.processingNumber,
        status: r.status,
        millType: r.millType,
        inputQuantityKg: Number(r.inputQuantityKg),
        inputEquivalentBags: Number(r.inputEquivalentBags),
        outputBags: Math.round(outputBags * 100) / 100,
      }
    }),
    salesToday: sales.map((s) => {
      let totalWeightKg = 0
      s.items.forEach((i) => {
        totalWeightKg += Number(i.quantityKg)
      })
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const returnedKg = (s.returns || []).reduce((sum: number, ret: any) => sum + Number(ret.quantityKg || 0), 0)
      const netWeightKg = Math.max(0, totalWeightKg - returnedKg)
      return {
        id: s.id,
        saleNumber: s.saleNumber,
        customerName: s.customer.name,
        totalAmount: Number(s.totalAmount),
        amountDue: Number(s.amountDue),
        totalWeightKg: Math.round(netWeightKg * 1000) / 1000,
      }
    }),
    operationalTasks,
  }
}

export interface ActivityFeedItem {
  id: string
  type: 'PURCHASE' | 'SALE' | 'PAYMENT_RECEIVED' | 'PAYMENT_MADE' | 'PROCESSING'
  title: string
  subtitle: string
  amount?: number | null
  timestamp: Date
  link: string
}

interface ActivityPurchase {
  id: string
  purchaseNumber: string
  supplier: { name: string }
  totalWeightKg: unknown
  variety: string
  totalAmount: unknown
  createdAt: Date
}

interface ActivitySale {
  id: string
  saleNumber: string
  customer: { name: string }
  totalAmount: unknown
  createdAt: Date
}

interface ActivitySalePayment {
  id: string
  saleId: string
  amount: unknown
  paymentMethod: string
  createdAt: Date
  sale: { customer: { name: string } }
}

interface ActivityPurchasePayment {
  id: string
  purchaseId: string
  amount: unknown
  paymentMethod: string
  createdAt: Date
  purchase: { supplier: { name: string } }
}

interface ActivityProcessing {
  id: string
  processingNumber: string
  millType: string
  inputQuantityKg: unknown
  processingCost?: unknown
  createdAt: Date
}

interface ActivityExpensePayment {
  id: string
  amount: unknown
  createdAt: Date
  expense?: { category: string; description: string } | null
}

export async function getRecentActivity(limit = 6): Promise<ActivityFeedItem[]> {
  const context = await requireTenantAdmin()
  const [purchases, sales, salePayments, purchasePayments, processings, expensePayments] = await Promise.all([
    db.purchase.findMany({
      where: { tenantId: context.tenantId },
      include: { supplier: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }) as Promise<ActivityPurchase[]>,
    db.sale.findMany({
      where: { tenantId: context.tenantId },
      include: { customer: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }) as Promise<ActivitySale[]>,
    db.salePayment.findMany({
      where: { tenantId: context.tenantId },
      include: { sale: { include: { customer: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }) as Promise<ActivitySalePayment[]>,
    db.purchasePayment.findMany({
      where: { tenantId: context.tenantId },
      include: { purchase: { include: { supplier: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }) as Promise<ActivityPurchasePayment[]>,
    db.processing.findMany({
      where: { tenantId: context.tenantId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }) as Promise<ActivityProcessing[]>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (((db as any).expensePayment || (db as any).ExpensePayment)?.findMany({
      where: { tenantId: context.tenantId },
      include: { expense: { select: { category: true, description: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }) || Promise.resolve([])) as Promise<ActivityExpensePayment[]>,
  ])

  const feed: ActivityFeedItem[] = []

  purchases.forEach((p: ActivityPurchase) => {
    feed.push({
      id: `p-${p.id}`,
      type: 'PURCHASE',
      title: `Purchase ${p.purchaseNumber}`,
      subtitle: `From ${p.supplier.name} (${Number(p.totalWeightKg)} kg ${p.variety})`,
      amount: Number(p.totalAmount),
      timestamp: p.createdAt,
      link: `/purchases/${p.id}`,
    })
  })

  sales.forEach((s: ActivitySale) => {
    feed.push({
      id: `s-${s.id}`,
      type: 'SALE',
      title: `Sale ${s.saleNumber}`,
      subtitle: `To ${s.customer.name}`,
      amount: Number(s.totalAmount),
      timestamp: s.createdAt,
      link: `/sales/${s.id}`,
    })
  })

  salePayments.forEach((sp: ActivitySalePayment) => {
    feed.push({
      id: `sp-${sp.id}`,
      type: 'PAYMENT_RECEIVED',
      title: `Received ₹${Number(sp.amount).toLocaleString('en-IN')}`,
      subtitle: `From ${sp.sale.customer.name} via ${sp.paymentMethod}`,
      amount: Number(sp.amount),
      timestamp: sp.createdAt,
      link: `/sales/${sp.saleId}`,
    })
  })

  purchasePayments.forEach((pp: ActivityPurchasePayment) => {
    feed.push({
      id: `pp-${pp.id}`,
      type: 'PAYMENT_MADE',
      title: `Paid ₹${Number(pp.amount).toLocaleString('en-IN')}`,
      subtitle: `To ${pp.purchase.supplier.name} via ${pp.paymentMethod}`,
      amount: Number(pp.amount),
      timestamp: pp.createdAt,
      link: `/purchases/${pp.purchaseId}`,
    })
  })

  processings.forEach((pr: ActivityProcessing) => {
    feed.push({
      id: `pr-${pr.id}`,
      type: 'PROCESSING',
      title: `Processing Run ${pr.processingNumber}`,
      subtitle: `${pr.millType.replace(/_/g, ' ')} (${Number(pr.inputQuantityKg)} kg)`,
      amount: pr.processingCost ? Number(pr.processingCost) : null,
      timestamp: pr.createdAt,
      link: `/processing`,
    })
  })

  ;(expensePayments || []).forEach((ep: ActivityExpensePayment) => {
    feed.push({
      id: `ep-${ep.id}`,
      type: 'PAYMENT_MADE',
      title: `Paid ₹${Number(ep.amount).toLocaleString('en-IN')}`,
      subtitle: ep.expense ? `${ep.expense.category.replace(/_/g, ' ')}: ${ep.expense.description}` : 'Expense payment',
      amount: Number(ep.amount),
      timestamp: ep.createdAt,
      link: `/expenses`,
    })
  })

  feed.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  return feed.slice(0, limit)
}
