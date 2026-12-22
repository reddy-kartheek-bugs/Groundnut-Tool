import { getTenantContext } from '@/lib/tenant'
import { db } from '@/lib/db'
import { Prisma, PaymentStatus } from '@prisma/client'

export interface TripExpenseBreakdownItem {
  id: string
  expenseDate: Date
  category: string
  description: string
  amount: number // Incurred
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
  paymentMethod: string
  workerId: string | null
  workerName: string | null
  notes: string | null
}

export interface TripWorkerWageItem {
  expenseId: string
  workerId: string | null
  workerName: string
  workDate: Date
  amountIncurred: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
  notes: string | null
}

export interface TripPhysicalBagItem {
  id: string
  bagNumber: number
  weightKg: number
  notes: string | null
}

export interface TripPurchaseItem {
  id: string
  purchaseNumber: string
  purchaseDate: Date
  supplierId: string
  supplierName: string
  supplierPhone: string | null
  village: string | null
  variety: string
  quality: string | null
  sizeGrade: string | null
  stockState: string
  totalWeightKg: number
  referenceBagWeightKg: number
  equivalentBags: number
  ratePerBag: number
  totalAmount: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
  brokerId: string | null
  brokerName: string | null
  sampleTested: boolean
  kernelPercentage: number | null
  physicalBagsCount: number
  physicalBags: TripPhysicalBagItem[]
  avgPhysicalBagWeightKg: number
}

export interface ProcurementTripCostAnalysisData {
  trip: {
    id: string
    tripNumber: string
    tripDate: Date
    village: string
    vehicle: string | null
    driver: string | null
    fuelIncluded: boolean
    driverIncluded: boolean
    status: string
    notes: string | null
    createdAt: Date
    updatedAt: Date
  }

  // Purchases Overview
  purchases: TripPurchaseItem[]
  purchasesCount: number
  suppliersCount: number
  totalPurchasedKg: number
  totalReferenceBags: number // 43 KG raw reference
  totalPhysicalBags: number // Actual count of physical bags weighed
  tripAvgPhysicalBagWeightKg: number // totalPurchasedKg / totalPhysicalBags
  rawPurchasesWeightKg: number
  rawReferenceBags: number
  processedPurchasesWeightKg: number
  processedReferenceBags: number
  totalPurchaseValue: number // Groundnut purchase value

  // Trip Operating Costs Categorization (No double-counting)
  costs: {
    vehicleRentalCost: number
    separateFuelCost: number
    fuelIncludedInVehicleRental: boolean
    separateDriverCost: number
    driverIncludedInVehicleRental: boolean
    workerLabourCost: number
    otherExpensesCost: number
    totalTripCost: number // Sum of all actual trip operating expenses
    allInLandedOutlay: number // Purchase value + Total trip cost
  }

  // Analytical Metrics (Cost per unit)
  metrics: {
    costPerKg: number // totalTripCost / totalPurchasedKg
    costPerReferenceBag: number // totalTripCost / (totalPurchasedKg / 43)
    effectiveLandedCostPerBag: number // allInLandedOutlay / totalReferenceBags
    avgPurchasePricePerKg: number // totalPurchaseValue / totalPurchasedKg
    avgPurchasePricePerBag: number // totalPurchaseValue / totalReferenceBags
  }

  // Detailed Expense Lists
  expenses: TripExpenseBreakdownItem[]
  workers: TripWorkerWageItem[]

  // Payment Status (Incurred vs Paid distinction)
  payments: {
    // Sourcing / Groundnut payments to suppliers
    purchasesIncurred: number
    purchasesPaid: number
    purchasesDue: number
    purchasesPaymentStatus: PaymentStatus | 'N/A'

    // Trip operating expenses payments
    tripCostIncurred: number
    tripCostPaid: number
    tripCostDue: number
    tripCostPaymentStatus: PaymentStatus | 'N/A'

    // Worker wages breakdown
    workerWagesIncurred: number
    workerWagesPaid: number
    workerWagesDue: number
    workerPaymentStatus: PaymentStatus | 'N/A'
  }

