import { db } from '@/lib/db'
import {
  ProfitReportFilters,
  ProfitReportData,
  SalesReportFilters,
  SalesReportData,
  PurchasesReportFilters,
  PurchasesReportData,
  StockReportFilters,
  StockReportData,
  ProcessingReportFilters,
  ProcessingReportData,
  SalesCustomerBreakdown,
  SalesGradeBreakdown,
  PurchasesSupplierBreakdown,
  PurchasesSourceBreakdown,
  PurchasesStateBreakdown,
  StockLocationBreakdown,
} from './types'
import { resolveDateRange } from './rules'
import { Prisma, SourceType, StockState, MillType, PaymentStatus, ProcessingStatus } from '@prisma/client'

/**
 * 1. PROFIT & OPERATIONAL MARGIN REPORT
 * Provides the owner with an operational profit and margin estimate.
 * Formula: Sales Revenue - (Procurement Costs + Recorded Milling Fees + Worker Compensation + Operating Expenses)
 * Clearly marked as an operational estimate, not formal tax or GAAP P&L.
 */
export async function getProfitReport(filters: ProfitReportFilters = {}): Promise<ProfitReportData> {
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  // Sales Query
  const salesWhere: Prisma.SaleWhereInput = dateFilter ? { saleDate: dateFilter } : {}
  const sales = await db.sale.findMany({
    where: salesWhere,
    include: {
      items: { select: { quantityKg: true } },
    },
  })

  let totalSalesRevenue = 0
  let cashCollected = 0
  let floatingReceivables = 0
  let totalKgSold = 0

  for (const s of sales) {
    totalSalesRevenue += Number(s.totalAmount)
    cashCollected += Number(s.amountPaid)
    floatingReceivables += Number(s.amountDue)
    for (const item of s.items) {
      totalKgSold += Number(item.quantityKg)
    }
  }

  // Purchases Query
  const purchasesWhere: Prisma.PurchaseWhereInput = dateFilter ? { purchaseDate: dateFilter } : {}
  const purchases = await db.purchase.findMany({
    where: purchasesWhere,
    select: {
      totalAmount: true,
      amountPaid: true,
      amountDue: true,
      totalWeightKg: true,
    },
  })

  let totalPurchaseCost = 0
  let cashPaidPurchases = 0
  let floatingPayables = 0
  let totalKgPurchased = 0

  for (const p of purchases) {
    totalPurchaseCost += Number(p.totalAmount)
    cashPaidPurchases += Number(p.amountPaid)
    floatingPayables += Number(p.amountDue)
    totalKgPurchased += Number(p.totalWeightKg)
  }

  // Processing Fees Query (Recorded milling fees from completed processing runs)
  const processingWhere: Prisma.ProcessingWhereInput = {
    status: 'COMPLETED',
    ...(dateFilter ? { processingDate: dateFilter } : {}),
  }
  const processingRuns = await db.processing.findMany({
    where: processingWhere,
    select: { processingCost: true },
  })

  let totalProcessingFees = 0
  for (const run of processingRuns) {
    if (run.processingCost) {
      totalProcessingFees += Number(run.processingCost)
    }
  }

  // Worker Payments (Labour wages & salaries)
  const workerPaymentWhere: Prisma.WorkerPaymentWhereInput = dateFilter ? { paymentDate: dateFilter } : {}
  const workerPayments = await db.workerPayment.findMany({
    where: workerPaymentWhere,
    select: { amount: true },
  })

  let totalLabourWages = 0
  for (const wp of workerPayments) {
    totalLabourWages += Number(wp.amount)
  }

  // Direct Operating Expenses (Mill rent, fuel, transport, etc.)
  const expenseWhere: Prisma.ExpenseWhereInput = dateFilter ? { expenseDate: dateFilter } : {}
  const expenses = await db.expense.findMany({
    where: expenseWhere,
  })

  const expenseCategoryTotals: Record<string, number> = {
    MILL_RENT: 0,
    TRANSPORT: 0,
    FUEL: 0,
    PROCESSING: 0,
    LABOUR: 0,
    OTHER: 0,
  }

  let totalOperatingExpenses = 0
  for (const exp of expenses) {
    const amount = Number(exp.amount)
    totalOperatingExpenses += amount
    const cat = exp.category as string
    if (expenseCategoryTotals[cat] !== undefined) {
      expenseCategoryTotals[cat] += amount
    } else {
      expenseCategoryTotals.OTHER += amount
    }
  }

  // Combined operational cost
  const totalOperatingCosts = totalPurchaseCost + totalProcessingFees + totalLabourWages + totalOperatingExpenses
  const netOperationalMargin = totalSalesRevenue - totalOperatingCosts
  const netOperationalMarginPercentage =
    totalSalesRevenue > 0 ? (netOperationalMargin / totalSalesRevenue) * 100 : 0

  const totalCashOutflows = cashPaidPurchases + totalProcessingFees + totalLabourWages + totalOperatingExpenses
  const cashRealizedMargin = cashCollected - totalCashOutflows

  const expenseBreakdown = [
    { category: 'PURCHASES', label: 'Groundnut Procurement', amount: Math.round(totalPurchaseCost) },
    { category: 'MILLING', label: 'External Milling Fees', amount: Math.round(totalProcessingFees) },
    { category: 'LABOUR_WAGES', label: 'Worker Wages & Salaries', amount: Math.round(totalLabourWages) },
    { category: 'MILL_RENT', label: 'Mill Rent', amount: Math.round(expenseCategoryTotals.MILL_RENT) },
    { category: 'TRANSPORT', label: 'Transport & Freight', amount: Math.round(expenseCategoryTotals.TRANSPORT) },
    { category: 'FUEL', label: 'Fuel / Diesel', amount: Math.round(expenseCategoryTotals.FUEL) },
    { category: 'OTHER', label: 'Other Operating Expenses', amount: Math.round(expenseCategoryTotals.OTHER + expenseCategoryTotals.LABOUR + expenseCategoryTotals.PROCESSING) },
  ].filter((item) => item.amount > 0)

  return {
    period: filters.period || 'THIS_MONTH',
    dateRange,
    sales: {
      totalRevenue: Math.round(totalSalesRevenue),
      cashCollected: Math.round(cashCollected),
      floatingReceivables: Math.round(floatingReceivables),
      salesCount: sales.length,
      totalKgSold: Math.round(totalKgSold * 1000) / 1000,
    },
    procurement: {
      totalCost: Math.round(totalPurchaseCost),
      cashPaid: Math.round(cashPaidPurchases),
      floatingPayables: Math.round(floatingPayables),
      purchasesCount: purchases.length,
      totalKgPurchased: Math.round(totalKgPurchased * 1000) / 1000,
    },
    operations: {
      processingFees: Math.round(totalProcessingFees),
      labourWages: Math.round(totalLabourWages),
      operatingExpenses: Math.round(totalOperatingExpenses),
      totalExpenses: Math.round(totalProcessingFees + totalLabourWages + totalOperatingExpenses),
    },
    margins: {
      netOperationalMargin: Math.round(netOperationalMargin),
      netOperationalMarginPercentage: Math.round(netOperationalMarginPercentage * 10) / 10,
      cashRealizedMargin: Math.round(cashRealizedMargin),
    },
    expenseBreakdown,
  }
}

