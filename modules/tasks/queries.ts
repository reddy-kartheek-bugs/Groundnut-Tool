import { db } from '@/lib/db'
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
}): Promise<TaskItem[]> {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  const where: Prisma.TaskWhereInput = {}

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

  const tasks = await db.task.findMany({
    where,
    include: {
      relatedContact: { select: { id: true, name: true, phone: true, contactType: true } },
      relatedPurchase: { select: { id: true, purchaseNumber: true, totalAmount: true, amountDue: true } },
      relatedSale: { select: { id: true, saleNumber: true, totalAmount: true, amountDue: true } },
    },
    orderBy: [
      { status: 'asc' },
      { dueDate: 'asc' },
      { createdAt: 'desc' },
    ],
    take: options?.limit,
  })

  return tasks.map((t): TaskItem => {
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
      relatedPurchase: t.relatedPurchase
        ? {
            id: t.relatedPurchase.id,
            purchaseNumber: t.relatedPurchase.purchaseNumber,
            totalAmount: Number(t.relatedPurchase.totalAmount),
            amountDue: Number(t.relatedPurchase.amountDue),
          }
        : null,
      relatedSale: t.relatedSale
        ? {
            id: t.relatedSale.id,
            saleNumber: t.relatedSale.saleNumber,
            totalAmount: Number(t.relatedSale.totalAmount),
            amountDue: Number(t.relatedSale.amountDue),
          }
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
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  const t = await db.task.findUnique({
    where: { id },
    include: {
      relatedContact: { select: { id: true, name: true, phone: true, contactType: true } },
      relatedPurchase: { select: { id: true, purchaseNumber: true, totalAmount: true, amountDue: true } },
      relatedSale: { select: { id: true, saleNumber: true, totalAmount: true, amountDue: true } },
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
    relatedPurchase: t.relatedPurchase
      ? {
          id: t.relatedPurchase.id,
          purchaseNumber: t.relatedPurchase.purchaseNumber,
          totalAmount: Number(t.relatedPurchase.totalAmount),
          amountDue: Number(t.relatedPurchase.amountDue),
        }
      : null,
    relatedSale: t.relatedSale
      ? {
          id: t.relatedSale.id,
          saleNumber: t.relatedSale.saleNumber,
          totalAmount: Number(t.relatedSale.totalAmount),
          amountDue: Number(t.relatedSale.amountDue),
        }
      : null,
  }
}

export async function getTaskCounts() {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  const [today, overdue, upcoming, inProgress, done, total] = await Promise.all([
    db.task.count({
      where: {
        dueDate: { gte: startOfToday, lte: endOfToday },
        status: { not: 'DONE' },
      },
    }),
    db.task.count({
      where: {
        dueDate: { lt: startOfToday },
        status: { not: 'DONE' },
      },
    }),
    db.task.count({
      where: {
        dueDate: { gt: endOfToday },
        status: { not: 'DONE' },
      },
    }),
    db.task.count({
      where: { status: 'IN_PROGRESS' },
    }),
    db.task.count({
      where: { status: 'DONE' },
    }),
    db.task.count(),
  ])

  return {
    today,
    overdue,
    upcoming,
    inProgress,
    done,
    total,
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
  const ref = targetDate ? new Date(targetDate) : new Date()
  const startOfDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 0, 0, 0, 0)
  const endOfDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 23, 59, 59, 999)

  const [purchases, processingRuns, sales, operationalTasks] = await Promise.all([
    db.purchase.findMany({
      where: { purchaseDate: { gte: startOfDay, lte: endOfDay } },
      include: { supplier: { select: { name: true } } },
      orderBy: { purchaseDate: 'desc' },
      take: 5,
    }),
    db.processing.findMany({
      where: {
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
      where: { saleDate: { gte: startOfDay, lte: endOfDay } },
      include: {
        customer: { select: { name: true } },
        items: { select: { quantityKg: true } },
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
      return {
        id: s.id,
        saleNumber: s.saleNumber,
        customerName: s.customer.name,
        totalAmount: Number(s.totalAmount),
        amountDue: Number(s.amountDue),
        totalWeightKg: Math.round(totalWeightKg * 1000) / 1000,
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

export async function getRecentActivity(limit = 6): Promise<ActivityFeedItem[]> {
  const [purchases, sales, salePayments, purchasePayments, processings] = await Promise.all([
    db.purchase.findMany({
      include: { supplier: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    db.sale.findMany({
      include: { customer: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    db.salePayment.findMany({
      include: { sale: { include: { customer: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    db.purchasePayment.findMany({
      include: { purchase: { include: { supplier: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    db.processing.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
  ])

  const feed: ActivityFeedItem[] = []

  purchases.forEach((p) => {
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

  sales.forEach((s) => {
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

  salePayments.forEach((sp) => {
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

  purchasePayments.forEach((pp) => {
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

  processings.forEach((pr) => {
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

  feed.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  return feed.slice(0, limit)
}