  // Related Records
  related: {
    suppliers: Array<{ id: string; name: string; phone: string | null; village: string | null }>
    storageLocations: Array<{ id: string; name: string }>
  }

  // Profitability Traceability
  profitability: {
    isSolePurchase: boolean
    allocationStatus: 'SOLE_PURCHASE_DIRECT' | 'UNAVAILABLE' | 'NO_PURCHASES'
    allocatedCost: number | null
    solePurchaseId: string | null
    solePurchaseNumber: string | null
    allocationMessage: string
  }
}

/**
 * Categorize a single trip expense into exactly one cost bucket to guarantee zero double counting.
 */
function categorizeExpense(
  exp: {
    category: string
    description: string
    notes: string | null
  }
): 'VEHICLE' | 'FUEL' | 'DRIVER' | 'LABOUR' | 'OTHER' {
  const cat = exp.category.toUpperCase()
  const desc = (exp.description || '').toLowerCase()
  const notes = (exp.notes || '').toLowerCase()
  const text = `${desc} ${notes}`

  if (cat === 'LABOUR') {
    // If explicitly tagged as driver bhatta in a labour category
    if (text.includes('driver') || text.includes('bhatta') || text.includes('batta')) {
      return 'DRIVER'
    }
    return 'LABOUR'
  }

  if (cat === 'FUEL') {
    return 'FUEL'
  }

  if (cat === 'TRANSPORT') {
    // If transport description specifies driver only
    if (text.includes('driver wage') || text.includes('driver bhatta') || text.includes('driver batta')) {
      return 'DRIVER'
    }
    return 'VEHICLE'
  }

  // Category OTHER or anything else
  if (text.includes('driver') || text.includes('bhatta') || text.includes('batta')) {
    return 'DRIVER'
  }

  if (text.includes('diesel') || text.includes('petrol') || text.includes('fuel')) {
    return 'FUEL'
  }

  if (text.includes('vehicle') || text.includes('lorry') || text.includes('auto') || text.includes('van') || text.includes('hire') || text.includes('freight')) {
    return 'VEHICLE'
  }

  return 'OTHER'
}

/**
 * Fetch and calculate complete Procurement Trip Cost Analysis
 */
