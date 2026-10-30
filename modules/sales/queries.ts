import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { PaymentStatus } from '@prisma/client'

export interface SaleItemData {
  id: string
  saleId: string
  storageLocationId: string
  stockId?: string | null
  variety: string
  quality: string | null
  sizeGrade: string
  stockState?: 'RAW' | 'PROCESSED'
  quantityKg: number
  equivalentBags: number
  referenceBagWeightKg?: number | null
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

export interface SaleReturnData {
  id: string
  returnNumber: string
  returnDate: Date
  variety: string
  quality: string
  sizeGrade: string
  status: string
  quantityKg: number
  equivalentBags: number
  ratePerBag: number
  deductedAmount: number
  saleItemId?: string | null
  reason: string
  userName: string
  destinationLocation: {
    id: string
    name: string
  }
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
  promisedPaymentDate?: Date | null
  nextFollowUpDate?: Date | null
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
  hasReturns: boolean
  returnedAmount: number
  grossAmount: number
  grossWeightKg: number
  grossBags: number
  returnedWeightKg: number
  returnedBags: number
}

export async function getSales(filter?: {
  status?: PaymentStatus
  customerId?: string
  search?: string
}): Promise<SaleListItem[]> {
  const context = await getTenantContext()
  const whereClause: Record<string, unknown> = {
    tenantId: context.tenantId,
  }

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
      returns: {
        select: {
          id: true,
          quantityKg: true,
          equivalentBags: true,
          deductedAmount: true,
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
      stockId: item.stockId || null,
      variety: item.variety,
      quality: item.quality,
      sizeGrade: item.sizeGrade,
      stockState: item.stockState || 'PROCESSED',
      quantityKg: Number(item.quantityKg),
      equivalentBags: Number(item.equivalentBags),
      referenceBagWeightKg: item.referenceBagWeightKg ? Number(item.referenceBagWeightKg) : (item.stockState === 'RAW' ? 43 : 50),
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

    const grossWeightKg = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.quantityKg, 0)
    const grossBags = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.equivalentBags, 0)
    const grossAmount = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.amount, 0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const returnedWeightKg = (sale.returns || []).reduce((acc: number, ret: any) => acc + Number(ret.quantityKg || 0), 0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const returnedBags = (sale.returns || []).reduce((acc: number, ret: any) => acc + Number(ret.equivalentBags || 0), 0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const returnedAmount = (sale.returns || []).reduce((acc: number, ret: any) => acc + Number(ret.deductedAmount || 0), 0)
    const netWeightKg = Math.max(0, grossWeightKg - returnedWeightKg)
    const netBags = Math.max(0, grossBags - returnedBags)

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
      promisedPaymentDate: sale.promisedPaymentDate ?? null,
      nextFollowUpDate: sale.nextFollowUpDate ?? null,
      createdAt: sale.createdAt,
      updatedAt: sale.updatedAt,
      customer: sale.customer,
      totalWeightKg: Math.round(netWeightKg * 1000) / 1000,
      totalBags: Math.round(netBags * 100) / 100,
      grossWeightKg: Math.round(grossWeightKg * 1000) / 1000,
      grossBags: Math.round(grossBags * 100) / 100,
      grossAmount: Math.round(grossAmount * 100) / 100,
      returnedWeightKg: Math.round(returnedWeightKg * 1000) / 1000,
      returnedBags: Math.round(returnedBags * 100) / 100,
      returnedAmount: Math.round(returnedAmount * 100) / 100,
      hasReturns: (sale.returns || []).length > 0,
      items: serializedItems,
      payments: serializedPayments,
    }
  })
}

