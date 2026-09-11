import { db } from '@/lib/db'
import { PaymentStatus } from '@prisma/client'

export interface SaleItemData {
  id: string
  saleId: string
  storageLocationId: string
  variety: string
  quality: string | null
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  ratePerBag: number
  amount: number
  storageLocation: {
    id: string
    name: string
  }
}

export interface SalePaymentData {
  id: string
  amount: number
  paymentDate: Date
  paymentMethod: string
  notes?: string | null
}

export interface SaleListItem {
  id: string
  saleNumber: string
  saleDate: Date
  customerId: string
  totalAmount: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
  notes: string | null
  createdAt: Date
  updatedAt: Date
  customer: {
    id: string
    name: string
    phone: string | null
    location: string | null
    contactType: string
  }
  totalWeightKg: number
  totalBags: number
  items: SaleItemData[]
  payments: SalePaymentData[]
}

export async function getSales(filter?: {
  status?: PaymentStatus
  customerId?: string
  search?: string
}): Promise<SaleListItem[]> {
  const whereClause: Record<string, unknown> = {}

  if (filter?.status) {
    whereClause.paymentStatus = filter.status
  }

  if (filter?.customerId) {
    whereClause.customerId = filter.customerId
  }

  if (filter?.search) {
    whereClause.OR = [
      { saleNumber: { contains: filter.search, mode: 'insensitive' } },
      { customer: { name: { contains: filter.search, mode: 'insensitive' } } },
      { customer: { phone: { contains: filter.search, mode: 'insensitive' } } },
    ]
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleDelegate = (db as any).sale
  const sales = await saleDelegate.findMany({
    where: whereClause,
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          phone: true,
          location: true,
          contactType: true,
        },
      },
      items: {
        include: {
          storageLocation: { select: { id: true, name: true } },
        },
      },
      payments: {
        select: {
          id: true,
          amount: true,
          paymentDate: true,
          paymentMethod: true,
        },
      },
    },
    orderBy: [{ saleDate: 'desc' }, { createdAt: 'desc' }],
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return sales.map((sale: any) => {
    const totalAmount = Number(sale.totalAmount)
    const amountPaid = Number(sale.amountPaid)
    const amountDue = Number(sale.amountDue)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const serializedItems: SaleItemData[] = (sale.items || []).map((item: any) => ({
      id: item.id,
      saleId: item.saleId,
      storageLocationId: item.storageLocationId,
      variety: item.variety,
      quality: item.quality,
      sizeGrade: item.sizeGrade,
      quantityKg: Number(item.quantityKg),
      equivalentBags: Number(item.equivalentBags),
      ratePerBag: Number(item.ratePerBag),
      amount: Number(item.amount),
      storageLocation: {
        id: item.storageLocation?.id || '',
        name: item.storageLocation?.name || '',
      },
    }))

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const serializedPayments: SalePaymentData[] = (sale.payments || []).map((p: any) => ({
      id: p.id,
      amount: Number(p.amount),
      paymentDate: p.paymentDate,
      paymentMethod: p.paymentMethod,
    }))

    const totalWeightKg = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.quantityKg, 0)
    const totalBags = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.equivalentBags, 0)

    return {
      id: sale.id,
      saleNumber: sale.saleNumber,
      saleDate: sale.saleDate,
      customerId: sale.customerId,
      totalAmount,
      amountPaid,
      amountDue,
      paymentStatus: sale.paymentStatus as PaymentStatus,
      notes: sale.notes,
      createdAt: sale.createdAt,
      updatedAt: sale.updatedAt,
      customer: sale.customer,
      totalWeightKg: Math.round(totalWeightKg * 1000) / 1000,
      totalBags: Math.round(totalBags * 100) / 100,
      items: serializedItems,
      payments: serializedPayments,
    }
  })
}