/**
 * 2. SALES REPORT
 * Filterable by Date Range, Customer, and Payment Status.
 * Breaks down revenue, received, due, and physical KG.
 */
export async function getSalesReport(filters: SalesReportFilters = {}): Promise<SalesReportData> {
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Prisma.SaleWhereInput = {}
  if (dateFilter) where.saleDate = dateFilter
  if (filters.customerId) where.customerId = filters.customerId
  if (filters.paymentStatus && filters.paymentStatus !== 'ALL') {
    where.paymentStatus = filters.paymentStatus as PaymentStatus
  }

  const sales = await db.sale.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      items: {
        include: { storageLocation: { select: { name: true } } },
      },
      payments: { select: { amount: true, paymentDate: true } },
    },
    orderBy: { saleDate: 'desc' },
  })

  let totalKg = 0
  let totalBags = 0
  let totalAmount = 0
  let amountReceived = 0
  let amountDue = 0

  const customerMap = new Map<string, SalesCustomerBreakdown>()
  const gradeMap = new Map<string, SalesGradeBreakdown>()

  const salesRows = sales.map((s) => {
    let saleKg = 0
    let saleBags = 0
    const gradeNames: string[] = []

    for (const item of s.items) {
      const kg = Number(item.quantityKg)
      const bags = Number(item.equivalentBags)
      const itemAmount = Number(item.amount)

      saleKg += kg
      saleBags += bags

      const gradeKey = `${item.quality || 'Standard'} - ${item.sizeGrade || 'Grade A'}`
      if (!gradeNames.includes(gradeKey)) gradeNames.push(gradeKey)

      const existingGrade = gradeMap.get(gradeKey)
      if (existingGrade) {
        existingGrade.totalKg += kg
        existingGrade.totalBags += bags
        existingGrade.totalAmount += itemAmount
      } else {
        gradeMap.set(gradeKey, {
          gradeKey,
          quality: item.quality || 'Standard',
          sizeGrade: item.sizeGrade || 'Grade A',
          totalKg: kg,
          totalBags: bags,
          totalAmount: itemAmount,
        })
      }
    }

    const saleTotal = Number(s.totalAmount)
    const salePaid = Number(s.amountPaid)
    const saleDue = Number(s.amountDue)

    totalKg += saleKg
    totalBags += saleBags
    totalAmount += saleTotal
    amountReceived += salePaid
    amountDue += saleDue

    // Customer Breakdown Map
    const custId = s.customerId
    const existingCust = customerMap.get(custId)
    if (existingCust) {
      existingCust.salesCount += 1
      existingCust.totalKg += saleKg
      existingCust.totalBags += saleBags
      existingCust.totalAmount += saleTotal
      existingCust.amountPaid += salePaid
      existingCust.amountDue += saleDue
    } else {
      customerMap.set(custId, {
        customerId: custId,
        customerName: s.customer?.name || 'Customer',
        salesCount: 1,
        totalKg: saleKg,
        totalBags: saleBags,
        totalAmount: saleTotal,
        amountPaid: salePaid,
        amountDue: saleDue,
      })
    }

    return {
      id: s.id,
      saleNumber: s.saleNumber,
      saleDate: s.saleDate,
      customerName: s.customer?.name || 'Customer',
      customerId: s.customerId,
      variety: s.items[0]?.variety || 'TMV-2',
      gradesSummary: gradeNames.join(', ') || 'Standard',
      totalWeightKg: Math.round(saleKg * 1000) / 1000,
      totalBags: Math.round(saleBags * 100) / 100,
      totalAmount: Math.round(saleTotal),
      amountPaid: Math.round(salePaid),
      amountDue: Math.round(saleDue),
      paymentStatus: s.paymentStatus,
    }
  })

  return {
    period: filters.period || 'THIS_MONTH',
    dateRange,
    totals: {
      salesCount: sales.length,
      totalKg: Math.round(totalKg * 1000) / 1000,
      totalBags: Math.round(totalBags * 100) / 100,
      totalAmount: Math.round(totalAmount),
      amountReceived: Math.round(amountReceived),
      amountDue: Math.round(amountDue),
    },
    customerBreakdown: Array.from(customerMap.values()).sort((a, b) => b.totalAmount - a.totalAmount),
    gradeBreakdown: Array.from(gradeMap.values()).sort((a, b) => b.totalKg - a.totalKg),
    sales: salesRows,
  }
}