export async function getProcurementTripCostAnalysis(
  tripId: string,
  overrideTenantId?: string
): Promise<ProcurementTripCostAnalysisData | null> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const trip = await db.procurementTrip.findFirst({
    where: { id: tripId, tenantId },
    include: {
      purchases: {
        include: {
          supplier: true,
          broker: true,
          storageLocation: true,
          payments: true,
          physicalBags: {
            orderBy: { bagNumber: 'asc' },
          },
        },
        orderBy: { purchaseDate: 'asc' },
      },
      expenses: {
        include: {
          payments: true,
        },
        orderBy: { expenseDate: 'asc' },
      },
    },
  })

  if (!trip) return null

  // 1. Process Purchases
  let totalPurchasedKg = 0
  let totalReferenceBags = 0
  let totalPhysicalBags = 0
  let rawPurchasesWeightKg = 0
  let rawReferenceBags = 0
  let processedPurchasesWeightKg = 0
  let processedReferenceBags = 0
  let totalPurchaseValue = 0
  let purchasesIncurred = 0
  let purchasesPaid = 0
  let purchasesDue = 0

  const supplierMap = new Map<string, { id: string; name: string; phone: string | null; village: string | null }>()
  const locationMap = new Map<string, { id: string; name: string }>()

  const purchaseItems: TripPurchaseItem[] = trip.purchases.map((p) => {
    const kg = Number(p.totalWeightKg)
    const refBags = Number(p.equivalentBags) // Already calculated with reference weight
    const amount = Number(p.totalAmount)
    const paid = Number(p.amountPaid)
    const due = Number(p.amountDue)

    totalPurchasedKg += kg
    totalReferenceBags += refBags
    totalPurchaseValue += amount
    purchasesIncurred += amount
    purchasesPaid += paid
    purchasesDue += due

    // Process individual physical bags
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bags: TripPhysicalBagItem[] = ((p as any).physicalBags || []).map((b: any) => ({
      id: b.id,
      bagNumber: b.bagNumber,
      weightKg: Number(b.weightKg),
      notes: b.notes || null,
    }))
    const physicalBagsCount = bags.length
    const avgPhysicalBagWeightKg =
      physicalBagsCount > 0 ? Math.round((kg / physicalBagsCount) * 1000) / 1000 : 0
    totalPhysicalBags += physicalBagsCount

    if (p.stockState === 'RAW') {
      rawPurchasesWeightKg += kg
      rawReferenceBags += refBags
    } else {
      processedPurchasesWeightKg += kg
      processedReferenceBags += refBags
    }

    if (p.supplier) {
      supplierMap.set(p.supplier.id, {
        id: p.supplier.id,
        name: p.supplier.name,
        phone: p.supplier.phone,
        village: p.supplier.location,
      })
    }

    if (p.storageLocation) {
      locationMap.set(p.storageLocation.id, {
        id: p.storageLocation.id,
        name: p.storageLocation.name,
      })
    }

    return {
      id: p.id,
      purchaseNumber: p.purchaseNumber,
      purchaseDate: p.purchaseDate,
      supplierId: p.supplierId,
      supplierName: p.supplier.name,
      supplierPhone: p.supplier.phone,
      village: p.village || p.supplier.location || null,
      variety: p.variety,
      quality: p.quality,
      sizeGrade: p.sizeGrade,
      stockState: p.stockState,
      totalWeightKg: kg,
      referenceBagWeightKg: Number(p.referenceBagWeightKg),
      equivalentBags: refBags,
      ratePerBag: Number(p.ratePerBag),
      totalAmount: amount,
      amountPaid: paid,
      amountDue: due,
      paymentStatus: p.paymentStatus,
      brokerId: p.brokerId,
      brokerName: p.broker?.name || null,
      sampleTested: p.sampleTested,
      kernelPercentage: p.kernelPercentage !== null ? Number(p.kernelPercentage) : null,
      physicalBagsCount,
      physicalBags: bags,
      avgPhysicalBagWeightKg,
    }
  })

  // 2. Process Expenses and Categorize with Zero Double-Counting
  const workerIds = Array.from(
    new Set(
      trip.expenses
        .map((e) => (e as { workerId?: string | null }).workerId)
        .filter((id): id is string => Boolean(id))
    )
  )

  const workers = workerIds.length > 0
    ? await db.worker.findMany({
        where: { id: { in: workerIds }, tenantId },
        select: { id: true, name: true, phone: true },
      })
    : []

  const workerMap = new Map(workers.map((w) => [w.id, w]))

  let vehicleRentalCost = 0
  let separateFuelCost = 0
  let separateDriverCost = 0
  let workerLabourCost = 0
  let otherExpensesCost = 0

  let tripCostIncurred = 0
  let tripCostPaid = 0
  let tripCostDue = 0

  let workerWagesIncurred = 0
  let workerWagesPaid = 0
  let workerWagesDue = 0

  const expenseItems: TripExpenseBreakdownItem[] = []
  const workerItems: TripWorkerWageItem[] = []

  for (const exp of trip.expenses) {
    const amt = Number(exp.amount)
    const paid = Number(exp.amountPaid)
    const due = Number(exp.amountDue)

    tripCostIncurred += amt
    tripCostPaid += paid
    tripCostDue += due

    const bucket = categorizeExpense({
      category: exp.category,
      description: exp.description,
      notes: exp.notes,
    })

    const expWorkerId = (exp as { workerId?: string | null }).workerId || null
    const linkedWorker = expWorkerId ? workerMap.get(expWorkerId) : null
    const workerName = linkedWorker?.name || exp.description || 'Hamali Worker'

    if (bucket === 'VEHICLE') {
      vehicleRentalCost += amt
    } else if (bucket === 'FUEL') {
      separateFuelCost += amt
    } else if (bucket === 'DRIVER') {
      separateDriverCost += amt
    } else if (bucket === 'LABOUR') {
      workerLabourCost += amt
      workerWagesIncurred += amt
      workerWagesPaid += paid
      workerWagesDue += due

      workerItems.push({
        expenseId: exp.id,
        workerId: expWorkerId,
        workerName,
        workDate: exp.expenseDate,
        amountIncurred: amt,
        amountPaid: paid,
        amountDue: due,
        paymentStatus: exp.paymentStatus,
        notes: exp.notes,
      })
    } else {
      otherExpensesCost += amt
    }

    expenseItems.push({
      id: exp.id,
      expenseDate: exp.expenseDate,
      category: exp.category,
      description: exp.description,
      amount: amt,
      amountPaid: paid,
      amountDue: due,
      paymentStatus: exp.paymentStatus,
      paymentMethod: exp.paymentMethod,
      workerId: expWorkerId,
      workerName: linkedWorker?.name || null,
      notes: exp.notes,
    })
  }

  const totalTripCost = Math.round((vehicleRentalCost + separateFuelCost + separateDriverCost + workerLabourCost + otherExpensesCost) * 100) / 100
  const allInLandedOutlay = Math.round((totalPurchaseValue + totalTripCost) * 100) / 100

  // 3. Cost Metrics (Actual KG is the source of truth)
  const costPerKg = totalPurchasedKg > 0
    ? Math.round((totalTripCost / totalPurchasedKg) * 100) / 100
    : 0

  const costPerReferenceBag = totalReferenceBags > 0
    ? Math.round((totalTripCost / totalReferenceBags) * 100) / 100
    : 0

  const effectiveLandedCostPerBag = totalReferenceBags > 0
    ? Math.round((allInLandedOutlay / totalReferenceBags) * 100) / 100
    : 0

  const avgPurchasePricePerKg = totalPurchasedKg > 0
    ? Math.round((totalPurchaseValue / totalPurchasedKg) * 100) / 100
    : 0

  const avgPurchasePricePerBag = totalReferenceBags > 0
    ? Math.round((totalPurchaseValue / totalReferenceBags) * 100) / 100
    : 0

  // 4. Payment Status Determination
  let purchasesPaymentStatus: PaymentStatus | 'N/A' = 'N/A'
  if (trip.purchases.length > 0) {
    if (purchasesDue === 0) purchasesPaymentStatus = 'PAID'
    else if (purchasesPaid > 0) purchasesPaymentStatus = 'PARTIAL'
    else purchasesPaymentStatus = 'UNPAID'
  }

  let tripCostPaymentStatus: PaymentStatus | 'N/A' = 'N/A'
  if (trip.expenses.length > 0) {
    if (tripCostDue === 0) tripCostPaymentStatus = 'PAID'
    else if (tripCostPaid > 0) tripCostPaymentStatus = 'PARTIAL'
    else tripCostPaymentStatus = 'UNPAID'
  }

  let workerPaymentStatus: PaymentStatus | 'N/A' = 'N/A'
  if (workerItems.length > 0) {
    if (workerWagesDue === 0) workerPaymentStatus = 'PAID'
    else if (workerWagesPaid > 0) workerPaymentStatus = 'PARTIAL'
    else workerPaymentStatus = 'UNPAID'
  }

  // 5. Profitability Traceability Rule
  // When a trip has exactly 1 purchase: 100% of trip costs apply to that purchase without guessing.
  // When a trip has multiple purchases: DO NOT invent an allocation method. Mark as UNAVAILABLE.
  let isSolePurchase = false
  let allocationStatus: 'SOLE_PURCHASE_DIRECT' | 'UNAVAILABLE' | 'NO_PURCHASES' = 'NO_PURCHASES'
  let allocatedCost: number | null = null
  let solePurchaseId: string | null = null
  let solePurchaseNumber: string | null = null
  let allocationMessage = ''

  if (purchaseItems.length === 1) {
    isSolePurchase = true
    allocationStatus = 'SOLE_PURCHASE_DIRECT'
    allocatedCost = totalTripCost
    solePurchaseId = purchaseItems[0].id
    solePurchaseNumber = purchaseItems[0].purchaseNumber
    allocationMessage = `100% of trip operating expenses (₹${totalTripCost.toLocaleString('en-IN')}) are directly attributable to sole purchase ${purchaseItems[0].purchaseNumber}.`
  } else if (purchaseItems.length > 1) {
    isSolePurchase = false
    allocationStatus = 'UNAVAILABLE'
    allocatedCost = null
    allocationMessage = `Purchase-level allocation unavailable (trip contains ${purchaseItems.length} purchases; total trip expenses: ₹${totalTripCost.toLocaleString('en-IN')} tracked at trip level).`
  } else {
    isSolePurchase = false
    allocationStatus = 'NO_PURCHASES'
    allocatedCost = null
    allocationMessage = 'No purchases currently linked to this procurement trip.'
  }

  return {
    trip: {
      id: trip.id,
      tripNumber: trip.tripNumber,
      tripDate: trip.tripDate,
      village: trip.village,
      vehicle: trip.vehicle,
      driver: trip.driver,
      fuelIncluded: trip.fuelIncluded,
      driverIncluded: trip.driverIncluded,
      status: trip.status,
      notes: trip.notes,
      createdAt: trip.createdAt,
      updatedAt: trip.updatedAt,
    },
    purchases: purchaseItems,
    purchasesCount: purchaseItems.length,
    suppliersCount: supplierMap.size,
    totalPurchasedKg: Math.round(totalPurchasedKg * 100) / 100,
    totalReferenceBags: Math.round(totalReferenceBags * 100) / 100,
    totalPhysicalBags,
    tripAvgPhysicalBagWeightKg:
      totalPhysicalBags > 0 ? Math.round((totalPurchasedKg / totalPhysicalBags) * 1000) / 1000 : 0,
    rawPurchasesWeightKg: Math.round(rawPurchasesWeightKg * 1000) / 1000,
    rawReferenceBags: Math.round(rawReferenceBags * 10000) / 10000,
    processedPurchasesWeightKg: Math.round(processedPurchasesWeightKg * 1000) / 1000,
    processedReferenceBags: Math.round(processedReferenceBags * 10000) / 10000,
    totalPurchaseValue: Math.round(totalPurchaseValue * 100) / 100,
    costs: {
      vehicleRentalCost: Math.round(vehicleRentalCost * 100) / 100,
      separateFuelCost: Math.round(separateFuelCost * 100) / 100,
      fuelIncludedInVehicleRental: trip.fuelIncluded,
      separateDriverCost: Math.round(separateDriverCost * 100) / 100,
      driverIncludedInVehicleRental: trip.driverIncluded,
      workerLabourCost: Math.round(workerLabourCost * 100) / 100,
      otherExpensesCost: Math.round(otherExpensesCost * 100) / 100,
      totalTripCost,
      allInLandedOutlay,
    },
    metrics: {
      costPerKg,
      costPerReferenceBag,
      effectiveLandedCostPerBag,
      avgPurchasePricePerKg,
      avgPurchasePricePerBag,
    },
    expenses: expenseItems,
    workers: workerItems,
    payments: {
      purchasesIncurred: Math.round(purchasesIncurred * 100) / 100,
      purchasesPaid: Math.round(purchasesPaid * 100) / 100,
      purchasesDue: Math.round(purchasesDue * 100) / 100,
      purchasesPaymentStatus,
      tripCostIncurred: Math.round(tripCostIncurred * 100) / 100,
      tripCostPaid: Math.round(tripCostPaid * 100) / 100,
      tripCostDue: Math.round(tripCostDue * 100) / 100,
      tripCostPaymentStatus,
      workerWagesIncurred: Math.round(workerWagesIncurred * 100) / 100,
      workerWagesPaid: Math.round(workerWagesPaid * 100) / 100,
      workerWagesDue: Math.round(workerWagesDue * 100) / 100,
      workerPaymentStatus,
    },
    related: {
      suppliers: Array.from(supplierMap.values()),
      storageLocations: Array.from(locationMap.values()),
    },
    profitability: {
      isSolePurchase,
      allocationStatus,
      allocatedCost,
      solePurchaseId,
      solePurchaseNumber,
      allocationMessage,
    },
  }
}

