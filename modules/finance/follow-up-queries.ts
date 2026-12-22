import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import {
  calculateDueDateStatus,
  calculateFollowUpStatus,
  DEFAULT_DUE_SOON_DAYS,
  DueDateStatus,
  FollowUpStatus,
} from './follow-up-rules'

export interface CustomerFollowUpItem {
  id: string // contact id
  customerId: string
  name: string
  phone: string | null
  location: string | null
  contactType: string
  totalOutstanding: number
  totalSalesAmount: number
  totalReceived: number
  unpaidSalesCount: number
  // Oldest outstanding sale
  oldestSaleId: string | null
  oldestSaleNumber: string | null
  oldestSaleDate: string | null
  oldestSaleAmountDue: number | null
  // Promised Payment Date & Due Status
  promisedPaymentDate: string | null
  dueDateStatus: DueDateStatus
  // Next Follow-up Date & Follow-up Status
  nextFollowUpDate: string | null
  followUpStatus: FollowUpStatus
  // Last payment
  lastPaymentDate: string | null
  lastPaymentAmount: number | null
  lastPaymentMethod: string | null
  // Related active task
  activeTaskId: string | null
  activeTaskTitle: string | null
  activeTaskDueDate: string | null
  activeTaskStatus: string | null
  // Detailed sales list for expansion
  sales: {
    id: string
    saleNumber: string
    saleDate: string
    totalAmount: number
    amountPaid: number
    amountDue: number
    paymentStatus: string
    promisedPaymentDate: string | null
    nextFollowUpDate: string | null
  }[]
}

export interface SupplierFollowUpItem {
  id: string // contact id
  supplierId: string
  name: string
  phone: string | null
  location: string | null
  contactType: string
  totalOutstanding: number
  totalPurchasedAmount: number
  totalPaid: number
  unpaidPurchasesCount: number
  // Oldest outstanding purchase
  oldestPurchaseId: string | null
  oldestPurchaseNumber: string | null
  oldestPurchaseDate: string | null
  oldestPurchaseAmountDue: number | null
  // Promised Payment Date & Due Status
  promisedPaymentDate: string | null
  dueDateStatus: DueDateStatus
  // Next Follow-up Date & Follow-up Status
  nextFollowUpDate: string | null
  followUpStatus: FollowUpStatus
  // Last payment
  lastPaymentDate: string | null
  lastPaymentAmount: number | null
  lastPaymentMethod: string | null
  // Related active task
  activeTaskId: string | null
  activeTaskTitle: string | null
  activeTaskDueDate: string | null
  activeTaskStatus: string | null
  // Detailed purchases list for expansion
  purchases: {
    id: string
    purchaseNumber: string
    purchaseDate: string
    totalAmount: number
    amountPaid: number
    amountDue: number
    paymentStatus: string
    promisedPaymentDate: string | null
    nextFollowUpDate: string | null
  }[]
}

export interface ExpenseFollowUpItem {
  id: string
  description: string
  category: string
  amountIncurred: number
  amountPaid: number
  amountOutstanding: number
  expenseDate: string
  dueDate: string | null
  dueDateStatus: DueDateStatus
  nextFollowUpDate: string | null
  followUpStatus: FollowUpStatus
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID'
  paymentMethod: string
  notes: string | null
  procurementTripId: string | null
  paymentsCount: number
  payments: {
    id: string
    paymentDate: string
    amount: number
    paymentMethod: string
    reference: string | null
    notes: string | null
  }[]
  activeTaskId: string | null
  activeTaskTitle: string | null
  activeTaskDueDate: string | null
}

export interface PaymentFollowUpSummary {
  toReceive: {
    totalOutstanding: number
    totalCustomers: number
    overdueCount: number
    dueTodayCount: number
    dueSoonCount: number
    noDueDateCount: number
    upcomingCount: number
  }
  toPay: {
    totalSupplierOutstanding: number
    totalSuppliers: number
    overdueCount: number
    dueTodayCount: number
    dueSoonCount: number
    noDueDateCount: number
    upcomingCount: number
  }
  expenses: {
    totalOutstanding: number
    count: number
    overdueCount: number
    dueTodayCount: number
    dueSoonCount: number
    noDueDateCount: number
    upcomingCount: number
  }
  followUpTasks: {
    overdueCount: number
    todayCount: number
    upcomingCount: number
    totalPending: number
  }
}