/**
 * 3. PURCHASES REPORT
 * Filterable by Date Range, Supplier, Source Type (Farmer/Broker/Trader), and Stock State (Raw/Processed).
 */
export async function getPurchasesReport(filters: PurchasesReportFilters = {}): Promise<PurchasesReportData> {
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Prisma.PurchaseWhereInput = {}
  if (dateFilter) where.purchaseDate = dateFilter
  if (filters.supplierId) where.supplierId = filters.supplierId
  if (filters.sourceType && filters.sourceType !== 'ALL') {
    where.sourceType = filters.sourceType as SourceType
  }
  if (filters.stockState && filters.stockState !== 'ALL') {
    where.stockState = filters.stockState as StockState
  }
  if (filters.paymentStatus && filters.paymentStatus !== 'ALL') {
    where.paymentStatus = filters.paymentStatus as PaymentStatus
  }

  const purchases = await db.purchase.findMany({
    where,
    include: {
      supplier: { select: { id: true, name: true, contactType: true } },
      broker: { select: { id: true, name: true } },
    },
    orderBy: { purchaseDate: 'desc' },
  })

  let totalKg = 0
  let totalBags = 0
  let totalAmount = 0
  let amountPaid = 0
  let amountDue = 0

  const supplierMap = new Map<string, PurchasesSupplierBreakdown>()
  const sourceMap = new Map<SourceType, PurchasesSourceBreakdown>([
    ['DIRECT_FARMER', { sourceType: 'DIRECT_FARMER', label: 'Direct Farmer', purchasesCount: 0, totalKg: 0, totalBags: 0, totalAmount: 0 }],
    ['BROKER', { sourceType: 'BROKER', label: 'Via Broker', purchasesCount: 0, totalKg: 0, totalBags: 0, totalAmount: 0 }],
    ['OTHER_TRADER', { sourceType: 'OTHER_TRADER', label: 'Other Trader', purchasesCount: 0, totalKg: 0, totalBags: 0, totalAmount: 0 }],
  ])

  const stateMap = new Map<StockState, PurchasesStateBreakdown>([
    ['RAW', { stockState: 'RAW', label: 'Raw Pods in Shell', purchasesCount: 0, totalKg: 0, totalBags: 0, totalAmount: 0 }],
    ['PROCESSED', { stockState: 'PROCESSED', label: 'Processed Kernels', purchasesCount: 0, totalKg: 0, totalBags: 0, totalAmount: 0 }],
  ])

  const purchaseRows = purchases.map((p) => {
    const kg = Number(p.totalWeightKg)
    const bags = Number(p.equivalentBags)
    const pTotal = Number(p.totalAmount)
    const pPaid = Number(p.amountPaid)
    const pDue = Number(p.amountDue)

    totalKg += kg
    totalBags += bags
    totalAmount += pTotal
    amountPaid += pPaid
    amountDue += pDue

    // Supplier Breakdown
    const sId = p.supplierId
    const existingSupp = supplierMap.get(sId)
    if (existingSupp) {
      existingSupp.purchasesCount += 1
      existingSupp.totalKg += kg
      existingSupp.totalBags += bags
      existingSupp.totalAmount += pTotal
      existingSupp.amountPaid += pPaid
      existingSupp.amountDue += pDue
    } else {
      supplierMap.set(sId, {
        supplierId: sId,
        supplierName: p.supplier?.name || 'Supplier',
        contactType: p.supplier?.contactType || 'FARMER',
        purchasesCount: 1,
        totalKg: kg,
        totalBags: bags,
        totalAmount: pTotal,
        amountPaid: pPaid,
        amountDue: pDue,
      })
    }

    // Source Breakdown
    const src = sourceMap.get(p.sourceType)
    if (src) {
      src.purchasesCount += 1
      src.totalKg += kg
      src.totalBags += bags
      src.totalAmount += pTotal
    }

    // State Breakdown
    const st = stateMap.get(p.stockState)
    if (st) {
      st.purchasesCount += 1
      st.totalKg += kg
      st.totalBags += bags
      st.totalAmount += pTotal
    }

    const qualityGrade = p.stockState === 'PROCESSED'
      ? `${p.quality || 'Standard'} (${p.sizeGrade || 'Grade A'})`
      : null

    return {
      id: p.id,
      purchaseNumber: p.purchaseNumber,
      purchaseDate: p.purchaseDate,
      supplierName: p.supplier?.name || 'Supplier',
      supplierId: p.supplierId,
      sourceType: p.sourceType,
      brokerName: p.broker?.name,
      variety: p.variety,
      stockState: p.stockState,
      qualityGrade,
      totalWeightKg: Math.round(kg * 1000) / 1000,
      referenceBagWeightKg: Number(p.referenceBagWeightKg),
      equivalentBags: Math.round(bags * 100) / 100,
      ratePerBag: Number(p.ratePerBag),
      totalAmount: Math.round(pTotal),
      amountPaid: Math.round(pPaid),
      amountDue: Math.round(pDue),
      paymentStatus: p.paymentStatus,
    }
  })

  return {
    period: filters.period || 'THIS_MONTH',
    dateRange,
    totals: {
      purchasesCount: purchases.length,
      totalKg: Math.round(totalKg * 1000) / 1000,
      totalBags: Math.round(totalBags * 100) / 100,
      totalAmount: Math.round(totalAmount),
      amountPaid: Math.round(amountPaid),
      amountDue: Math.round(amountDue),
    },
    supplierBreakdown: Array.from(supplierMap.values()).sort((a, b) => b.totalAmount - a.totalAmount),
    sourceBreakdown: Array.from(sourceMap.values()).filter((s) => s.purchasesCount > 0),
    stateBreakdown: Array.from(stateMap.values()).filter((s) => s.purchasesCount > 0),
    purchases: purchaseRows,
  }
}

