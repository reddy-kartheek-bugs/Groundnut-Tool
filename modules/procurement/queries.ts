import { db } from '@/lib/db'
import { PaymentStatus, Prisma, StockState } from '@prisma/client'

export async function getPurchases(options?: {
  supplierId?: string
  paymentStatus?: string
  stockState?: StockState | 'ALL'
  search?: string
  limit?: number
}) {
  const where: Prisma.PurchaseWhereInput = {}

  if (options?.supplierId) {
    where.supplierId = options.supplierId
  }

  if (options?.paymentStatus && options.paymentStatus !== 'ALL') {
    where.paymentStatus = options.paymentStatus as PaymentStatus
  }

  if (options?.stockState && options.stockState !== 'ALL') {
    where.stockState = options.stockState
  }

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    where.OR = [
      { purchaseNumber: { contains: term, mode: 'insensitive' } },
      { variety: { contains: term, mode: 'insensitive' } },
      { notes: { contains: term, mode: 'insensitive' } },
      { supplier: { name: { contains: term, mode: 'insensitive' } } },
      { broker: { name: { contains: term, mode: 'insensitive' } } },
    ]
  }

  const purchases = await db.purchase.findMany({
    where,
    include: {
      supplier: true,
      broker: true,
      _count: {
        select: { payments: true },
      },
    },
    orderBy: { purchaseDate: 'desc' },
    take: options?.limit,
  })

  return purchases
}

