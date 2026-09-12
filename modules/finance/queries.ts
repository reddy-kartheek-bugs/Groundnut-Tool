import { db } from '@/lib/db'
import { getSupplierBalances } from '@/modules/procurement/queries'

export type ExpenseCategory =
  | 'MILL_RENT'
  | 'TRANSPORT'
  | 'FUEL'
  | 'PROCESSING'
  | 'LABOUR'
  | 'OTHER'

export interface ExpenseListItem {
  id: string
  expenseDate: Date
  category: ExpenseCategory
  description: string
  amount: number
  paymentMethod: string
  notes: string | null
  createdAt: Date
  updatedAt: Date
}

export interface ExpenseSummary {
  totalAllTime: number
  totalThisMonth: number
  count: number
  byCategory: Record<ExpenseCategory, number>
}

export async function getExpenses(options?: {
  category?: ExpenseCategory | 'ALL'
  search?: string
  limit?: number
}): Promise<ExpenseListItem[]> {
  const where: Record<string, unknown> = {}

  if (options?.category && options.category !== 'ALL') {
    where.category = options.category
  }

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    where.OR = [
      { description: { contains: term, mode: 'insensitive' } },
      { notes: { contains: term, mode: 'insensitive' } },
    ]
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expenseDelegate = (db as any).expense
  const directExpenses = await expenseDelegate.findMany({
    where,
    orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: ExpenseListItem[] = directExpenses.map((e: any) => ({
    id: e.id,
    expenseDate: e.expenseDate,
    category: e.category as ExpenseCategory,
    description: e.description,
    amount: Number(e.amount),
    paymentMethod: e.paymentMethod,
    notes: e.notes,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  }))

  // Unify worker payments under LABOUR category
  if (!options?.category || options.category === 'ALL' || options.category === 'LABOUR') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const workerPaymentDelegate = (db as any).workerPayment
    const workerPayments = await workerPaymentDelegate.findMany({
      include: { worker: true },
      orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
    })

    const term = (options?.search || '').toLowerCase().trim()
    for (const wp of workerPayments) {
      const desc = `Worker ${wp.paymentType.toLowerCase()} - ${wp.worker.name}`
      const workerNote = wp.notes
        ? `${wp.notes} (${wp.worker.workerType} Worker)`
        : `(${wp.worker.workerType} Worker)`

      if (term) {
        const matchesDesc = desc.toLowerCase().includes(term)
        const matchesNote = workerNote.toLowerCase().includes(term)
        const matchesName = wp.worker.name.toLowerCase().includes(term)
        if (!matchesDesc && !matchesNote && !matchesName) {
          continue
        }
      }

      items.push({
        id: wp.id,
        expenseDate: wp.paymentDate,
        category: 'LABOUR',
        description: desc,
        amount: Number(wp.amount),
        paymentMethod: wp.paymentMethod || 'CASH',
        notes: workerNote,
        createdAt: wp.createdAt,
        updatedAt: wp.updatedAt,
      })
    }
  }

  // Sort combined expenses descending by date
  items.sort((a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime())

  if (options?.limit && options.limit > 0) {
    return items.slice(0, options.limit)
  }

  return items
}

export async function getExpenseSummary(): Promise<ExpenseSummary> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expenseDelegate = (db as any).expense
  const allExpenses = await expenseDelegate.findMany({
    select: {
      amount: true,
      category: true,
      expenseDate: true,
    },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerPaymentDelegate = (db as any).workerPayment
  const allWorkerPayments = await workerPaymentDelegate.findMany({
    select: {
      amount: true,
      paymentDate: true,
    },
  })

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  let totalAllTime = 0
  let totalThisMonth = 0

  const categoryTotals: Record<ExpenseCategory, number> = {
    MILL_RENT: 0,
    TRANSPORT: 0,
    FUEL: 0,
    PROCESSING: 0,
    LABOUR: 0,
    OTHER: 0,
  }

  for (const e of allExpenses) {
    const amt = Number(e.amount)
    totalAllTime += amt
    if (new Date(e.expenseDate) >= startOfMonth) {
      totalThisMonth += amt
    }
    const cat = e.category as ExpenseCategory
    if (categoryTotals[cat] !== undefined) {
      categoryTotals[cat] += amt
    }
  }

  // Add workforce payroll to LABOUR category and totals
  for (const wp of allWorkerPayments) {
    const amt = Number(wp.amount)
    totalAllTime += amt
    if (new Date(wp.paymentDate) >= startOfMonth) {
      totalThisMonth += amt
    }
    categoryTotals.LABOUR += amt
  }

  return {
    totalAllTime: Math.round(totalAllTime * 100) / 100,
    totalThisMonth: Math.round(totalThisMonth * 100) / 100,
    count: allExpenses.length + allWorkerPayments.length,
    byCategory: {
      MILL_RENT: Math.round(categoryTotals.MILL_RENT * 100) / 100,
      TRANSPORT: Math.round(categoryTotals.TRANSPORT * 100) / 100,
      FUEL: Math.round(categoryTotals.FUEL * 100) / 100,
      PROCESSING: Math.round(categoryTotals.PROCESSING * 100) / 100,
      LABOUR: Math.round(categoryTotals.LABOUR * 100) / 100,
      OTHER: Math.round(categoryTotals.OTHER * 100) / 100,
    },
  }
}

export interface SupplierPayableItem {
  id: string
  name: string
  phone: string | null
  location: string | null
  contactType: string
  totalPurchased: number
  totalPaid: number
  amountDue: number
  lastPurchaseDate: Date | null
  purchasesCount: number
}

export interface ExternalMillPayableItem {
  id: string
  millName: string
  totalBagsProcessed: number
  totalCost: number
  totalPaid: number
  amountDue: number
  paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID'
  runsCount: number
  lastRunDate: Date
}

export interface WorkerPayableItem {
  id: string
  name: string
  phone: string | null
  workerType: string
  monthlySalary: number | null
  dailyWage: number | null
  totalPaid: number
  lastPaymentDate: Date | null
}

export async function getPayablesSummary(options?: { search?: string }) {
  // 1. Supplier Balances from Phase 2 Purchases
  const supplierBalances = await getSupplierBalances({ search: options?.search })
  const supplierDebtors: SupplierPayableItem[] = supplierBalances
    .filter((s) => s.totalAmountDue > 0)
    .map((s) => ({
      id: s.supplierId,
      name: s.supplierName,
      phone: s.phone,
      location: s.location,
      contactType: s.contactType,
      totalPurchased: s.totalPurchasedAmount,
      totalPaid: s.totalAmountPaid,
      amountDue: s.totalAmountDue,
      lastPurchaseDate: null,
      purchasesCount: s.totalPurchasesCount,
    }))

  const totalSupplierDue = supplierDebtors.reduce((acc, s) => acc + s.amountDue, 0)

  // 2. External Mills from Phase 3 Processing
  const externalProcessingRuns = await db.processing.findMany({
    where: {
      millType: 'EXTERNAL_MILL',
      processingCost: { gt: 0 },
    },
    select: {
      id: true,
      externalMillName: true,
      processingCost: true,
      inputEquivalentBags: true,
      processingDate: true,
    },
    orderBy: { processingDate: 'desc' },
  })

  // Fetch all PROCESSING expenses to reconcile mill payments
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expenseDelegate = (db as any).expense
  const processingExpenses = await expenseDelegate.findMany({
    where: { category: 'PROCESSING' },
    select: {
      amount: true,
      description: true,
      notes: true,
    },
  })

  const millMap = new Map<
    string,
    {
      millName: string
      totalBags: number
      totalCost: number
      runsCount: number
      lastRunDate: Date
    }
  >()

  for (const run of externalProcessingRuns) {
    const millName = (run.externalMillName || 'External Mill').trim()
    const cost = Number(run.processingCost || 0)
    const bags = Number(run.inputEquivalentBags || 0)

    const existing = millMap.get(millName)
    if (existing) {
      existing.totalCost += cost
      existing.totalBags += bags
      existing.runsCount += 1
      if (run.processingDate > existing.lastRunDate) {
        existing.lastRunDate = run.processingDate
      }
    } else {
      millMap.set(millName, {
        millName,
        totalBags: bags,
        totalCost: cost,
        runsCount: 1,
        lastRunDate: run.processingDate,
      })
    }
  }

  let millDebtors: ExternalMillPayableItem[] = Array.from(millMap.entries()).map(
    ([id, item]) => {
      // Find all payments made to this mill
      const mNameLower = item.millName.toLowerCase()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const paidExpenses = processingExpenses.filter((e: any) => {
        const desc = (e.description || '').toLowerCase()
        const note = (e.notes || '').toLowerCase()
        return (
          desc.includes(mNameLower) ||
          note.includes(`[mill:${mNameLower}]`) ||
          note.includes(mNameLower)
        )
      })

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const totalPaid = paidExpenses.reduce((acc: number, e: any) => acc + Number(e.amount), 0)
      const amountDue = Math.max(0, Math.round((item.totalCost - totalPaid) * 100) / 100)
      const paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID' =
        amountDue <= 0 ? 'PAID' : totalPaid > 0 ? 'PARTIAL' : 'UNPAID'

      return {
        id,
        millName: item.millName,
        totalBagsProcessed: Math.round(item.totalBags * 100) / 100,
        totalCost: Math.round(item.totalCost * 100) / 100,
        totalPaid: Math.round(totalPaid * 100) / 100,
        amountDue,
        paymentStatus,
        runsCount: item.runsCount,
        lastRunDate: item.lastRunDate,
      }
    }
  )

  if (options?.search) {
    const q = options.search.toLowerCase()
    millDebtors = millDebtors.filter((m) => m.millName.toLowerCase().includes(q))
  }

  // Mill due calculation only sums the remaining unpaid balance!
  const pendingMills = millDebtors.filter((m) => m.amountDue > 0)
  const totalMillDue = pendingMills.reduce((acc, m) => acc + m.amountDue, 0)

  // 3. Workforce payables (active monthly workers awaiting salary or running wages)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerDelegate = (db as any).worker
  const activeWorkers = await workerDelegate.findMany({
    where: { active: true },
    include: {
      payments: {
        select: {
          amount: true,
          paymentDate: true,
          paymentType: true,
        },
        orderBy: { paymentDate: 'desc' },
      },
    },
    orderBy: { name: 'asc' },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerItems: WorkerPayableItem[] = activeWorkers.map((w: any) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const totalPaid = (w.payments || []).reduce((acc: number, p: any) => acc + Number(p.amount), 0)
    return {
      id: w.id,
      name: w.name,
      phone: w.phone,
      workerType: w.workerType,
      monthlySalary: w.monthlySalary ? Number(w.monthlySalary) : null,
      dailyWage: w.dailyWage ? Number(w.dailyWage) : null,
      totalPaid: Math.round(totalPaid * 100) / 100,
      lastPaymentDate: (w.payments && w.payments.length > 0) ? w.payments[0].paymentDate : null,
    }
  })

  // Total Payables calculation: suppliers + external mills
  const totalPayablesDue = Math.round((totalSupplierDue + totalMillDue) * 100) / 100

  return {
    totalPayablesDue,
    totalSupplierDue: Math.round(totalSupplierDue * 100) / 100,
    totalMillDue: Math.round(totalMillDue * 100) / 100,
    suppliersCount: supplierDebtors.length,
    millsCount: pendingMills.length,
    workersCount: workerItems.length,
    suppliers: supplierDebtors,
    mills: millDebtors,
    workers: workerItems,
  }
}