export async function getSaleById(id: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleDelegate = (db as any).sale
  const sale = await saleDelegate.findUnique({
    where: { id },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          phone: true,
          location: true,
          contactType: true,
        },
      },
      items: {
        include: {
          storageLocation: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      payments: {
        select: {
          id: true,
          amount: true,
          paymentDate: true,
          paymentMethod: true,
          notes: true,
        },
        orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }],
      },
      tasks: {
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!sale) return null

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const serializedItems = (sale.items || []).map((item: any) => ({
    id: item.id,
    saleId: item.saleId,
    storageLocationId: item.storageLocationId,
    variety: item.variety,
    quality: item.quality,
    sizeGrade: item.sizeGrade,
    quantityKg: Number(item.quantityKg),
    equivalentBags: Number(item.equivalentBags),
    ratePerBag: Number(item.ratePerBag),
    amount: Number(item.amount),
    storageLocation: {
      id: item.storageLocation?.id || '',
      name: item.storageLocation?.name || '',
    },
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const serializedPayments = (sale.payments || []).map((p: any) => ({
    id: p.id,
    amount: Number(p.amount),
    paymentDate: p.paymentDate,
    paymentMethod: p.paymentMethod,
    notes: p.notes,
  }))

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const totalWeightKg = serializedItems.reduce((acc: number, it: any) => acc + it.quantityKg, 0)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const totalBags = serializedItems.reduce((acc: number, it: any) => acc + it.equivalentBags, 0)

  return {
    id: sale.id,
    saleNumber: sale.saleNumber,
    saleDate: sale.saleDate,
    customerId: sale.customerId,
    totalAmount: Number(sale.totalAmount),
    amountPaid: Number(sale.amountPaid),
    amountDue: Number(sale.amountDue),
    paymentStatus: sale.paymentStatus,
    notes: sale.notes,
    createdAt: sale.createdAt,
    updatedAt: sale.updatedAt,
    customer: sale.customer,
    items: serializedItems,
    payments: serializedPayments,
    tasks: sale.tasks,
    totalWeightKg: Math.round(totalWeightKg * 1000) / 1000,
    totalBags: Math.round(totalBags * 100) / 100,
  }
}

export async function getCustomerReceivablesSummary(options?: { search?: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleDelegate = (db as any).sale
  const allSales = await saleDelegate.findMany({
    include: {
      customer: true,
      payments: {
        select: {
          paymentDate: true,
          amount: true,
        },
      },
    },
    orderBy: { saleDate: 'desc' },
  })

  // Group by customer
  const customerMap = new Map<
    string,
    {
      customer: {
        id: string
        name: string
        phone: string | null
        location: string | null
        contactType: string
      }
      totalSales: number
      totalReceived: number
      totalDue: number
      salesCount: number
      lastSaleDate: Date | null
      lastPaymentDate: Date | null
    }
  >()

  let overallReceivable = 0
  let overallSales = 0
  let overallReceived = 0

  for (const sale of allSales) {
    const cust = sale.customer
    const total = Number(sale.totalAmount)
    const paid = Number(sale.amountPaid)
    const due = Number(sale.amountDue)

    overallSales += total
    overallReceived += paid
    overallReceivable += due

    const existing = customerMap.get(cust.id)
    const lastPayDate =
      (sale.payments || []).length > 0
        ? (sale.payments || []).reduce(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (latest: Date, p: any) => (p.paymentDate > latest ? p.paymentDate : latest),
            sale.payments[0].paymentDate
          )
        : null

    if (existing) {
      existing.totalSales += total
      existing.totalReceived += paid
      existing.totalDue += due
      existing.salesCount += 1
      if (!existing.lastSaleDate || sale.saleDate > existing.lastSaleDate) {
        existing.lastSaleDate = sale.saleDate
      }
      if (lastPayDate && (!existing.lastPaymentDate || lastPayDate > existing.lastPaymentDate)) {
        existing.lastPaymentDate = lastPayDate
      }
    } else {
      customerMap.set(cust.id, {
        customer: {
          id: cust.id,
          name: cust.name,
          phone: cust.phone,
          location: cust.location,
          contactType: cust.contactType,
        },
        totalSales: total,
        totalReceived: paid,
        totalDue: due,
        salesCount: 1,
        lastSaleDate: sale.saleDate,
        lastPaymentDate: lastPayDate,
      })
    }
  }

  let debtorList = Array.from(customerMap.values())
    .filter((entry) => entry.totalDue > 0)
    .sort((a, b) => b.totalDue - a.totalDue)

  if (options?.search) {
    const q = options.search.toLowerCase()
    debtorList = debtorList.filter(
      (entry) =>
        entry.customer.name.toLowerCase().includes(q) ||
        (entry.customer.phone && entry.customer.phone.includes(q)) ||
        (entry.customer.location && entry.customer.location.toLowerCase().includes(q))
    )
  }

  return {
    totalReceivable: Math.round(overallReceivable * 100) / 100,
    totalSalesValue: Math.round(overallSales * 100) / 100,
    totalReceivedValue: Math.round(overallReceived * 100) / 100,
    activeDebtorsCount: debtorList.length,
    debtors: debtorList,
  }
}

export async function getCustomersWithSales() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const contactDelegate = (db as any).contact
  const contactInclude: Record<string, unknown> = {
    sales: {
      select: {
        id: true,
        totalAmount: true,
        amountPaid: true,
        amountDue: true,
        saleDate: true,
        paymentStatus: true,
      },
    },
  }

  const customers = await contactDelegate.findMany({
    where: {
      contactType: { in: ['CUSTOMER', 'BOTH', 'TRADER'] },
    },
    include: contactInclude,
    orderBy: { name: 'asc' },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return customers.map((c: any) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const totalSalesAmount = (c.sales || []).reduce((acc: number, s: any) => acc + Number(s.totalAmount), 0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const totalAmountPaid = (c.sales || []).reduce((acc: number, s: any) => acc + Number(s.amountPaid), 0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const totalAmountDue = (c.sales || []).reduce((acc: number, s: any) => acc + Number(s.amountDue), 0)

    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      location: c.location,
      contactType: c.contactType,
      salesCount: (c.sales || []).length,
      totalSalesAmount: Math.round(totalSalesAmount * 100) / 100,
      totalAmountPaid: Math.round(totalAmountPaid * 100) / 100,
      totalAmountDue: Math.round(totalAmountDue * 100) / 100,
    }
  })
}

export async function getAvailableProcessedStocks() {
  const stocks = await db.stock.findMany({
    where: {
      status: 'PROCESSED',
      quantityKg: { gt: 0 },
    },
    include: {
      storageLocation: { select: { id: true, name: true } },
    },
    orderBy: [
      { storageLocation: { name: 'asc' } },
      { sizeGrade: 'asc' },
      { quality: 'asc' },
    ],
  })

  return stocks.map((s) => ({
    id: s.id,
    storageLocationId: s.storageLocationId,
    storageLocationName: s.storageLocation.name,
    variety: s.variety,
    quality: s.quality || 'Standard',
    sizeGrade: s.sizeGrade || 'Grade A',
    quantityKg: Number(s.quantityKg),
    equivalentBags: Number(s.equivalentBags),
  }))
}