export interface ProcurementTripsListFilters {
  village?: string
  vehicle?: string
  driver?: string
  fromDate?: string
  toDate?: string
  minCost?: number
  maxCost?: number
  page?: number
  limit?: number
}

export interface ProcurementTripListItem {
  id: string
  tripNumber: string
  tripDate: Date
  village: string
  vehicle: string | null
  driver: string | null
  fuelIncluded: boolean
  driverIncluded: boolean
  status: string
  notes: string | null
  purchasesCount: number
  suppliersCount: number
  totalWeightKg: number
  totalReferenceBags: number
  totalPurchaseValue: number
  tripCost: number // Operating expenses
  allInLandedCost: number // Purchase value + trip cost
  costPerKg: number
  costPerReferenceBag: number
  outstandingDue: number // Trip operating expense due
  paymentStatus: PaymentStatus | 'N/A'
}

export interface ProcurementTripsListResult {
  trips: ProcurementTripListItem[]
  totalCount: number
  page: number
  limit: number
  totalPages: number
  summary: {
    totalTrips: number
    totalPurchasesCount: number
    totalVolumeKg: number
    totalReferenceBags: number
    totalPurchaseValue: number
    totalTripCost: number
    totalAllInCost: number
    totalOutstandingDue: number
    overallCostPerKg: number
  }
}