export async function getSaleById(id: string) {
  const context = await getTenantContext()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleDelegate = (db as any).sale
  const sale = await saleDelegate.findFirst({
    where: { id, tenantId: context.tenantId },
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
      returns: {
        include: {
          destinationLocation: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { returnDate: 'desc' },
      },
    },
  })

  if (!sale) return null

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const serializedItems = (sale.items || []).map((item: any) => ({
    id: item.id,
    saleId: item.saleId,
    storageLocationId: item.storageLocationId,
    stockId: item.stockId || null,
    variety: item.variety,
    quality: item.quality,
    sizeGrade: item.sizeGrade,
    stockState: item.stockState || 'PROCESSED',
    quantityKg: Number(item.quantityKg),
    equivalentBags: Number(item.equivalentBags),
    referenceBagWeightKg: item.referenceBagWeightKg ? Number(item.referenceBagWeightKg) : (item.stockState === 'RAW' ? 43 : 50),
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
  const serializedReturns = (sale.returns || []).map((ret: any) => ({
    id: ret.id,
    returnNumber: ret.returnNumber,
    returnDate: ret.returnDate,
    variety: ret.variety,
    quality: ret.quality,
    sizeGrade: ret.sizeGrade,
    status: ret.status,
    quantityKg: Number(ret.quantityKg),
    equivalentBags: Number(ret.equivalentBags),
    ratePerBag: Number(ret.ratePerBag || 0),
    deductedAmount: Number(ret.deductedAmount || 0),
    saleItemId: ret.saleItemId,
    reason: ret.reason,
    userName: ret.userName,
    destinationLocation: {
      id: ret.destinationLocation?.id || '',
      name: ret.destinationLocation?.name || '',
    },
  }))

  const grossWeightKg = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.quantityKg, 0)
  const grossBags = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.equivalentBags, 0)
  const grossAmount = serializedItems.reduce((acc: number, it: SaleItemData) => acc + it.amount, 0)

  const returnedWeightKg = serializedReturns.reduce((acc: number, it: SaleReturnData) => acc + it.quantityKg, 0)
  const returnedBags = serializedReturns.reduce((acc: number, it: SaleReturnData) => acc + it.equivalentBags, 0)
  const totalReturnedAmount = serializedReturns.reduce((acc: number, it: SaleReturnData) => acc + it.deductedAmount, 0)

  const netWeightKg = Math.max(0, grossWeightKg - returnedWeightKg)
  const netBags = Math.max(0, grossBags - returnedBags)
  const totalAmount = Number(sale.totalAmount)
  const amountPaid = Number(sale.amountPaid)
  const amountDue = Number(sale.amountDue)
  const customerCredit = Math.max(0, Math.round((amountPaid - totalAmount) * 100) / 100)

  return {
    id: sale.id,
    saleNumber: sale.saleNumber,
    saleDate: sale.saleDate,
    customerId: sale.customerId,
    totalAmount,
    amountPaid,
    amountDue,
    paymentStatus: sale.paymentStatus,
    notes: sale.notes,
    createdAt: sale.createdAt,
    updatedAt: sale.updatedAt,
    customer: sale.customer,
    items: serializedItems,
    payments: serializedPayments,
    returns: serializedReturns,
    tasks: sale.tasks,
    totalWeightKg: Math.round(netWeightKg * 1000) / 1000,
    totalBags: Math.round(netBags * 100) / 100,
    grossWeightKg: Math.round(grossWeightKg * 1000) / 1000,
    grossBags: Math.round(grossBags * 100) / 100,
    grossAmount: Math.round(grossAmount * 100) / 100,
    returnedWeightKg: Math.round(returnedWeightKg * 1000) / 1000,
    returnedBags: Math.round(returnedBags * 100) / 100,
    totalReturnedAmount: Math.round(totalReturnedAmount * 100) / 100,
    customerCredit,
  }
}

export async function getCustomerReceivablesSummary(options?: { search?: string }) {
  const context = await getTenantContext()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleDelegate = (db as any).sale
  const allSales = await saleDelegate.findMany({
    where: { tenantId: context.tenantId },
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
      customerCredit: number
      salesCount: number
      lastSaleDate: Date | null
      lastPaymentDate: Date | null
    }
  >()

  let overallSales = 0
  let overallReceived = 0

  for (const sale of allSales) {
    const cust = sale.customer
    const total = Number(sale.totalAmount)
    const paid = Number(sale.amountPaid)

    overallSales += total
    overallReceived += paid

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
        totalDue: 0,
        customerCredit: 0,
        salesCount: 1,
        lastSaleDate: sale.saleDate,
        lastPaymentDate: lastPayDate,
      })
    }
  }

  let overallReceivable = 0
  let overallCustomerCredit = 0

  for (const entry of customerMap.values()) {
    entry.totalDue = Math.max(0, Math.round((entry.totalSales - entry.totalReceived) * 100) / 100)
    entry.customerCredit = Math.max(0, Math.round((entry.totalReceived - entry.totalSales) * 100) / 100)
    overallReceivable += entry.totalDue
    overallCustomerCredit += entry.customerCredit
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
    totalCustomerCredit: Math.round(overallCustomerCredit * 100) / 100,
    totalSalesValue: Math.round(overallSales * 100) / 100,
    totalReceivedValue: Math.round(overallReceived * 100) / 100,
    activeDebtorsCount: debtorList.length,
    debtors: debtorList,
  }
}

export async function getCustomersWithSales() {
  const context = await getTenantContext()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const contactDelegate = (db as any).contact
  const contactInclude: Record<string, unknown> = {
    sales: {
      where: { tenantId: context.tenantId },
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
      tenantId: context.tenantId,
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
    const totalAmountDue = Math.max(0, Math.round((totalSalesAmount - totalAmountPaid) * 100) / 100)
    const customerCredit = Math.max(0, Math.round((totalAmountPaid - totalSalesAmount) * 100) / 100)

    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      location: c.location,
      contactType: c.contactType,
      salesCount: (c.sales || []).length,
      totalSalesAmount: Math.round(totalSalesAmount * 100) / 100,
      totalAmountPaid: Math.round(totalAmountPaid * 100) / 100,
      totalAmountDue,
      customerCredit,
    }
  })
}

export async function getAvailableSaleStocks() {
  const context = await getTenantContext()
  const stocks = await db.stock.findMany({
    where: {
      tenantId: context.tenantId,
      quantityKg: { gt: 0 },
    },
    include: {
      storageLocation: { select: { id: true, name: true } },
    },
    orderBy: [
      { status: 'asc' },
      { storageLocation: { name: 'asc' } },
      { sizeGrade: 'asc' },
      { quality: 'asc' },
    ],
  })

  return stocks.map((s) => ({
    id: s.id,
    status: s.status as 'RAW' | 'PROCESSED',
    storageLocationId: s.storageLocationId,
    storageLocationName: s.storageLocation.name,
    variety: s.variety,
    quality: s.quality || (s.status === 'RAW' ? 'Raw Pods' : 'Standard'),
    sizeGrade: s.sizeGrade || (s.status === 'RAW' ? 'Ungraded' : 'Grade A'),
    quantityKg: Number(s.quantityKg),
    equivalentBags: Number(s.equivalentBags),
    referenceBagWeightKg: s.referenceBagWeightKg ? Number(s.referenceBagWeightKg) : (s.status === 'RAW' ? 43 : 50),
  }))
}

export async function getAvailableProcessedStocks() {
  return (await getAvailableSaleStocks()).filter((s) => s.status === 'PROCESSED')
}