/**
 * 4. CURRENT STOCK REPORT
 * Live inventory snapshot organized by storage room / godown, stock state (RAW/PROCESSED), variety, and grade.
 */
export async function getStockReport(filters: StockReportFilters = {}): Promise<StockReportData> {
  const where: Prisma.StockWhereInput = {
    quantityKg: { gt: 0 },
  }

  if (filters.storageLocationId) {
    where.storageLocationId = filters.storageLocationId
  }
  if (filters.stockState && filters.stockState !== 'ALL') {
    where.status = filters.stockState as StockState
  }
  if (filters.variety) {
    where.variety = filters.variety
  }

  const stocks = await db.stock.findMany({
    where,
    include: {
      storageLocation: { select: { id: true, name: true } },
      sourcePurchase: {
        select: {
          purchaseNumber: true,
          supplier: { select: { name: true } },
        },
      },
      sourceProcessingOutput: {
        select: {
          processing: { select: { processingNumber: true } },
        },
      },
    },
    orderBy: [{ status: 'asc' }, { variety: 'asc' }],
  })

  let totalRawKg = 0
  let totalRawBags = 0
  let totalProcessedKg = 0
  let totalProcessedBags = 0

  const locationMap = new Map<string, StockLocationBreakdown>()

  const stockRows = stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)

    if (s.status === 'RAW') {
      totalRawKg += kg
      totalRawBags += bags
    } else {
      totalProcessedKg += kg
      totalProcessedBags += bags
    }

    const locId = s.storageLocationId
    const locName = s.storageLocation?.name || 'Storage Room'
    const existingLoc = locationMap.get(locId)
    if (existingLoc) {
      if (s.status === 'RAW') {
        existingLoc.rawKg += kg
        existingLoc.rawBags += bags
      } else {
        existingLoc.processedKg += kg
        existingLoc.processedBags += bags
      }
      existingLoc.totalKg += kg
    } else {
      locationMap.set(locId, {
        locationId: locId,
        locationName: locName,
        rawKg: s.status === 'RAW' ? kg : 0,
        rawBags: s.status === 'RAW' ? bags : 0,
        processedKg: s.status === 'PROCESSED' ? kg : 0,
        processedBags: s.status === 'PROCESSED' ? bags : 0,
        totalKg: kg,
      })
    }

    let sourceInfo = 'Opening Stock'
    if (s.sourcePurchase) {
      sourceInfo = `Purchase ${s.sourcePurchase.purchaseNumber} (${s.sourcePurchase.supplier?.name || 'Supplier'})`
    } else if (s.sourceProcessingOutput?.processing) {
      sourceInfo = `Milling ${s.sourceProcessingOutput.processing.processingNumber}`
    }

    return {
      id: s.id,
      locationName: locName,
      variety: s.variety,
      status: s.status,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
      quantityKg: Math.round(kg * 1000) / 1000,
      equivalentBags: Math.round(bags * 100) / 100,
      sourceInfo,
      lastUpdated: s.updatedAt,
    }
  })

  return {
    totals: {
      totalRawKg: Math.round(totalRawKg * 1000) / 1000,
      totalRawBags: Math.round(totalRawBags * 100) / 100,
      totalProcessedKg: Math.round(totalProcessedKg * 1000) / 1000,
      totalProcessedBags: Math.round(totalProcessedBags * 100) / 100,
      totalCombinedKg: Math.round((totalRawKg + totalProcessedKg) * 1000) / 1000,
      totalActiveLots: stocks.length,
      locationsCount: locationMap.size,
    },
    locationBreakdown: Array.from(locationMap.values()).sort((a, b) => b.totalKg - a.totalKg),
    stockItems: stockRows,
  }
}