/**
 * Fetch paginated procurement trips list with rich cost analysis summary.
 */
export async function getProcurementTripsList(
  filters: ProcurementTripsListFilters = {}
): Promise<ProcurementTripsListResult> {
  const where: Prisma.ProcurementTripWhereInput = {}

  if (filters.village && filters.village.trim() !== '') {
    where.village = { contains: filters.village.trim(), mode: 'insensitive' }
  }

  if (filters.vehicle && filters.vehicle.trim() !== '') {
    where.vehicle = { contains: filters.vehicle.trim(), mode: 'insensitive' }
  }

  if (filters.driver && filters.driver.trim() !== '') {
    where.driver = { contains: filters.driver.trim(), mode: 'insensitive' }
  }

  if (filters.fromDate || filters.toDate) {
    where.tripDate = {}
    if (filters.fromDate) where.tripDate.gte = new Date(filters.fromDate)
    if (filters.toDate) where.tripDate.lte = new Date(filters.toDate)
  }

  // Load trips with purchases and expenses
  const { tenantId } = await getTenantContext()
  const allMatchingTrips = await db.procurementTrip.findMany({
    where: { ...where, tenantId },
    include: {
      purchases: {
        select: {
          id: true,
          supplierId: true,
          totalWeightKg: true,
          equivalentBags: true,
          totalAmount: true,
        },
      },
      expenses: {
        select: {
          id: true,
          amount: true,
          amountPaid: true,
          amountDue: true,
          paymentStatus: true,
        },
      },
    },
    orderBy: { tripDate: 'desc' },
  })

  // Map and compute metrics for each trip
  const computedList: ProcurementTripListItem[] = allMatchingTrips.map((trip) => {
    let totalWeightKg = 0
    let totalReferenceBags = 0
    let totalPurchaseValue = 0
    const supplierIds = new Set<string>()

    for (const p of trip.purchases) {
      totalWeightKg += Number(p.totalWeightKg)
      totalReferenceBags += Number(p.equivalentBags)
      totalPurchaseValue += Number(p.totalAmount)
      supplierIds.add(p.supplierId)
    }

    let tripCost = 0
    let paid = 0
    let due = 0

    for (const exp of trip.expenses) {
      tripCost += Number(exp.amount)
      paid += Number(exp.amountPaid)
      due += Number(exp.amountDue)
    }

    const allInLandedCost = totalPurchaseValue + tripCost
    const costPerKg = totalWeightKg > 0 ? Math.round((tripCost / totalWeightKg) * 100) / 100 : 0
    const costPerReferenceBag = totalReferenceBags > 0 ? Math.round((tripCost / totalReferenceBags) * 100) / 100 : 0

    let paymentStatus: PaymentStatus | 'N/A' = 'N/A'
    if (trip.expenses.length > 0) {
      if (due === 0) paymentStatus = 'PAID'
      else if (paid > 0) paymentStatus = 'PARTIAL'
      else paymentStatus = 'UNPAID'
    }

    return {
      id: trip.id,
      tripNumber: trip.tripNumber,
      tripDate: trip.tripDate,
      village: trip.village,
      vehicle: trip.vehicle,
      driver: trip.driver,
      fuelIncluded: trip.fuelIncluded,
      driverIncluded: trip.driverIncluded,
      status: trip.status,
      notes: trip.notes,
      purchasesCount: trip.purchases.length,
      suppliersCount: supplierIds.size,
      totalWeightKg: Math.round(totalWeightKg * 100) / 100,
      totalReferenceBags: Math.round(totalReferenceBags * 100) / 100,
      totalPurchaseValue: Math.round(totalPurchaseValue * 100) / 100,
      tripCost: Math.round(tripCost * 100) / 100,
      allInLandedCost: Math.round(allInLandedCost * 100) / 100,
      costPerKg,
      costPerReferenceBag,
      outstandingDue: Math.round(due * 100) / 100,
      paymentStatus,
    }
  })

  // Filter by cost range if provided
  let filteredList = computedList
  if (filters.minCost !== undefined && !isNaN(filters.minCost)) {
    filteredList = filteredList.filter((item) => item.tripCost >= (filters.minCost as number))
  }
  if (filters.maxCost !== undefined && !isNaN(filters.maxCost)) {
    filteredList = filteredList.filter((item) => item.tripCost <= (filters.maxCost as number))
  }

  // Summary Metrics over all filtered records
  let sumWeightKg = 0
  let sumReferenceBags = 0
  let sumPurchaseValue = 0
  let sumTripCost = 0
  let sumAllInCost = 0
  let sumOutstandingDue = 0
  let sumPurchasesCount = 0

  for (const item of filteredList) {
    sumWeightKg += item.totalWeightKg
    sumReferenceBags += item.totalReferenceBags
    sumPurchaseValue += item.totalPurchaseValue
    sumTripCost += item.tripCost
    sumAllInCost += item.allInLandedCost
    sumOutstandingDue += item.outstandingDue
    sumPurchasesCount += item.purchasesCount
  }

  const overallCostPerKg = sumWeightKg > 0 ? Math.round((sumTripCost / sumWeightKg) * 100) / 100 : 0

  // Pagination
  const totalCount = filteredList.length
  const limit = Math.max(1, filters.limit || 15)
  const totalPages = Math.ceil(totalCount / limit) || 1
  const page = Math.min(Math.max(1, filters.page || 1), totalPages)
  const startIndex = (page - 1) * limit
  const paginatedTrips = filteredList.slice(startIndex, startIndex + limit)

  return {
    trips: paginatedTrips,
    totalCount,
    page,
    limit,
    totalPages,
    summary: {
      totalTrips: totalCount,
      totalPurchasesCount: sumPurchasesCount,
      totalVolumeKg: Math.round(sumWeightKg * 100) / 100,
      totalReferenceBags: Math.round(sumReferenceBags * 100) / 100,
      totalPurchaseValue: Math.round(sumPurchaseValue * 100) / 100,
      totalTripCost: Math.round(sumTripCost * 100) / 100,
      totalAllInCost: Math.round(sumAllInCost * 100) / 100,
      totalOutstandingDue: Math.round(sumOutstandingDue * 100) / 100,
      overallCostPerKg,
    },
  }
}