export async function getPurchaseById(id: string) {
  const purchase = await db.purchase.findUnique({
    where: { id },
    include: {
      supplier: true,
      broker: true,
      payments: {
        orderBy: { paymentDate: 'desc' },
      },
      tasks: {
        orderBy: { createdAt: 'desc' },
      },
      stocks: {
        include: {
          storageLocation: { select: { id: true, name: true } },
          processings: {
            include: {
              outputs: {
                include: {
                  storageLocation: { select: { id: true, name: true } },
                  stocks: {
                    include: {
                      saleItems: {
                        include: {
                          sale: {
                            select: {
                              id: true,
                              saleNumber: true,
                              saleDate: true,
                              customer: { select: { name: true } },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            orderBy: { processingDate: 'desc' },
          },
          saleItems: {
            include: {
              sale: {
                select: {
                  id: true,
                  saleNumber: true,
                  saleDate: true,
                  customer: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  })

  return purchase
}

export async function getProcurementSummary(options?: { stockState?: StockState | 'ALL' }) {
  const where: Prisma.PurchaseWhereInput = {}
  if (options?.stockState && options.stockState !== 'ALL') {
    where.stockState = options.stockState
  }

  const [aggregate, statusCounts, rawAggregate, processedAggregate] = await Promise.all([
    db.purchase.aggregate({
      where,
      _sum: {
        totalWeightKg: true,
        equivalentBags: true,
        totalAmount: true,
        amountPaid: true,
        amountDue: true,
      },
      _count: {
        id: true,
      },
    }),
    db.purchase.groupBy({
      by: ['paymentStatus'],
      where,
      _count: {
        id: true,
      },
    }),
    db.purchase.aggregate({
      where: { stockState: 'RAW' },
      _sum: {
        totalWeightKg: true,
        equivalentBags: true,
        totalAmount: true,
        amountPaid: true,
        amountDue: true,
      },
      _count: {
        id: true,
      },
    }),
    db.purchase.aggregate({
      where: { stockState: 'PROCESSED' },
      _sum: {
        totalWeightKg: true,
        equivalentBags: true,
        totalAmount: true,
        amountPaid: true,
        amountDue: true,
      },
      _count: {
        id: true,
      },
    }),
  ])

  const countsByStatus = {
    UNPAID: 0,
    PARTIAL: 0,
    PAID: 0,
  }

  for (const sc of statusCounts) {
    countsByStatus[sc.paymentStatus] = sc._count.id
  }

  return {
    totalWeightKg: Number(aggregate._sum.totalWeightKg || 0),
    totalEquivalentBags: Number(aggregate._sum.equivalentBags || 0),
    totalAmount: Number(aggregate._sum.totalAmount || 0),
    totalPaid: Number(aggregate._sum.amountPaid || 0),
    totalDue: Number(aggregate._sum.amountDue || 0),
    totalPurchasesCount: aggregate._count.id || 0,
    unpaidCount: countsByStatus.UNPAID,
    partialCount: countsByStatus.PARTIAL,
    paidCount: countsByStatus.PAID,

    // Differentiated Raw metrics (43 kg standard)
    rawWeightKg: Number(rawAggregate._sum.totalWeightKg || 0),
    rawEquivalentBags: Number(rawAggregate._sum.equivalentBags || 0),
    rawTotalAmount: Number(rawAggregate._sum.totalAmount || 0),
    rawPaid: Number(rawAggregate._sum.amountPaid || 0),
    rawDue: Number(rawAggregate._sum.amountDue || 0),
    rawCount: rawAggregate._count.id || 0,

    // Differentiated Processed metrics (50 kg standard)
    processedWeightKg: Number(processedAggregate._sum.totalWeightKg || 0),
    processedEquivalentBags: Number(processedAggregate._sum.equivalentBags || 0),
    processedTotalAmount: Number(processedAggregate._sum.totalAmount || 0),
    processedPaid: Number(processedAggregate._sum.amountPaid || 0),
    processedDue: Number(processedAggregate._sum.amountDue || 0),
    processedCount: processedAggregate._count.id || 0,
  }
}

export async function getSupplierBalances(options?: { search?: string }) {
  const supplierPurchases = await db.purchase.groupBy({
    by: ['supplierId'],
    _sum: {
      totalWeightKg: true,
      equivalentBags: true,
      totalAmount: true,
      amountPaid: true,
      amountDue: true,
    },
    _count: {
      id: true,
    },
  })

  if (supplierPurchases.length === 0) {
    return []
  }

  const supplierIds = supplierPurchases.map((sp) => sp.supplierId)
  const contacts = await db.contact.findMany({
    where: { id: { in: supplierIds } },
  })

  const contactMap = new Map(contacts.map((c) => [c.id, c]))

  let balances = supplierPurchases.map((sp) => {
    const contact = contactMap.get(sp.supplierId)
    return {
      supplierId: sp.supplierId,
      supplierName: contact?.name || 'Unknown Supplier',
      phone: contact?.phone || '',
      location: contact?.location || '',
      contactType: contact?.contactType || 'FARMER',
      totalPurchasesCount: sp._count.id,
      totalWeightKg: Number(sp._sum.totalWeightKg || 0),
      totalEquivalentBags: Number(sp._sum.equivalentBags || 0),
      totalPurchasedAmount: Number(sp._sum.totalAmount || 0),
      totalAmountPaid: Number(sp._sum.amountPaid || 0),
      totalAmountDue: Number(sp._sum.amountDue || 0),
    }
  })

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim().toLowerCase()
    balances = balances.filter(
      (b) =>
        b.supplierName.toLowerCase().includes(term) ||
        b.phone.toLowerCase().includes(term) ||
        b.location.toLowerCase().includes(term)
    )
  }

  // Sort by total amount due descending (most urgent payables first)
  return balances.sort((a, b) => b.totalAmountDue - a.totalAmountDue)
}

export async function getDistinctVarieties(): Promise<string[]> {
  try {
    const [purchaseVarieties, stockVarieties] = await Promise.all([
      db.purchase.findMany({ select: { variety: true }, distinct: ['variety'] }),
      db.stock.findMany({ select: { variety: true }, distinct: ['variety'] }),
    ])

    const set = new Set<string>()
    for (const p of purchaseVarieties) {
      if (p.variety && p.variety.trim()) set.add(p.variety.trim())
    }
    for (const s of stockVarieties) {
      if (s.variety && s.variety.trim()) set.add(s.variety.trim())
    }

    return Array.from(set).sort()
  } catch (error) {
    console.error('Error fetching distinct varieties:', error)
    return []
  }
}