/**
 * Retrieves all customers with outstanding sales, along with promised dates,
 * follow-up dates, last payments, and active tasks.
 */
export async function getCustomerFollowUps(options?: {
  search?: string
  dueStatus?: DueDateStatus | 'ALL'
  dueSoonDays?: number
  tenantId?: string
}): Promise<CustomerFollowUpItem[]> {
  const tenantId = options?.tenantId || (await getTenantContext()).tenantId
  const dueSoonDays = options?.dueSoonDays ?? DEFAULT_DUE_SOON_DAYS

  // Fetch all customers that have sales
  const customers = await db.contact.findMany({
    where: {
      tenantId,
      sales: {
        some: {},
      },
      ...(options?.search && options.search.trim() !== ''
        ? {
            OR: [
              { name: { contains: options.search.trim(), mode: 'insensitive' } },
              { phone: { contains: options.search.trim(), mode: 'insensitive' } },
              { location: { contains: options.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      sales: {
        include: {
          payments: {
            orderBy: { paymentDate: 'desc' },
          },
          tasks: {
            where: { status: { in: ['PENDING', 'IN_PROGRESS'] } },
            orderBy: { dueDate: 'asc' },
          },
        },
        orderBy: { saleDate: 'asc' },
      },
      tasks: {
        where: {
          status: { in: ['PENDING', 'IN_PROGRESS'] },
          taskType: { in: ['COLLECT_PAYMENT', 'OTHER'] },
        },
        orderBy: { dueDate: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  })

  const results: CustomerFollowUpItem[] = []

  for (const c of customers) {
    let totalSalesAmount = 0
    let totalReceived = 0
    let totalOutstanding = 0
    let unpaidSalesCount = 0

    let oldestSaleId: string | null = null
    let oldestSaleNumber: string | null = null
    let oldestSaleDate: string | null = null
    let oldestSaleAmountDue: number | null = null

    // Determine promised payment date: contact-level first, then oldest unpaid sale
    let promisedPaymentDate: string | null = c.promisedPaymentDate
      ? c.promisedPaymentDate.toISOString()
      : null

    let nextFollowUpDate: string | null = c.nextFollowUpDate
      ? c.nextFollowUpDate.toISOString()
      : null

    // Collect all payments across all sales to find last payment
    const allPayments: {
      paymentDate: Date
      amount: number
      paymentMethod: string
    }[] = []

    const salesList = c.sales.map((s) => {
      const tot = Number(s.totalAmount)
      const paid = Number(s.amountPaid)
      const due = Number(s.amountDue)

      totalSalesAmount += tot
      totalReceived += paid
      totalOutstanding += due

      if (due > 0) {
        unpaidSalesCount++
        if (!oldestSaleId) {
          oldestSaleId = s.id
          oldestSaleNumber = s.saleNumber
          oldestSaleDate = s.saleDate.toISOString()
          oldestSaleAmountDue = due
        }
        if (!promisedPaymentDate && s.promisedPaymentDate) {
          promisedPaymentDate = s.promisedPaymentDate.toISOString()
        }
        if (!nextFollowUpDate && s.nextFollowUpDate) {
          nextFollowUpDate = s.nextFollowUpDate.toISOString()
        }
      }

      for (const p of s.payments) {
        allPayments.push({
          paymentDate: p.paymentDate,
          amount: Number(p.amount),
          paymentMethod: p.paymentMethod,
        })
      }

      return {
        id: s.id,
        saleNumber: s.saleNumber,
        saleDate: s.saleDate.toISOString(),
        totalAmount: tot,
        amountPaid: paid,
        amountDue: due,
        paymentStatus: s.paymentStatus,
        promisedPaymentDate: s.promisedPaymentDate ? s.promisedPaymentDate.toISOString() : null,
        nextFollowUpDate: s.nextFollowUpDate ? s.nextFollowUpDate.toISOString() : null,
      }
    })

    // Only include customers with outstanding balances
    if (Math.round(totalOutstanding * 100) / 100 <= 0) {
      continue
    }

    // Sort payments descending
    allPayments.sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime())
    const lastPay = allPayments.length > 0 ? allPayments[0] : null

    // Find active task
    const contactTask = c.tasks.length > 0 ? c.tasks[0] : null
    let saleTask: (typeof c.sales)[0]['tasks'][0] | null = null
    for (const s of c.sales) {
      if (s.tasks.length > 0) {
        saleTask = s.tasks[0]
        break
      }
    }
    const activeTask = contactTask || saleTask

    const dueDateStatus = calculateDueDateStatus(promisedPaymentDate, dueSoonDays)
    const followUpStatus = calculateFollowUpStatus(nextFollowUpDate)

    if (options?.dueStatus && options.dueStatus !== 'ALL') {
      if (dueDateStatus !== options.dueStatus) {
        continue
      }
    }

    results.push({
      id: c.id,
      customerId: c.id,
      name: c.name,
      phone: c.phone,
      location: c.location,
      contactType: c.contactType,
      totalOutstanding: Math.round(totalOutstanding * 100) / 100,
      totalSalesAmount: Math.round(totalSalesAmount * 100) / 100,
      totalReceived: Math.round(totalReceived * 100) / 100,
      unpaidSalesCount,
      oldestSaleId,
      oldestSaleNumber,
      oldestSaleDate,
      oldestSaleAmountDue: oldestSaleAmountDue ? Math.round(oldestSaleAmountDue * 100) / 100 : null,
      promisedPaymentDate,
      dueDateStatus,
      nextFollowUpDate,
      followUpStatus,
      lastPaymentDate: lastPay ? lastPay.paymentDate.toISOString() : null,
      lastPaymentAmount: lastPay ? Math.round(lastPay.amount * 100) / 100 : null,
      lastPaymentMethod: lastPay ? lastPay.paymentMethod : null,
      activeTaskId: activeTask ? activeTask.id : null,
      activeTaskTitle: activeTask ? activeTask.title : null,
      activeTaskDueDate: activeTask ? activeTask.dueDate.toISOString() : null,
      activeTaskStatus: activeTask ? activeTask.status : null,
      sales: salesList,
    })
  }

  return results
}

/**
 * Retrieves all suppliers with outstanding purchases, along with promised dates,
 * follow-up dates, last payments, and active tasks.
 */
export async function getSupplierFollowUps(options?: {
  search?: string
  dueStatus?: DueDateStatus | 'ALL'
  dueSoonDays?: number
  tenantId?: string
}): Promise<SupplierFollowUpItem[]> {
  const tenantId = options?.tenantId || (await getTenantContext()).tenantId
  const dueSoonDays = options?.dueSoonDays ?? DEFAULT_DUE_SOON_DAYS

  // Fetch all suppliers that have purchases
  const suppliers = await db.contact.findMany({
    where: {
      tenantId,
      suppliedPurchases: {
        some: {},
      },
      ...(options?.search && options.search.trim() !== ''
        ? {
            OR: [
              { name: { contains: options.search.trim(), mode: 'insensitive' } },
              { phone: { contains: options.search.trim(), mode: 'insensitive' } },
              { location: { contains: options.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      suppliedPurchases: {
        include: {
          payments: {
            orderBy: { paymentDate: 'desc' },
          },
          tasks: {
            where: { status: { in: ['PENDING', 'IN_PROGRESS'] } },
            orderBy: { dueDate: 'asc' },
          },
        },
        orderBy: { purchaseDate: 'asc' },
      },
      tasks: {
        where: {
          status: { in: ['PENDING', 'IN_PROGRESS'] },
          taskType: { in: ['PAY_SUPPLIER', 'OTHER'] },
        },
        orderBy: { dueDate: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  })

  const results: SupplierFollowUpItem[] = []

  for (const s of suppliers) {
    let totalPurchasedAmount = 0
    let totalPaid = 0
    let totalOutstanding = 0
    let unpaidPurchasesCount = 0

    let oldestPurchaseId: string | null = null
    let oldestPurchaseNumber: string | null = null
    let oldestPurchaseDate: string | null = null
    let oldestPurchaseAmountDue: number | null = null

    // Determine promised payment date: contact-level first, then oldest unpaid purchase
    let promisedPaymentDate: string | null = s.promisedPaymentDate
      ? s.promisedPaymentDate.toISOString()
      : null

    let nextFollowUpDate: string | null = s.nextFollowUpDate
      ? s.nextFollowUpDate.toISOString()
      : null

    const allPayments: {
      paymentDate: Date
      amount: number
      paymentMethod: string
    }[] = []

    const purchasesList = s.suppliedPurchases.map((p) => {
      const tot = Number(p.totalAmount)
      const paid = Number(p.amountPaid)
      const due = Number(p.amountDue)

      totalPurchasedAmount += tot
      totalPaid += paid
      totalOutstanding += due

      if (due > 0) {
        unpaidPurchasesCount++
        if (!oldestPurchaseId) {
          oldestPurchaseId = p.id
          oldestPurchaseNumber = p.purchaseNumber
          oldestPurchaseDate = p.purchaseDate.toISOString()
          oldestPurchaseAmountDue = due
        }
        if (!promisedPaymentDate && p.promisedPaymentDate) {
          promisedPaymentDate = p.promisedPaymentDate.toISOString()
        }
        if (!nextFollowUpDate && p.nextFollowUpDate) {
          nextFollowUpDate = p.nextFollowUpDate.toISOString()
        }
      }

      for (const pay of p.payments) {
        allPayments.push({
          paymentDate: pay.paymentDate,
          amount: Number(pay.amount),
          paymentMethod: pay.paymentMethod,
        })
      }

      return {
        id: p.id,
        purchaseNumber: p.purchaseNumber,
        purchaseDate: p.purchaseDate.toISOString(),
        totalAmount: tot,
        amountPaid: paid,
        amountDue: due,
        paymentStatus: p.paymentStatus,
        promisedPaymentDate: p.promisedPaymentDate ? p.promisedPaymentDate.toISOString() : null,
        nextFollowUpDate: p.nextFollowUpDate ? p.nextFollowUpDate.toISOString() : null,
      }
    })

    // Only include suppliers with outstanding balances
    if (Math.round(totalOutstanding * 100) / 100 <= 0) {
      continue
    }

    allPayments.sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime())
    const lastPay = allPayments.length > 0 ? allPayments[0] : null

    const contactTask = s.tasks.length > 0 ? s.tasks[0] : null
    let purchaseTask: (typeof s.suppliedPurchases)[0]['tasks'][0] | null = null
    for (const pur of s.suppliedPurchases) {
      if (pur.tasks.length > 0) {
        purchaseTask = pur.tasks[0]
        break
      }
    }
    const activeTask = contactTask || purchaseTask

    const dueDateStatus = calculateDueDateStatus(promisedPaymentDate, dueSoonDays)
    const followUpStatus = calculateFollowUpStatus(nextFollowUpDate)

    if (options?.dueStatus && options.dueStatus !== 'ALL') {
      if (dueDateStatus !== options.dueStatus) {
        continue
      }
    }

    results.push({
      id: s.id,
      supplierId: s.id,
      name: s.name,
      phone: s.phone,
      location: s.location,
      contactType: s.contactType,
      totalOutstanding: Math.round(totalOutstanding * 100) / 100,
      totalPurchasedAmount: Math.round(totalPurchasedAmount * 100) / 100,
      totalPaid: Math.round(totalPaid * 100) / 100,
      unpaidPurchasesCount,
      oldestPurchaseId,
      oldestPurchaseNumber,
      oldestPurchaseDate,
      oldestPurchaseAmountDue: oldestPurchaseAmountDue ? Math.round(oldestPurchaseAmountDue * 100) / 100 : null,
      promisedPaymentDate,
      dueDateStatus,
      nextFollowUpDate,
      followUpStatus,
      lastPaymentDate: lastPay ? lastPay.paymentDate.toISOString() : null,
      lastPaymentAmount: lastPay ? Math.round(lastPay.amount * 100) / 100 : null,
      lastPaymentMethod: lastPay ? lastPay.paymentMethod : null,
      activeTaskId: activeTask ? activeTask.id : null,
      activeTaskTitle: activeTask ? activeTask.title : null,
      activeTaskDueDate: activeTask ? activeTask.dueDate.toISOString() : null,
      activeTaskStatus: activeTask ? activeTask.status : null,
      purchases: purchasesList,
    })
  }

  return results
}

/**
 * Retrieves all unpaid and partially paid operating expenses with due dates and follow-up status.
 */
export async function getExpenseFollowUps(options?: {
  search?: string
  dueStatus?: DueDateStatus | 'ALL'
  dueSoonDays?: number
  tenantId?: string
}): Promise<ExpenseFollowUpItem[]> {
  const tenantId = options?.tenantId || (await getTenantContext()).tenantId
  const dueSoonDays = options?.dueSoonDays ?? DEFAULT_DUE_SOON_DAYS

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expenseDelegate = (db as any).expense
  const expenses = await expenseDelegate.findMany({
    where: {
      tenantId,
      amountDue: { gt: 0 },
      ...(options?.search && options.search.trim() !== ''
        ? {
            OR: [
              { description: { contains: options.search.trim(), mode: 'insensitive' } },
              { notes: { contains: options.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      payments: {
        orderBy: { paymentDate: 'desc' },
      },
      tasks: {
        where: { status: { in: ['PENDING', 'IN_PROGRESS'] } },
        orderBy: { dueDate: 'asc' },
      },
    },
    orderBy: [{ expenseDate: 'asc' }, { createdAt: 'asc' }],
  })

  const results: ExpenseFollowUpItem[] = []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const e of expenses as any[]) {
    const amt = Number(e.amount)
    const paid = Number(e.amountPaid ?? 0)
    const due = Number(e.amountDue ?? 0)

    if (Math.round(due * 100) / 100 <= 0) {
      continue
    }

    const dueDateStr = e.dueDate ? new Date(e.dueDate).toISOString() : null
    const nextFollowUpDateStr = e.nextFollowUpDate
      ? new Date(e.nextFollowUpDate).toISOString()
      : null

    const dueDateStatus = calculateDueDateStatus(dueDateStr, dueSoonDays)
    const followUpStatus = calculateFollowUpStatus(nextFollowUpDateStr)

    if (options?.dueStatus && options.dueStatus !== 'ALL') {
      if (dueDateStatus !== options.dueStatus) {
        continue
      }
    }

    const activeTask = e.tasks && e.tasks.length > 0 ? e.tasks[0] : null

    results.push({
      id: e.id,
      description: e.description,
      category: e.category,
      amountIncurred: Math.round(amt * 100) / 100,
      amountPaid: Math.round(paid * 100) / 100,
      amountOutstanding: Math.round(due * 100) / 100,
      expenseDate: new Date(e.expenseDate).toISOString(),
      dueDate: dueDateStr,
      dueDateStatus,
      nextFollowUpDate: nextFollowUpDateStr,
      followUpStatus,
      paymentStatus: e.paymentStatus || 'UNPAID',
      paymentMethod: e.paymentMethod || 'CASH',
      notes: e.notes || null,
      procurementTripId: e.procurementTripId || null,
      paymentsCount: e.payments ? e.payments.length : 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      payments: (e.payments || []).map((p: any) => ({
        id: p.id,
        paymentDate: new Date(p.paymentDate).toISOString(),
        amount: Number(p.amount),
        paymentMethod: p.paymentMethod,
        reference: p.reference || null,
        notes: p.notes || null,
      })),
      activeTaskId: activeTask ? activeTask.id : null,
      activeTaskTitle: activeTask ? activeTask.title : null,
      activeTaskDueDate: activeTask ? new Date(activeTask.dueDate).toISOString() : null,
    })
  }

  return results
}

/**
 * Returns factual aggregated payment follow-up summary for the Dashboard and Follow-ups screen.
 */
export async function getPaymentFollowUpSummary(
  dueSoonDays: number = DEFAULT_DUE_SOON_DAYS
): Promise<PaymentFollowUpSummary> {
  const [customerFollowUps, supplierFollowUps, expenseFollowUps] = await Promise.all([
    getCustomerFollowUps({ dueSoonDays }),
    getSupplierFollowUps({ dueSoonDays }),
    getExpenseFollowUps({ dueSoonDays }),
  ])

  // To Receive summary
  let toReceiveOutstanding = 0
  let custOverdue = 0
  let custDueToday = 0
  let custDueSoon = 0
  let custNoDueDate = 0
  let custUpcoming = 0

  for (const c of customerFollowUps) {
    toReceiveOutstanding += c.totalOutstanding
    if (c.dueDateStatus === 'OVERDUE') custOverdue++
    else if (c.dueDateStatus === 'DUE_TODAY') custDueToday++
    else if (c.dueDateStatus === 'DUE_SOON') custDueSoon++
    else if (c.dueDateStatus === 'UPCOMING') custUpcoming++
    else custNoDueDate++
  }

  // To Pay summary
  let toPayOutstanding = 0
  let suppOverdue = 0
  let suppDueToday = 0
  let suppDueSoon = 0
  let suppNoDueDate = 0
  let suppUpcoming = 0

  for (const s of supplierFollowUps) {
    toPayOutstanding += s.totalOutstanding
    if (s.dueDateStatus === 'OVERDUE') suppOverdue++
    else if (s.dueDateStatus === 'DUE_TODAY') suppDueToday++
    else if (s.dueDateStatus === 'DUE_SOON') suppDueSoon++
    else if (s.dueDateStatus === 'UPCOMING') suppUpcoming++
    else suppNoDueDate++
  }

  // Expenses summary
  let expenseOutstanding = 0
  let expOverdue = 0
  let expDueToday = 0
  let expDueSoon = 0
  let expNoDueDate = 0
  let expUpcoming = 0

  for (const e of expenseFollowUps) {
    expenseOutstanding += e.amountOutstanding
    if (e.dueDateStatus === 'OVERDUE') expOverdue++
    else if (e.dueDateStatus === 'DUE_TODAY') expDueToday++
    else if (e.dueDateStatus === 'DUE_SOON') expDueSoon++
    else if (e.dueDateStatus === 'UPCOMING') expUpcoming++
    else expNoDueDate++
  }

  // Follow-up tasks summary
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

  const context = await getTenantContext()
  const pendingTasks = await db.task.findMany({
    where: {
      tenantId: context.tenantId,
      status: { in: ['PENDING', 'IN_PROGRESS'] },
      taskType: { in: ['COLLECT_PAYMENT', 'PAY_SUPPLIER', 'OTHER'] },
    },
    select: {
      dueDate: true,
    },
  })

  let taskOverdue = 0
  let taskToday = 0
  let taskUpcoming = 0

  for (const t of pendingTasks) {
    if (t.dueDate < startOfToday) taskOverdue++
    else if (t.dueDate >= startOfToday && t.dueDate <= endOfToday) taskToday++
    else taskUpcoming++
  }

  return {
    toReceive: {
      totalOutstanding: Math.round(toReceiveOutstanding * 100) / 100,
      totalCustomers: customerFollowUps.length,
      overdueCount: custOverdue,
      dueTodayCount: custDueToday,
      dueSoonCount: custDueSoon,
      noDueDateCount: custNoDueDate,
      upcomingCount: custUpcoming,
    },
    toPay: {
      totalSupplierOutstanding: Math.round(toPayOutstanding * 100) / 100,
      totalSuppliers: supplierFollowUps.length,
      overdueCount: suppOverdue,
      dueTodayCount: suppDueToday,
      dueSoonCount: suppDueSoon,
      noDueDateCount: suppNoDueDate,
      upcomingCount: suppUpcoming,
    },
    expenses: {
      totalOutstanding: Math.round(expenseOutstanding * 100) / 100,
      count: expenseFollowUps.length,
      overdueCount: expOverdue,
      dueTodayCount: expDueToday,
      dueSoonCount: expDueSoon,
      noDueDateCount: expNoDueDate,
      upcomingCount: expUpcoming,
    },
    followUpTasks: {
      overdueCount: taskOverdue,
      todayCount: taskToday,
      upcomingCount: taskUpcoming,
      totalPending: pendingTasks.length,
    },
  }
}
