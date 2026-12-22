import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { PaymentStatus, Prisma, StockState } from '@prisma/client'

export async function getPurchases(options?: {
  supplierId?: string
  paymentStatus?: string
  stockState?: StockState | 'ALL'
  search?: string
  limit?: number
}) {
  const context = await getTenantContext()
  const where: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
  }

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
      procurementTrip: true,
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
  const context = await getTenantContext()
  const purchase = await db.purchase.findFirst({
    where: { id, tenantId: context.tenantId },
    include: {
      supplier: true,
      broker: true,
      procurementTrip: true,
      payments: {
        orderBy: { paymentDate: 'desc' },
      },
      physicalBags: {
        orderBy: { bagNumber: 'asc' },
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
  const context = await getTenantContext()
  const where: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
  }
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
      where: { tenantId: context.tenantId, stockState: 'RAW' },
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
      where: { tenantId: context.tenantId, stockState: 'PROCESSED' },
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
  const context = await getTenantContext()
  const supplierPurchases = await db.purchase.groupBy({
    by: ['supplierId'],
    where: { tenantId: context.tenantId },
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
    where: { id: { in: supplierIds }, tenantId: context.tenantId },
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
  const context = await getTenantContext()
  try {
    const [purchaseVarieties, stockVarieties] = await Promise.all([
      db.purchase.findMany({ where: { tenantId: context.tenantId }, select: { variety: true }, distinct: ['variety'] }),
      db.stock.findMany({ where: { tenantId: context.tenantId }, select: { variety: true }, distinct: ['variety'] }),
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

export async function getFarmerProcurementProfile(contactId: string, overrideTenantId?: string) {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const contact = await db.contact.findFirst({
    where: { id: contactId, tenantId },
  })

  if (!contact) return null

  const purchases = await db.purchase.findMany({
    where: { supplierId: contactId, tenantId },
    include: {
      procurementTrip: true,
      payments: { orderBy: { paymentDate: 'desc' } },
    },
    orderBy: { purchaseDate: 'desc' },
  })

  const totalPurchases = purchases.length
  let totalWeightKg = 0
  let totalEquivalentBags = 0
  let totalAmount = 0
  let amountPaid = 0
  let amountDue = 0
  let sampleTestedCount = 0
  let totalKernelPercentage = 0
  const qualityMap: Record<string, { count: number; totalKg: number }> = {}
  const villageSet = new Set<string>()

  for (const p of purchases) {
    const kg = Number(p.totalWeightKg)
    const bags = Number(p.equivalentBags)
    const amt = Number(p.totalAmount)
    const paid = Number(p.amountPaid)
    const due = Number(p.amountDue)

    totalWeightKg += kg
    totalEquivalentBags += bags
    totalAmount += amt
    amountPaid += paid
    amountDue += due

    if (p.sampleTested && p.kernelPercentage !== null) {
      sampleTestedCount++
      totalKernelPercentage += Number(p.kernelPercentage)
    }

    const q = p.quality?.trim() || 'Not recorded'
    if (!qualityMap[q]) {
      qualityMap[q] = { count: 0, totalKg: 0 }
    }
    qualityMap[q].count++
    qualityMap[q].totalKg += kg

    const v = p.village?.trim() || contact.location?.trim()
    if (v) villageSet.add(v)
  }

  const avgRatePerBag = totalEquivalentBags > 0 ? Math.round((totalAmount / totalEquivalentBags) * 100) / 100 : 0
  const avgKernelPercentage =
    sampleTestedCount > 0 ? Math.round((totalKernelPercentage / sampleTestedCount) * 100) / 100 : null

  const qualityDistribution = Object.entries(qualityMap).map(([grade, data]) => ({
    grade,
    count: data.count,
    totalKg: data.totalKg,
    percentage: totalWeightKg > 0 ? Math.round((data.totalKg / totalWeightKg) * 1000) / 10 : 0,
  }))

  const serializedPurchases = purchases.map((p) => ({
    ...p,
    totalWeightKg: Number(p.totalWeightKg),
    referenceBagWeightKg: Number(p.referenceBagWeightKg),
    equivalentBags: Number(p.equivalentBags),
    ratePerBag: Number(p.ratePerBag),
    totalAmount: Number(p.totalAmount),
    amountPaid: Number(p.amountPaid),
    amountDue: Number(p.amountDue),
    sampleWeightGrams: p.sampleWeightGrams !== null ? Number(p.sampleWeightGrams) : null,
    kernelWeightGrams: p.kernelWeightGrams !== null ? Number(p.kernelWeightGrams) : null,
    kernelPercentage: p.kernelPercentage !== null ? Number(p.kernelPercentage) : null,
    payments: p.payments.map((pm) => ({
      ...pm,
      amount: Number(pm.amount),
    })),
  }))

  return {
    contact,
    totalPurchases,
    totalWeightKg,
    totalEquivalentBags,
    totalAmount,
    amountPaid,
    amountDue,
    avgRatePerBag,
    sampleTestedCount,
    avgKernelPercentage,
    qualityDistribution,
    villageHistory: Array.from(villageSet),
    lastPurchaseDate: purchases.length > 0 ? purchases[0].purchaseDate : null,
    purchases: serializedPurchases,
  }
}

export type VillageSummaryItem = {
  village: string
  isUnknown: boolean
  totalPurchases: number
  totalWeightKg: number
  totalEquivalentBags: number
  totalAmount: number
  avgRatePerBag: number
  uniqueFarmersCount: number
  farmers: Array<{ id: string; name: string; phone: string | null }>
  sampleTestedCount: number
  avgKernelPercentage: number | null
  qualityBreakdown: Record<string, number>
  latestPurchaseDate: Date | null
  tripsCount: number
  totalTripCost: number
  avgTripCostPerKg: number | null
}

export async function getVillagesProcurementSummary(options?: {
  search?: string
  fromDate?: string
  toDate?: string
  quality?: string
}): Promise<VillageSummaryItem[]> {
  const context = await getTenantContext()
  const where: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
  }

  if (options?.fromDate || options?.toDate) {
    where.purchaseDate = {}
    if (options.fromDate) where.purchaseDate.gte = new Date(options.fromDate)
    if (options.toDate) where.purchaseDate.lte = new Date(options.toDate)
  }

  if (options?.quality && options.quality !== 'ALL') {
    where.quality = options.quality
  }

  const purchases = await db.purchase.findMany({
    where,
    include: {
      supplier: {
        select: { id: true, name: true, phone: true, location: true },
      },
    },
    orderBy: { purchaseDate: 'desc' },
  })

  const villageMap = new Map<string, {
    village: string
    isUnknown: boolean
    totalPurchases: number
    totalWeightKg: number
    totalEquivalentBags: number
    totalAmount: number
    farmersMap: Map<string, { id: string; name: string; phone: string | null }>
    sampleTestedCount: number
    totalKernelPercentage: number
    qualityBreakdown: Record<string, number>
    latestPurchaseDate: Date | null
  }>()

  for (const p of purchases) {
    const rawVillage = p.village?.trim() || p.supplier?.location?.trim()
    const isUnknown = !rawVillage || rawVillage.toLowerCase() === 'unknown'
    const villageKey = isUnknown ? 'Unknown / Not recorded' : rawVillage

    if (!villageMap.has(villageKey)) {
      villageMap.set(villageKey, {
        village: villageKey,
        isUnknown,
        totalPurchases: 0,
        totalWeightKg: 0,
        totalEquivalentBags: 0,
        totalAmount: 0,
        farmersMap: new Map(),
        sampleTestedCount: 0,
        totalKernelPercentage: 0,
        qualityBreakdown: {},
        latestPurchaseDate: null,
      })
    }

    const item = villageMap.get(villageKey)!
    const kg = Number(p.totalWeightKg)
    const bags = Number(p.equivalentBags)
    const amt = Number(p.totalAmount)

    item.totalPurchases += 1
    item.totalWeightKg += kg
    item.totalEquivalentBags += bags
    item.totalAmount += amt

    if (p.supplier) {
      item.farmersMap.set(p.supplier.id, {
        id: p.supplier.id,
        name: p.supplier.name,
        phone: p.supplier.phone,
      })
    }

    if (p.sampleTested && p.kernelPercentage !== null) {
      item.sampleTestedCount += 1
      item.totalKernelPercentage += Number(p.kernelPercentage)
    }

    const q = p.quality?.trim() || 'Not recorded'
    item.qualityBreakdown[q] = (item.qualityBreakdown[q] || 0) + kg

    if (!item.latestPurchaseDate || p.purchaseDate > item.latestPurchaseDate) {
      item.latestPurchaseDate = p.purchaseDate
    }
  }

  // Aggregate procurement trips & attributable operating costs by village
  const trips = await db.procurementTrip.findMany({
    where: { tenantId: context.tenantId },
    include: {
      expenses: {
        select: { amount: true },
      },
    },
  })

  const tripStatsByVillage = new Map<string, { tripsCount: number; totalTripCost: number }>()
  for (const t of trips) {
    const vKey = t.village.trim()
    let cost = 0
    for (const exp of t.expenses) {
      cost += Number(exp.amount)
    }
    const curr = tripStatsByVillage.get(vKey) || { tripsCount: 0, totalTripCost: 0 }
    curr.tripsCount += 1
    curr.totalTripCost += cost
    tripStatsByVillage.set(vKey, curr)
  }

  let result: VillageSummaryItem[] = Array.from(villageMap.values()).map((v) => {
    const avgRatePerBag =
      v.totalEquivalentBags > 0
        ? Math.round((v.totalAmount / v.totalEquivalentBags) * 100) / 100
        : 0
    const avgKernelPercentage =
      v.sampleTestedCount > 0
        ? Math.round((v.totalKernelPercentage / v.sampleTestedCount) * 100) / 100
        : null

    const tripStats = tripStatsByVillage.get(v.village) || { tripsCount: 0, totalTripCost: 0 }
    const avgTripCostPerKg =
      v.totalWeightKg > 0 && tripStats.totalTripCost > 0
        ? Math.round((tripStats.totalTripCost / v.totalWeightKg) * 100) / 100
        : null

    return {
      village: v.village,
      isUnknown: v.isUnknown,
      totalPurchases: v.totalPurchases,
      totalWeightKg: Math.round(v.totalWeightKg * 100) / 100,
      totalEquivalentBags: Math.round(v.totalEquivalentBags * 100) / 100,
      totalAmount: Math.round(v.totalAmount * 100) / 100,
      avgRatePerBag,
      uniqueFarmersCount: v.farmersMap.size,
      farmers: Array.from(v.farmersMap.values()),
      sampleTestedCount: v.sampleTestedCount,
      avgKernelPercentage,
      qualityBreakdown: v.qualityBreakdown,
      latestPurchaseDate: v.latestPurchaseDate,
      tripsCount: tripStats.tripsCount,
      totalTripCost: Math.round(tripStats.totalTripCost * 100) / 100,
      avgTripCostPerKg,
    }
  })

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim().toLowerCase()
    result = result.filter((v) => v.village.toLowerCase().includes(term))
  }

  // Sort known villages by totalWeightKg descending, keep Unknown at the bottom
  return result.sort((a, b) => {
    if (a.isUnknown) return 1
    if (b.isUnknown) return -1
    return b.totalWeightKg - a.totalWeightKg
  })
}

export async function getVillageProcurementDetail(
  villageName: string,
  options?: { fromDate?: string; toDate?: string; quality?: string }
) {
  const context = await getTenantContext()
  const decodedVillage = decodeURIComponent(villageName).trim()
  const isUnknown = decodedVillage.toLowerCase().includes('unknown') || decodedVillage.toLowerCase().includes('not recorded')

  const where: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
  }

  if (options?.fromDate || options?.toDate) {
    where.purchaseDate = {}
    if (options.fromDate) where.purchaseDate.gte = new Date(options.fromDate)
    if (options.toDate) where.purchaseDate.lte = new Date(options.toDate)
  }

  if (options?.quality && options.quality !== 'ALL') {
    where.quality = options.quality
  }

  if (isUnknown) {
    where.AND = [
      { OR: [{ village: null }, { village: '' }, { village: { equals: 'Unknown', mode: 'insensitive' } }] },
      {
        supplier: {
          OR: [{ location: null }, { location: '' }, { location: { equals: 'Unknown', mode: 'insensitive' } }],
        },
      },
    ]
  } else {
    where.AND = [
      {
        OR: [
          { village: { equals: decodedVillage, mode: 'insensitive' } },
          {
            AND: [
              { OR: [{ village: null }, { village: '' }] },
              { supplier: { location: { equals: decodedVillage, mode: 'insensitive' } } },
            ],
          },
        ],
      },
    ]
  }

  const purchases = await db.purchase.findMany({
    where,
    include: {
      supplier: true,
      procurementTrip: true,
      payments: { orderBy: { paymentDate: 'desc' } },
    },
    orderBy: { purchaseDate: 'desc' },
  })

  let totalWeightKg = 0
  let totalEquivalentBags = 0
  let totalAmount = 0
  let amountPaid = 0
  let amountDue = 0
  let sampleTestedCount = 0
  let totalKernelPercentage = 0
  const farmersMap = new Map<string, { id: string; name: string; phone: string | null; location: string | null }>()
  const qualityMap: Record<string, { count: number; totalKg: number }> = {}

  for (const p of purchases) {
    const kg = Number(p.totalWeightKg)
    const bags = Number(p.equivalentBags)
    const amt = Number(p.totalAmount)

    totalWeightKg += kg
    totalEquivalentBags += bags
    totalAmount += amt
    amountPaid += Number(p.amountPaid)
    amountDue += Number(p.amountDue)

    if (p.supplier) {
      farmersMap.set(p.supplier.id, {
        id: p.supplier.id,
        name: p.supplier.name,
        phone: p.supplier.phone,
        location: p.supplier.location,
      })
    }

    if (p.sampleTested && p.kernelPercentage !== null) {
      sampleTestedCount++
      totalKernelPercentage += Number(p.kernelPercentage)
    }

    const q = p.quality?.trim() || 'Not recorded'
    if (!qualityMap[q]) {
      qualityMap[q] = { count: 0, totalKg: 0 }
    }
    qualityMap[q].count++
    qualityMap[q].totalKg += kg
  }

  const avgRatePerBag = totalEquivalentBags > 0 ? Math.round((totalAmount / totalEquivalentBags) * 100) / 100 : 0
  const avgKernelPercentage =
    sampleTestedCount > 0 ? Math.round((totalKernelPercentage / sampleTestedCount) * 100) / 100 : null

  const qualityDistribution = Object.entries(qualityMap).map(([grade, data]) => ({
    grade,
    count: data.count,
    totalKg: data.totalKg,
    percentage: totalWeightKg > 0 ? Math.round((data.totalKg / totalWeightKg) * 1000) / 10 : 0,
  }))

  return {
    village: isUnknown ? 'Unknown / Not recorded' : decodedVillage,
    isUnknown,
    totalPurchases: purchases.length,
    totalWeightKg: Math.round(totalWeightKg * 100) / 100,
    totalEquivalentBags: Math.round(totalEquivalentBags * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100,
    amountPaid: Math.round(amountPaid * 100) / 100,
    amountDue: Math.round(amountDue * 100) / 100,
    avgRatePerBag,
    uniqueFarmersCount: farmersMap.size,
    farmers: Array.from(farmersMap.values()),
    sampleTestedCount,
    avgKernelPercentage,
    qualityDistribution,
    latestPurchaseDate: purchases.length > 0 ? purchases[0].purchaseDate : null,
    purchases,
  }
}

export type ProcurementTripSummaryItem = {
  id: string
  tripNumber: string
  tripDate: Date
  village: string
  vehicle: string | null
  driver: string | null
  status: string
  notes: string | null
  purchasesCount: number
  totalWeightKg: number
  totalEquivalentBags: number
  totalPurchaseAmount: number
  suppliersInvolved: Array<{ id: string; name: string; phone: string | null }>
  transportExpense: number
  workerExpense: number
  fuelExpense: number
  otherExpense: number
  totalOperatingExpenses: number
  totalTripCost: number
}

export async function getProcurementTrips(options?: {
  village?: string
  fromDate?: string
  toDate?: string
}): Promise<ProcurementTripSummaryItem[]> {
  const context = await getTenantContext()
  const where: Prisma.ProcurementTripWhereInput = {
    tenantId: context.tenantId,
  }

  if (options?.village && options.village.trim() !== '') {
    where.village = { contains: options.village.trim(), mode: 'insensitive' }
  }

  if (options?.fromDate || options?.toDate) {
    where.tripDate = {}
    if (options.fromDate) where.tripDate.gte = new Date(options.fromDate)
    if (options.toDate) where.tripDate.lte = new Date(options.toDate)
  }

  const trips = await db.procurementTrip.findMany({
    where,
    include: {
      purchases: {
        include: {
          supplier: {
            select: { id: true, name: true, phone: true },
          },
        },
      },
      expenses: true,
    },
    orderBy: { tripDate: 'desc' },
  })

  return trips.map((trip) => {
    let totalWeightKg = 0
    let totalEquivalentBags = 0
    let totalPurchaseAmount = 0
    const supplierMap = new Map<string, { id: string; name: string; phone: string | null }>()

    for (const p of trip.purchases) {
      totalWeightKg += Number(p.totalWeightKg)
      totalEquivalentBags += Number(p.equivalentBags)
      totalPurchaseAmount += Number(p.totalAmount)
      if (p.supplier) {
        supplierMap.set(p.supplier.id, p.supplier)
      }
    }

    let transportExpense = 0
    let workerExpense = 0
    let fuelExpense = 0
    let otherExpense = 0

    for (const exp of trip.expenses) {
      const amt = Number(exp.amount)
      if (exp.category === 'TRANSPORT') transportExpense += amt
      else if (exp.category === 'LABOUR') workerExpense += amt
      else if (exp.category === 'FUEL') fuelExpense += amt
      else otherExpense += amt
    }

    const totalOperatingExpenses = transportExpense + workerExpense + fuelExpense + otherExpense
    const totalTripCost = totalPurchaseAmount + totalOperatingExpenses

    return {
      id: trip.id,
      tripNumber: trip.tripNumber,
      tripDate: trip.tripDate,
      village: trip.village,
      vehicle: trip.vehicle,
      driver: trip.driver,
      status: trip.status,
      notes: trip.notes,
      purchasesCount: trip.purchases.length,
      totalWeightKg: Math.round(totalWeightKg * 100) / 100,
      totalEquivalentBags: Math.round(totalEquivalentBags * 100) / 100,
      totalPurchaseAmount: Math.round(totalPurchaseAmount * 100) / 100,
      suppliersInvolved: Array.from(supplierMap.values()),
      transportExpense: Math.round(transportExpense * 100) / 100,
      workerExpense: Math.round(workerExpense * 100) / 100,
      fuelExpense: Math.round(fuelExpense * 100) / 100,
      otherExpense: Math.round(otherExpense * 100) / 100,
      totalOperatingExpenses: Math.round(totalOperatingExpenses * 100) / 100,
      totalTripCost: Math.round(totalTripCost * 100) / 100,
    }
  })
}

export async function getProcurementTripById(tripId: string) {
  const context = await getTenantContext()
  const trip = await db.procurementTrip.findFirst({
    where: { id: tripId, tenantId: context.tenantId },
    include: {
      purchases: {
        include: {
          supplier: true,
          payments: true,
        },
        orderBy: { purchaseDate: 'desc' },
      },
      expenses: {
        include: {
          payments: true,
        },
        orderBy: { expenseDate: 'desc' },
      },
    },
  })

  if (!trip) return null

  let totalWeightKg = 0
  let totalEquivalentBags = 0
  let totalPurchaseAmount = 0
  const supplierMap = new Map<string, { id: string; name: string; phone: string | null; location: string | null }>()

  for (const p of trip.purchases) {
    totalWeightKg += Number(p.totalWeightKg)
    totalEquivalentBags += Number(p.equivalentBags)
    totalPurchaseAmount += Number(p.totalAmount)
    if (p.supplier) {
      supplierMap.set(p.supplier.id, {
        id: p.supplier.id,
        name: p.supplier.name,
        phone: p.supplier.phone,
        location: p.supplier.location,
      })
    }
  }

  let transportExpense = 0
  let workerExpense = 0
  let fuelExpense = 0
  let otherExpense = 0

  for (const exp of trip.expenses) {
    const amt = Number(exp.amount)
    if (exp.category === 'TRANSPORT') transportExpense += amt
    else if (exp.category === 'LABOUR') workerExpense += amt
    else if (exp.category === 'FUEL') fuelExpense += amt
    else otherExpense += amt
  }

  const totalOperatingExpenses = transportExpense + workerExpense + fuelExpense + otherExpense
  const totalTripCost = totalPurchaseAmount + totalOperatingExpenses

  return {
    ...trip,
    purchasesCount: trip.purchases.length,
    totalWeightKg: Math.round(totalWeightKg * 100) / 100,
    totalEquivalentBags: Math.round(totalEquivalentBags * 100) / 100,
    totalPurchaseAmount: Math.round(totalPurchaseAmount * 100) / 100,
    suppliersInvolved: Array.from(supplierMap.values()),
    transportExpense: Math.round(transportExpense * 100) / 100,
    workerExpense: Math.round(workerExpense * 100) / 100,
    fuelExpense: Math.round(fuelExpense * 100) / 100,
    otherExpense: Math.round(otherExpense * 100) / 100,
    totalOperatingExpenses: Math.round(totalOperatingExpenses * 100) / 100,
    totalTripCost: Math.round(totalTripCost * 100) / 100,
  }
}

export type FarmerDirectoryItem = {
  id: string
  name: string
  phone: string | null
  location: string | null
  contactType: string
  totalPurchases: number
  totalWeightKg: number
  totalEquivalentBags: number
  totalAmount: number
  avgRatePerBag: number
  sampleTestedCount: number
  avgKernelPercentage: number | null
  lastPurchaseDate: Date | null
}

export async function getFarmersProcurementDirectory(options?: {
  search?: string
  village?: string
  quality?: string
  fromDate?: string
  toDate?: string
}): Promise<FarmerDirectoryItem[]> {
  const context = await getTenantContext()
  const whereContact: Prisma.ContactWhereInput = {
    tenantId: context.tenantId,
    OR: [
      { contactType: 'FARMER' },
      { contactType: 'BOTH' },
      { contactType: 'TRADER' },
      { suppliedPurchases: { some: {} } },
    ],
  }

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    whereContact.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { location: { contains: term, mode: 'insensitive' } },
    ]
  }

  if (options?.village && options.village.trim() !== '') {
    whereContact.location = { contains: options.village.trim(), mode: 'insensitive' }
  }

  const contacts = await db.contact.findMany({
    where: whereContact,
    include: {
      suppliedPurchases: {
        where: {
          tenantId: context.tenantId,
          ...(options?.quality && options.quality !== 'ALL' ? { quality: options.quality } : {}),
          ...(options?.fromDate || options?.toDate
            ? {
                purchaseDate: {
                  ...(options.fromDate ? { gte: new Date(options.fromDate) } : {}),
                  ...(options.toDate ? { lte: new Date(options.toDate) } : {}),
                },
              }
            : {}),
        },
        orderBy: { purchaseDate: 'desc' },
      },
    },
    orderBy: { name: 'asc' },
  })

  return contacts.map((c) => {
    let totalWeightKg = 0
    let totalEquivalentBags = 0
    let totalAmount = 0
    let sampleTestedCount = 0
    let totalKernelPercentage = 0

    for (const p of c.suppliedPurchases) {
      totalWeightKg += Number(p.totalWeightKg)
      totalEquivalentBags += Number(p.equivalentBags)
      totalAmount += Number(p.totalAmount)
      if (p.sampleTested && p.kernelPercentage !== null) {
        sampleTestedCount++
        totalKernelPercentage += Number(p.kernelPercentage)
      }
    }

    const avgRatePerBag =
      totalEquivalentBags > 0
        ? Math.round((totalAmount / totalEquivalentBags) * 100) / 100
        : 0
    const avgKernelPercentage =
      sampleTestedCount > 0
        ? Math.round((totalKernelPercentage / sampleTestedCount) * 100) / 100
        : null

    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      location: c.location,
      contactType: c.contactType,
      totalPurchases: c.suppliedPurchases.length,
      totalWeightKg: Math.round(totalWeightKg * 100) / 100,
      totalEquivalentBags: Math.round(totalEquivalentBags * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
      avgRatePerBag,
      sampleTestedCount,
      avgKernelPercentage,
      lastPurchaseDate: c.suppliedPurchases.length > 0 ? c.suppliedPurchases[0].purchaseDate : null,
    }
  })
}

export type UnlinkedPurchaseItem = {
  id: string
  purchaseNumber: string
  purchaseDate: string
  supplier: {
    id: string
    name: string
  }
  variety: string
  equivalentBags: number
  totalAmount: number
}

export async function getUnlinkedPurchases(): Promise<UnlinkedPurchaseItem[]> {
  const context = await getTenantContext()
  const purchases = await db.purchase.findMany({
    where: { procurementTripId: null, tenantId: context.tenantId },
    include: {
      supplier: {
        select: { id: true, name: true },
      },
    },
    orderBy: { purchaseDate: 'desc' },
  })

  return purchases.map((p) => ({
    id: p.id,
    purchaseNumber: p.purchaseNumber,
    purchaseDate: p.purchaseDate.toISOString(),
    supplier: {
      id: p.supplier.id,
      name: p.supplier.name,
    },
    variety: p.variety,
    equivalentBags: Number(p.equivalentBags),
    totalAmount: Number(p.totalAmount),
  }))
}

export type UnlinkedExpenseItem = {
  id: string
  expenseDate: string
  category: string
  description: string
  amount: number
}

export async function getUnlinkedExpenses(): Promise<UnlinkedExpenseItem[]> {
  const context = await getTenantContext()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expenseDelegate = (db as any).expense
  const expenses = await expenseDelegate.findMany({
    where: { procurementTripId: null, tenantId: context.tenantId },
    orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return expenses.map((e: any) => ({
    id: e.id,
    expenseDate: (e.expenseDate instanceof Date ? e.expenseDate : new Date(e.expenseDate)).toISOString(),
    category: e.category,
    description: e.description,
    amount: Number(e.amount),
  }))
}


