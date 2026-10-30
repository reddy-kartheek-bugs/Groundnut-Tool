import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'

export type WorkerType = 'DAILY' | 'MONTHLY'

export interface WorkerListItem {
  id: string
  name: string
  phone: string | null
  workerType: WorkerType
  dailyWage: number | null
  monthlySalary: number | null
  active: boolean
  notes: string | null
  createdAt: Date
  updatedAt: Date
  paymentsCount: number
  lastPaymentDate: Date | null
  totalPaid: number
  wagesPaid: number
  salariesPaid: number
  advancesPaid: number
}

export async function getWorkers(options?: {
  workerType?: WorkerType | 'ALL'
  active?: boolean
  search?: string
}): Promise<WorkerListItem[]> {
  const context = await getTenantContext()
  const where: Record<string, unknown> = {
    tenantId: context.tenantId,
  }

  if (options?.workerType && options.workerType !== 'ALL') {
    where.workerType = options.workerType
  }

  if (options?.active !== undefined) {
    where.active = options.active
  }

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { notes: { contains: term, mode: 'insensitive' } },
    ]
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerDelegate = (db as any).worker
  const workers = await workerDelegate.findMany({
    where,
    include: {
      payments: {
        select: {
          id: true,
          amount: true,
          paymentDate: true,
          paymentType: true,
          paymentMethod: true,
        },
        orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
      },
    },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return workers.map((w: any) => {
    let wagesPaid = 0
    let salariesPaid = 0
    let advancesPaid = 0

    for (const p of (w.payments || [])) {
      const amt = Number(p.amount)
      if (p.paymentType === 'WAGE') wagesPaid += amt
      else if (p.paymentType === 'SALARY') salariesPaid += amt
      else if (p.paymentType === 'ADVANCE') advancesPaid += amt
    }

    const totalPaid = Math.round((wagesPaid + salariesPaid + advancesPaid) * 100) / 100

    return {
      id: w.id,
      name: w.name,
      phone: w.phone,
      workerType: w.workerType,
      dailyWage: w.dailyWage ? Number(w.dailyWage) : null,
      monthlySalary: w.monthlySalary ? Number(w.monthlySalary) : null,
      active: w.active,
      notes: w.notes,
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
      paymentsCount: (w.payments || []).length,
      lastPaymentDate: (w.payments && w.payments.length > 0) ? w.payments[0].paymentDate : null,
      totalPaid,
      wagesPaid: Math.round(wagesPaid * 100) / 100,
      salariesPaid: Math.round(salariesPaid * 100) / 100,
      advancesPaid: Math.round(advancesPaid * 100) / 100,
    }
  })
}

export interface WorkerPaymentItem {
  id: string
  amount: number
  paymentDate: Date
  paymentType: string
  paymentMethod: string
  notes: string | null
  createdAt: Date
}

export interface WorkerDetail {
  id: string
  name: string
  phone: string | null
  workerType: WorkerType
  dailyWage: number | null
  monthlySalary: number | null
  active: boolean
  notes: string | null
  createdAt: Date
  updatedAt: Date
  payments: WorkerPaymentItem[]
  totalPaid: number
  wagesPaid: number
  salariesPaid: number
  advancesPaid: number
}

export async function getWorkerById(id: string): Promise<WorkerDetail | null> {
  const context = await getTenantContext()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerDelegate = (db as any).worker
  const worker = await workerDelegate.findFirst({
    where: { id, tenantId: context.tenantId },
    include: {
      payments: {
        select: {
          id: true,
          amount: true,
          paymentDate: true,
          paymentType: true,
          paymentMethod: true,
          notes: true,
          createdAt: true,
        },
        orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
      },
    },
  })

  if (!worker) return null

  let wagesPaid = 0
  let salariesPaid = 0
  let advancesPaid = 0

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const serializedPayments = (worker.payments || []).map((p: any) => {
    const amt = Number(p.amount)
    if (p.paymentType === 'WAGE') wagesPaid += amt
    else if (p.paymentType === 'SALARY') salariesPaid += amt
    else if (p.paymentType === 'ADVANCE') advancesPaid += amt

    return {
      id: p.id,
      amount: amt,
      paymentDate: p.paymentDate,
      paymentType: p.paymentType,
      paymentMethod: p.paymentMethod,
      notes: p.notes,
      createdAt: p.createdAt,
    }
  })

  const totalPaid = Math.round((wagesPaid + salariesPaid + advancesPaid) * 100) / 100

  return {
    id: worker.id,
    name: worker.name,
    phone: worker.phone,
    workerType: worker.workerType,
    dailyWage: worker.dailyWage ? Number(worker.dailyWage) : null,
    monthlySalary: worker.monthlySalary ? Number(worker.monthlySalary) : null,
    active: worker.active,
    notes: worker.notes,
    createdAt: worker.createdAt,
    updatedAt: worker.updatedAt,
    payments: serializedPayments,
    totalPaid,
    wagesPaid: Math.round(wagesPaid * 100) / 100,
    salariesPaid: Math.round(salariesPaid * 100) / 100,
    advancesPaid: Math.round(advancesPaid * 100) / 100,
  }
}

export async function getWorkforceSummary() {
  const context = await getTenantContext()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerDelegate = (db as any).worker
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workerPaymentDelegate = (db as any).workerPayment

  const [workers, allPayments] = await Promise.all([
    workerDelegate.findMany({
      where: { tenantId: context.tenantId },
      select: {
        id: true,
        workerType: true,
        active: true,
        monthlySalary: true,
      },
    }),
    workerPaymentDelegate.findMany({
      where: { tenantId: context.tenantId },
      select: {
        amount: true,
        paymentDate: true,
        paymentType: true,
      },
    }),
  ])

  const totalWorkers = workers.length
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activeWorkers = workers.filter((w: any) => w.active).length
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dailyWorkers = workers.filter((w: any) => w.workerType === 'DAILY').length
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const monthlyWorkers = workers.filter((w: any) => w.workerType === 'MONTHLY').length

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  let totalPaidAllTime = 0
  let totalPaidThisMonth = 0

  for (const p of allPayments) {
    const amt = Number(p.amount)
    totalPaidAllTime += amt
    if (new Date(p.paymentDate) >= startOfMonth) {
      totalPaidThisMonth += amt
    }
  }

  return {
    totalWorkers,
    activeWorkers,
    dailyWorkers,
    monthlyWorkers,
    totalPaidAllTime: Math.round(totalPaidAllTime * 100) / 100,
    totalPaidThisMonth: Math.round(totalPaidThisMonth * 100) / 100,
  }
}