/**
 * 5. PROCESSING REPORT
 * Shows actual milling operations, recorded input vs output KG, mill types, and recorded fees.
 * Non-negotiable rule: No invented yield or loss formulas.
 */
export async function getProcessingReport(filters: ProcessingReportFilters = {}): Promise<ProcessingReportData> {
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Prisma.ProcessingWhereInput = {}
  if (dateFilter) where.processingDate = dateFilter
  if (filters.millType && filters.millType !== 'ALL') {
    where.millType = filters.millType as MillType
  }
  if (filters.status && filters.status !== 'ALL') {
    where.status = filters.status as ProcessingStatus
  }

  const runs = await db.processing.findMany({
    where,
    include: {
      sourceStock: { select: { variety: true } },
      outputs: {
        select: {
          quality: true,
          sizeGrade: true,
          quantityKg: true,
          equivalentBags: true,
        },
      },
    },
    orderBy: { processingDate: 'desc' },
  })

  let totalInputKg = 0
  let totalInputBags = 0
  let totalOutputKg = 0
  let totalOutputBags = 0
  let totalProcessingCost = 0

  const millTypeMap = new Map<MillType, { millType: MillType; label: string; runsCount: number; inputKg: number; outputKg: number; cost: number }>([
    ['OWN_MILL', { millType: 'OWN_MILL', label: 'Own Mill Facility', runsCount: 0, inputKg: 0, outputKg: 0, cost: 0 }],
    ['MONTHLY_RENTED_MILL', { millType: 'MONTHLY_RENTED_MILL', label: 'Monthly Rented Mill', runsCount: 0, inputKg: 0, outputKg: 0, cost: 0 }],
    ['EXTERNAL_MILL', { millType: 'EXTERNAL_MILL', label: 'External Mill (Custom Job)', runsCount: 0, inputKg: 0, outputKg: 0, cost: 0 }],
  ])

  const runRows = runs.map((r) => {
    const inKg = Number(r.inputQuantityKg)
    const inBags = Number(r.inputEquivalentBags)
    const cost = r.processingCost ? Number(r.processingCost) : 0

    let outKg = 0
    let outBags = 0
    const outDescriptions: string[] = []

    for (const o of r.outputs) {
      const oKg = Number(o.quantityKg)
      const oBags = Number(o.equivalentBags)
      outKg += oKg
      outBags += oBags
      outDescriptions.push(`${o.quality} ${o.sizeGrade}: ${Math.round(oKg)}kg`)
    }

    totalInputKg += inKg
    totalInputBags += inBags
    totalOutputKg += outKg
    totalOutputBags += outBags
    totalProcessingCost += cost

    const mt = millTypeMap.get(r.millType)
    if (mt) {
      mt.runsCount += 1
      mt.inputKg += inKg
      mt.outputKg += outKg
      mt.cost += cost
    }

    return {
      id: r.id,
      processingNumber: r.processingNumber,
      processingDate: r.processingDate,
      millType: r.millType,
      externalMillName: r.externalMillName,
      status: r.status,
      inputVariety: r.sourceStock?.variety || 'TMV-2',
      inputKg: Math.round(inKg * 1000) / 1000,
      inputBags: Math.round(inBags * 100) / 100,
      outputKg: Math.round(outKg * 1000) / 1000,
      outputBags: Math.round(outBags * 100) / 100,
      processingCost: cost > 0 ? Math.round(cost) : null,
      outputsSummary: outDescriptions.join(', ') || 'None recorded yet',
    }
  })

  return {
    period: filters.period || 'THIS_MONTH',
    dateRange,
    totals: {
      runsCount: runs.length,
      totalInputKg: Math.round(totalInputKg * 1000) / 1000,
      totalInputBags: Math.round(totalInputBags * 100) / 100,
      totalOutputKg: Math.round(totalOutputKg * 1000) / 1000,
      totalOutputBags: Math.round(totalOutputBags * 100) / 100,
      totalProcessingCost: Math.round(totalProcessingCost),
    },
    millTypeBreakdown: Array.from(millTypeMap.values()).filter((m) => m.runsCount > 0),
    runs: runRows,
  }
}
