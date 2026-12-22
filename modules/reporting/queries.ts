import { db } from '@/lib/db'
import { getTenantContext, requireTenantAdmin } from '@/lib/tenant'
import {
  ReportPeriod,
  ProfitReportFilters,
  ProfitReportData,
  SalesReportFilters,
  SalesReportData,
  SalesReportReturnItem,
  PurchasesReportFilters,
  PurchasesReportData,
  StockReportFilters,
  StockReportData,
  ProcessingReportFilters,
  ProcessingReportData,
  ExpensesReportFilters,
  ExpensesReportData,
  ExpenseReportRow,
  SalesCustomerBreakdown,
  SalesGradeBreakdown,
  PurchasesSupplierBreakdown,
  PurchasesSourceBreakdown,
  PurchasesStateBreakdown,
  StockLocationBreakdown,
  TripCostReportFilters,
  TripCostReportData,
  TripCostReportRow,
  SupplierReportFilters,
  SupplierReportData,
  SupplierReportRow,
  VillageReportFilters,
  VillageProcurementReportData,
  VillageProcurementReportRow,
  CustomerReceivablesReportFilters,
  CustomerReceivablesReportData,
  CustomerReceivablesReportRow,
  RawStockReportData,
  RawStockReportRow,
  ProcessedStockReportData,
  ProcessedStockReportRow,
  StockMovementReportData,
  StockMovementReportRow,
  ProcessingOutputReportData,
  ProcessingOutputReportRow,
  PayablesReportData,
  PayablesReportRow,
  PurchasePaymentReportData,
  PurchasePaymentReportRow,
  SalesPaymentReportData,
  SalesPaymentReportRow,
  UnsoldStockValuationReportData,
  UnsoldStockValuationReportRow,
} from './types'
import { resolveDateRange } from './rules'
import { Prisma, SourceType, StockState, MillType, PaymentStatus, ProcessingStatus, ExpenseCategory, PaymentMethod } from '@prisma/client'
import {
  getMarketPrices,
  findApplicableMarketPrice,
  calculateLotValuation,
  getInventoryValuation,
} from '@/modules/inventory/valuation'

/**
 * 1. PROFIT & OPERATIONAL MARGIN REPORT
 * Provides the owner with an operational profit and margin estimate.
 * Formula: Sales Revenue - (Procurement Costs + Recorded Milling Fees + Worker Compensation + Operating Expenses)
 * Clearly marked as an operational estimate, not formal tax or GAAP P&L.
 */
export async function getProfitReport(filters: ProfitReportFilters = {}): Promise<ProfitReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  // Sales Query
  const salesWhere: Prisma.SaleWhereInput = {
    tenantId: context.tenantId,
    ...(dateFilter ? { saleDate: dateFilter } : {}),
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleModel = (db as any).sale
  const sales = await saleModel.findMany({
    where: salesWhere,
    include: {
      items: { select: { quantityKg: true } },
      returns: { select: { quantityKg: true, deductedAmount: true } },
    },
  })

  let totalSalesRevenue = 0
  let grossSalesRevenue = 0
  let returnedSalesDeduction = 0
  let cashCollected = 0
  let floatingReceivables = 0
  let totalKgSold = 0

  for (const s of sales) {
    const netTotal = Number(s.totalAmount)
    const retDeduction = (s.returns || []).reduce((sum: number, ret: { deductedAmount?: unknown }) => sum + Number(ret.deductedAmount || 0), 0)
    returnedSalesDeduction += retDeduction
    grossSalesRevenue += (netTotal + retDeduction)
    totalSalesRevenue += netTotal
    cashCollected += Number(s.amountPaid)
    floatingReceivables += Number(s.amountDue)
    const itemsKg = (s.items || []).reduce((sum: number, item: { quantityKg?: unknown }) => sum + Number(item.quantityKg || 0), 0)
    const returnedKg = (s.returns || []).reduce((sum: number, ret: { quantityKg?: unknown }) => sum + Number(ret.quantityKg || 0), 0)
    totalKgSold += Math.max(0, itemsKg - returnedKg)
  }

  // Purchases Query
  const purchasesWhere: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
    ...(dateFilter ? { purchaseDate: dateFilter } : {}),
  }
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
    tenantId: context.tenantId,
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
  const workerPaymentWhere: Prisma.WorkerPaymentWhereInput = {
    tenantId: context.tenantId,
    ...(dateFilter ? { paymentDate: dateFilter } : {}),
  }
  const workerPayments = await db.workerPayment.findMany({
    where: workerPaymentWhere,
    select: { amount: true },
  })

  let totalLabourWages = 0
  for (const wp of workerPayments) {
    totalLabourWages += Number(wp.amount)
  }

  // Direct Operating Expenses (Mill rent, fuel, transport, etc.)
  const expenseWhere: Prisma.ExpenseWhereInput = {
    tenantId: context.tenantId,
    ...(dateFilter ? { expenseDate: dateFilter } : {}),
  }
  const expenses = await db.expense.findMany({
    where: expenseWhere,
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expensePayments: any[] = await ((db as any).expensePayment || (db as any).ExpensePayment)?.findMany({
    where: {
      tenantId: context.tenantId,
      ...(dateFilter ? { paymentDate: dateFilter } : {}),
    },
    select: { amount: true },
  }) || []

  let totalOperatingExpensesPaid = 0
  for (const ep of expensePayments) {
    totalOperatingExpensesPaid += Number(ep.amount)
  }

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

  // Combined operational cost (Accrual basis: expenses incurred)
  const totalOperatingCosts = totalPurchaseCost + totalProcessingFees + totalLabourWages + totalOperatingExpenses
  const netOperationalMargin = totalSalesRevenue - totalOperatingCosts
  const netOperationalMarginPercentage =
    totalSalesRevenue > 0 ? (netOperationalMargin / totalSalesRevenue) * 100 : 0

  // Cash realized margin: actual cash collected minus actual cash paid out
  const totalCashOutflows = cashPaidPurchases + totalProcessingFees + totalLabourWages + totalOperatingExpensesPaid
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
    period: filters.period || 'ALL_TIME',
    dateRange,
    sales: {
      grossRevenue: Math.round(grossSalesRevenue),
      returnedDeduction: Math.round(returnedSalesDeduction),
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
      operatingExpensesIncurred: Math.round(totalOperatingExpenses),
      operatingExpensesPaid: Math.round(totalOperatingExpensesPaid),
      operatingExpensesDue: Math.round(Math.max(0, totalOperatingExpenses - totalOperatingExpensesPaid)),
      totalExpenses: Math.round(totalProcessingFees + totalLabourWages + totalOperatingExpenses),
      totalCashOutflows: Math.round(totalCashOutflows),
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
  const context = await getTenantContext()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Prisma.SaleWhereInput = {
    tenantId: context.tenantId,
  }
  if (dateFilter) where.saleDate = dateFilter
  if (filters.customerId) where.customerId = filters.customerId
  if (filters.paymentStatus && filters.paymentStatus !== 'ALL') {
    where.paymentStatus = filters.paymentStatus as PaymentStatus
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleDelegate = (db as any).sale
  const sales = await saleDelegate.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      items: {
        include: { storageLocation: { select: { name: true } } },
      },
      payments: { select: { amount: true, paymentDate: true } },
      returns: {
        include: {
          destinationLocation: { select: { name: true } },
        },
      },
    },
    orderBy: { saleDate: 'desc' },
  })

  let grossKg = 0
  let returnedKg = 0
  let totalKg = 0

  let grossBags = 0
  let returnedBags = 0
  let totalBags = 0

  let grossAmount = 0
  let returnedAmount = 0
  let totalAmount = 0

  let amountReceived = 0
  let amountDue = 0

  const customerMap = new Map<string, SalesCustomerBreakdown>()
  const gradeMap = new Map<string, SalesGradeBreakdown>()
  const reportReturns: SalesReportReturnItem[] = []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const salesRows = sales.map((s: any) => {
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

    // Process returns for this sale
    let saleReturnedKg = 0
    let saleReturnedBags = 0
    let saleReturnedAmount = 0

    for (const ret of s.returns || []) {
      const rKg = Number(ret.quantityKg || 0)
      const rBags = Number(ret.equivalentBags || 0)
      const rAmt = Number(ret.deductedAmount || 0)

      saleReturnedKg += rKg
      saleReturnedBags += rBags
      saleReturnedAmount += rAmt

      const gradeKey = `${ret.quality || 'Standard'} - ${ret.sizeGrade || 'Grade A'}`
      const existingGrade = gradeMap.get(gradeKey)
      if (existingGrade) {
        existingGrade.totalKg = Math.max(0, existingGrade.totalKg - rKg)
        existingGrade.totalBags = Math.max(0, existingGrade.totalBags - rBags)
        existingGrade.totalAmount = Math.max(0, existingGrade.totalAmount - rAmt)
      }

      reportReturns.push({
        id: ret.id,
        returnNumber: ret.returnNumber,
        returnDate: ret.returnDate,
        saleId: s.id,
        saleNumber: s.saleNumber,
        customerId: s.customerId,
        customerName: s.customer?.name || 'Customer',
        variety: ret.variety || 'TMV-2',
        quality: ret.quality || 'Standard',
        sizeGrade: ret.sizeGrade || 'Grade A',
        quantityKg: rKg,
        equivalentBags: rBags,
        ratePerBag: Number(ret.ratePerBag || 0),
        deductedAmount: rAmt,
        reason: ret.reason || '',
        userName: ret.userName || 'Admin',
        destinationLocationName: ret.destinationLocation?.name || 'Godown',
      })
    }

    const netSaleKg = Math.max(0, saleKg - saleReturnedKg)
    const netSaleBags = Math.max(0, saleBags - saleReturnedBags)

    const saleTotal = Number(s.totalAmount)
    const salePaid = Number(s.amountPaid)
    const saleDue = Number(s.amountDue)

    grossKg += saleKg
    returnedKg += saleReturnedKg
    totalKg += netSaleKg

    grossBags += saleBags
    returnedBags += saleReturnedBags
    totalBags += netSaleBags

    grossAmount += (saleTotal + saleReturnedAmount)
    returnedAmount += saleReturnedAmount
    totalAmount += saleTotal
    amountReceived += salePaid
    amountDue += saleDue

    // Customer Breakdown Map
    const custId = s.customerId
    const existingCust = customerMap.get(custId)
    if (existingCust) {
      existingCust.salesCount += 1
      existingCust.totalKg += netSaleKg
      existingCust.totalBags += netSaleBags
      existingCust.totalAmount += saleTotal
      existingCust.amountPaid += salePaid
      existingCust.amountDue += saleDue
    } else {
      customerMap.set(custId, {
        customerId: custId,
        customerName: s.customer?.name || 'Customer',
        salesCount: 1,
        totalKg: netSaleKg,
        totalBags: netSaleBags,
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
      totalWeightKg: Math.round(netSaleKg * 1000) / 1000,
      totalBags: Math.round(netSaleBags * 100) / 100,
      grossAmount: Math.round(saleTotal + saleReturnedAmount),
      returnedAmount: Math.round(saleReturnedAmount),
      hasReturns: saleReturnedAmount > 0,
      totalAmount: Math.round(saleTotal),
      amountPaid: Math.round(salePaid),
      amountDue: Math.round(saleDue),
      paymentStatus: s.paymentStatus,
    }
  })

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      salesCount: sales.length,
      grossAmount: Math.round(grossAmount),
      returnedAmount: Math.round(returnedAmount),
      totalAmount: Math.round(totalAmount),
      grossKg: Math.round(grossKg * 1000) / 1000,
      returnedKg: Math.round(returnedKg * 1000) / 1000,
      totalKg: Math.round(totalKg * 1000) / 1000,
      grossBags: Math.round(grossBags * 100) / 100,
      returnedBags: Math.round(returnedBags * 100) / 100,
      totalBags: Math.round(totalBags * 100) / 100,
      amountReceived: Math.round(amountReceived),
      amountDue: Math.round(amountDue),
    },
    customerBreakdown: Array.from(customerMap.values()).sort((a, b) => b.totalAmount - a.totalAmount),
    gradeBreakdown: Array.from(gradeMap.values()).sort((a, b) => b.totalKg - a.totalKg),
    returns: reportReturns.sort((a, b) => new Date(b.returnDate).getTime() - new Date(a.returnDate).getTime()),
    sales: salesRows,
  }
}

/**
 * 3. PURCHASES REPORT
 * Filterable by Date Range, Supplier, Source Type (Farmer/Broker/Trader), and Stock State (Raw/Processed).
 */
export async function getPurchasesReport(filters: PurchasesReportFilters = {}): Promise<PurchasesReportData> {
  const context = await getTenantContext()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
  }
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
    period: filters.period || 'ALL_TIME',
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
  const context = await requireTenantAdmin()
  const where: Prisma.StockWhereInput = {
    tenantId: context.tenantId,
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

  const [stocks, marketPrices] = await Promise.all([
    db.stock.findMany({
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
    }),
    getMarketPrices(200),
  ])

  let totalRawKg = 0
  let totalRawBags = 0
  let totalProcessedKg = 0
  let totalProcessedBags = 0
  let totalMinValuation = 0
  let totalMaxValuation = 0
  let totalAvgValuation = 0
  let valuedLotsCount = 0
  let unvaluedLotsCount = 0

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

    const applicablePrice = findApplicableMarketPrice(marketPrices, {
      stockState: s.status,
      variety: s.variety,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
    })
    const lotValuation = calculateLotValuation({
      marketPrice: applicablePrice,
      quantityKg: kg,
      equivalentBags: bags,
      stockState: s.status,
    })

    if (lotValuation.hasPrice && lotValuation.minValuation !== null && lotValuation.maxValuation !== null) {
      totalMinValuation += lotValuation.minValuation
      totalMaxValuation += lotValuation.maxValuation
      totalAvgValuation += lotValuation.avgValuation || 0
      valuedLotsCount++
    } else {
      unvaluedLotsCount++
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
      marketPriceRange:
        lotValuation.hasPrice && lotValuation.minRatePerBag !== null && lotValuation.maxRatePerBag !== null
          ? { min: lotValuation.minRatePerBag, max: lotValuation.maxRatePerBag }
          : null,
      estimatedValuation:
        lotValuation.hasPrice && lotValuation.minValuation !== null && lotValuation.maxValuation !== null
          ? { min: lotValuation.minValuation, max: lotValuation.maxValuation, avg: lotValuation.avgValuation || 0 }
          : null,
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
      totalMinValuation: Math.round(totalMinValuation),
      totalMaxValuation: Math.round(totalMaxValuation),
      totalAvgValuation: Math.round(totalAvgValuation),
      valuedLotsCount,
      unvaluedLotsCount,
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
  const context = await getTenantContext()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Prisma.ProcessingWhereInput = {
    tenantId: context.tenantId,
  }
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
      outputs: true,
    },
    orderBy: { processingDate: 'desc' },
  })

  let totalInputKg = 0
  let totalInputBags = 0
  let totalOutputKg = 0
  let totalOutputBags = 0
  let totalKernelKg = 0
  let totalKernelBags = 0
  let totalHuskKg = 0
  let totalHuskBags = 0
  let totalProcessingCost = 0

  const millTypeMap = new Map<MillType, { millType: MillType; label: string; runsCount: number; inputKg: number; outputKg: number; kernelKg: number; huskKg: number; cost: number }>([
    ['OWN_MILL', { millType: 'OWN_MILL', label: 'Own Mill Facility', runsCount: 0, inputKg: 0, outputKg: 0, kernelKg: 0, huskKg: 0, cost: 0 }],
    ['MONTHLY_RENTED_MILL', { millType: 'MONTHLY_RENTED_MILL', label: 'Monthly Rented Mill', runsCount: 0, inputKg: 0, outputKg: 0, kernelKg: 0, huskKg: 0, cost: 0 }],
    ['EXTERNAL_MILL', { millType: 'EXTERNAL_MILL', label: 'External Mill (Custom Job)', runsCount: 0, inputKg: 0, outputKg: 0, kernelKg: 0, huskKg: 0, cost: 0 }],
  ])

  const runRows = runs.map((r) => {
    const inKg = Number(r.inputQuantityKg)
    const inBags = Number(r.inputEquivalentBags)
    const cost = r.processingCost ? Number(r.processingCost) : 0

    let outKg = 0
    let outBags = 0
    let rKernelKg = 0
    let rKernelBags = 0
    let rHuskKg = 0
    let rHuskBags = 0
    const outDescriptions: string[] = []

    for (const o of r.outputs) {
      const oKg = Number(o.quantityKg)
      const oBags = Number(o.equivalentBags)
      outKg += oKg
      outBags += oBags

      if ((o as { outputType?: string }).outputType === 'HUSK') {
        rHuskKg += oKg
        rHuskBags += oBags
        outDescriptions.push(`Husk: ${Math.round(oKg)}kg (${Math.round(oBags * 10) / 10} bags)`)
      } else {
        rKernelKg += oKg
        rKernelBags += oBags
        outDescriptions.push(`${o.quality} ${o.sizeGrade}: ${Math.round(oKg)}kg`)
      }
    }

    totalInputKg += inKg
    totalInputBags += inBags
    totalOutputKg += outKg
    totalOutputBags += outBags
    totalKernelKg += rKernelKg
    totalKernelBags += rKernelBags
    totalHuskKg += rHuskKg
    totalHuskBags += rHuskBags
    totalProcessingCost += cost

    const mt = millTypeMap.get(r.millType)
    if (mt) {
      mt.runsCount += 1
      mt.inputKg += inKg
      mt.outputKg += outKg
      mt.kernelKg += rKernelKg
      mt.huskKg += rHuskKg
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
      kernelKg: Math.round(rKernelKg * 1000) / 1000,
      kernelBags: Math.round(rKernelBags * 100) / 100,
      huskKg: Math.round(rHuskKg * 1000) / 1000,
      huskBags: Math.round(rHuskBags * 100) / 100,
      processingCost: cost > 0 ? Math.round(cost) : null,
      outputsSummary: outDescriptions.join(', ') || 'None recorded yet',
    }
  })

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      runsCount: runs.length,
      totalInputKg: Math.round(totalInputKg * 1000) / 1000,
      totalInputBags: Math.round(totalInputBags * 100) / 100,
      totalOutputKg: Math.round(totalOutputKg * 1000) / 1000,
      totalOutputBags: Math.round(totalOutputBags * 100) / 100,
      totalKernelKg: Math.round(totalKernelKg * 1000) / 1000,
      totalKernelBags: Math.round(totalKernelBags * 100) / 100,
      totalHuskKg: Math.round(totalHuskKg * 1000) / 1000,
      totalHuskBags: Math.round(totalHuskBags * 100) / 100,
      totalProcessingCost: Math.round(totalProcessingCost),
    },
    millTypeBreakdown: Array.from(millTypeMap.values()).filter((m) => m.runsCount > 0),
    runs: runRows,
  }
}

/**
 * 6. EXPENSES & OPERATING PAYABLES REPORT
 * Breaks down operating expenses by category, payment status, amounts incurred, paid, and outstanding,
 * along with an auditable payment history ledger.
 */
export async function getExpensesReport(filters: ExpensesReportFilters = {}): Promise<ExpensesReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)

  const dateFilter = dateRange.start && dateRange.end
    ? { gte: dateRange.start, lte: dateRange.end }
    : undefined

  const where: Record<string, unknown> = {
    tenantId: context.tenantId,
  }
  if (dateFilter) where.expenseDate = dateFilter
  if (filters.category && filters.category !== 'ALL') {
    where.category = filters.category as ExpenseCategory
  }
  if (filters.paymentStatus && filters.paymentStatus !== 'ALL') {
    where.paymentStatus = filters.paymentStatus as PaymentStatus
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const expenses: any[] = await ((db as any).expense || (db as any).Expense).findMany({
    where,
    include: {
      payments: {
        orderBy: { paymentDate: 'desc' },
      },
    },
    orderBy: { expenseDate: 'desc' },
  })

  let totalIncurred = 0
  let totalPaid = 0
  let totalOutstanding = 0
  let unpaidCount = 0
  let partialCount = 0
  let paidCount = 0

  const categoryMap = new Map<ExpenseCategory, {
    category: ExpenseCategory
    label: string
    count: number
    amountIncurred: number
    amountPaid: number
    amountDue: number
  }>()

  const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
    MILL_RENT: 'Mill Rent',
    TRANSPORT: 'Transport & Freight',
    FUEL: 'Fuel / Diesel',
    PROCESSING: 'Milling & Processing',
    LABOUR: 'Labour & Wages',
    OTHER: 'Other General Expenses',
  }

  for (const [cat, label] of Object.entries(CATEGORY_LABELS) as [ExpenseCategory, string][]) {
    categoryMap.set(cat, {
      category: cat,
      label,
      count: 0,
      amountIncurred: 0,
      amountPaid: 0,
      amountDue: 0,
    })
  }

  const expenseRows: ExpenseReportRow[] = []

interface RawExpensePayment {
  id: string
  paymentDate: Date
  amount: unknown
  paymentMethod: string
  reference?: string | null
  notes?: string | null
}

interface RawRecentPayment extends RawExpensePayment {
  expense: {
    id: string
    category: ExpenseCategory
    description: string
  }
}

  for (const exp of expenses) {
    const inc = Number(exp.amount)
    const pd = Number(exp.amountPaid ?? 0)
    const due = Number(exp.amountDue ?? 0)

    totalIncurred += inc
    totalPaid += pd
    totalOutstanding += due

    if (exp.paymentStatus === 'PAID') paidCount++
    else if (exp.paymentStatus === 'PARTIAL') partialCount++
    else unpaidCount++

    const catData = categoryMap.get(exp.category)
    if (catData) {
      catData.count += 1
      catData.amountIncurred += inc
      catData.amountPaid += pd
      catData.amountDue += due
    }

    expenseRows.push({
      id: exp.id,
      expenseDate: exp.expenseDate,
      category: exp.category,
      categoryLabel: CATEGORY_LABELS[exp.category as ExpenseCategory] || exp.category,
      description: exp.description,
      amount: inc,
      amountPaid: pd,
      amountDue: due,
      paymentStatus: exp.paymentStatus,
      payments: ((exp.payments || []) as RawExpensePayment[]).map((p) => ({
        id: p.id,
        paymentDate: p.paymentDate,
        amount: Number(p.amount),
        paymentMethod: p.paymentMethod,
        reference: p.reference,
        notes: p.notes,
      })),
    })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recentPaymentsQuery: RawRecentPayment[] = await ((db as any).expensePayment || (db as any).ExpensePayment)?.findMany({
    where: {
      tenantId: context.tenantId,
      ...(dateFilter ? { paymentDate: dateFilter } : {}),
    },
    include: {
      expense: {
        select: {
          id: true,
          category: true,
          description: true,
        },
      },
    },
    orderBy: { paymentDate: 'desc' },
    take: 50,
  }) || []

  const recentPayments = recentPaymentsQuery.map((p) => ({
    id: p.id,
    expenseId: p.expense.id,
    category: p.expense.category,
    description: p.expense.description,
    paymentDate: p.paymentDate,
    amount: Number(p.amount),
    paymentMethod: p.paymentMethod,
    reference: p.reference,
  }))

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      expensesCount: expenses.length,
      totalIncurred: Math.round(totalIncurred),
      totalPaid: Math.round(totalPaid),
      totalOutstanding: Math.round(totalOutstanding),
      unpaidCount,
      partialCount,
      paidCount,
    },
    categoryBreakdown: Array.from(categoryMap.values()).filter((c) => c.count > 0),
    expenses: expenseRows,
    recentPayments,
  }
}

/**
 * 8. PROCUREMENT TRIP COST REPORT
 * Factual unit-cost and logistics expense ledger for field procurement runs.
 * Columns: Date, Village, Trip, KG, Purchase Value, Vehicle Cost, Worker Cost, Other Cost, Total Trip Cost, Cost/KG, Outstanding.
 */
export async function getProcurementTripCostReport(
  filters: TripCostReportFilters = {}
): Promise<TripCostReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const where: Prisma.ProcurementTripWhereInput = {
    tenantId: context.tenantId,
  }

  if (dateRange.start && dateRange.end) {
    where.tripDate = { gte: dateRange.start, lte: dateRange.end }
  }

  if (filters.village && filters.village.trim() !== '') {
    where.village = { contains: filters.village.trim(), mode: 'insensitive' }
  }

  const trips = await db.procurementTrip.findMany({
    where,
    include: {
      purchases: {
        select: {
          totalWeightKg: true,
          equivalentBags: true,
          totalAmount: true,
          physicalBags: {
            select: {
              weightKg: true,
            },
          },
        },
      },
      expenses: {
        select: {
          category: true,
          description: true,
          notes: true,
          amount: true,
          amountPaid: true,
          amountDue: true,
        },
      },
    },
    orderBy: { tripDate: 'desc' },
  })

  let sumPurchasesCount = 0
  let sumWeightKg = 0
  let sumReferenceBags = 0
  let sumPhysicalBags = 0
  let sumPurchaseValue = 0
  let sumVehicleCost = 0
  let sumWorkerCost = 0
  let sumOtherCost = 0
  let sumTripCost = 0
  let sumOutstandingDue = 0

  const rows: TripCostReportRow[] = trips.map((trip) => {
    let weightKg = 0
    let refBags = 0
    let physicalBagsCount = 0
    let purchaseVal = 0

    for (const p of trip.purchases) {
      weightKg += Number(p.totalWeightKg)
      refBags += Number(p.equivalentBags)
      purchaseVal += Number(p.totalAmount)
      physicalBagsCount += p.physicalBags ? p.physicalBags.length : 0
    }

    const avgBagWeight = physicalBagsCount > 0 ? weightKg / physicalBagsCount : 0

    let vehicleCost = 0
    let workerCost = 0
    let otherCost = 0
    let tripCost = 0
    let due = 0

    for (const exp of trip.expenses) {
      const amt = Number(exp.amount)
      due += Number(exp.amountDue)
      tripCost += amt

      const cat = exp.category.toUpperCase()
      const text = `${(exp.description || '').toLowerCase()} ${(exp.notes || '').toLowerCase()}`

      if (cat === 'LABOUR' && !text.includes('driver')) {
        workerCost += amt
      } else if (cat === 'TRANSPORT' || cat === 'FUEL' || text.includes('vehicle') || text.includes('lorry')) {
        vehicleCost += amt
      } else {
        otherCost += amt
      }
    }

    const costPerKg = weightKg > 0 ? Math.round((tripCost / weightKg) * 100) / 100 : 0

    sumPurchasesCount += trip.purchases.length
    sumWeightKg += weightKg
    sumReferenceBags += refBags
    sumPhysicalBags += physicalBagsCount
    sumPurchaseValue += purchaseVal
    sumVehicleCost += vehicleCost
    sumWorkerCost += workerCost
    sumOtherCost += otherCost
    sumTripCost += tripCost
    sumOutstandingDue += due

    return {
      id: trip.id,
      tripNumber: trip.tripNumber,
      tripDate: trip.tripDate,
      village: trip.village,
      vehicle: trip.vehicle,
      driver: trip.driver,
      totalWeightKg: Math.round(weightKg * 100) / 100,
      totalReferenceBags: Math.round(refBags * 100) / 100,
      totalPhysicalBags: physicalBagsCount,
      avgPhysicalBagWeightKg: Math.round(avgBagWeight * 100) / 100,
      totalPurchaseValue: Math.round(purchaseVal * 100) / 100,
      vehicleCost: Math.round(vehicleCost * 100) / 100,
      workerCost: Math.round(workerCost * 100) / 100,
      otherCost: Math.round(otherCost * 100) / 100,
      totalTripCost: Math.round(tripCost * 100) / 100,
      costPerKg,
      outstandingDue: Math.round(due * 100) / 100,
    }
  })

  const overallCostPerKg = sumWeightKg > 0 ? Math.round((sumTripCost / sumWeightKg) * 100) / 100 : 0

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      tripsCount: trips.length,
      totalPurchasesCount: sumPurchasesCount,
      totalWeightKg: Math.round(sumWeightKg * 100) / 100,
      totalReferenceBags: Math.round(sumReferenceBags * 100) / 100,
      totalPhysicalBags: sumPhysicalBags,
      totalPurchaseValue: Math.round(sumPurchaseValue * 100) / 100,
      totalVehicleCost: Math.round(sumVehicleCost * 100) / 100,
      totalWorkerCost: Math.round(sumWorkerCost * 100) / 100,
      totalOtherCost: Math.round(sumOtherCost * 100) / 100,
      totalTripCost: Math.round(sumTripCost * 100) / 100,
      totalOutstandingDue: Math.round(sumOutstandingDue * 100) / 100,
      overallCostPerKg,
    },
    trips: rows,
  }
}

/**
 * 8. SUPPLIER / FARMER REPORT
 */
export async function getSupplierReport(filters: SupplierReportFilters = {}): Promise<SupplierReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  const where: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
    ...(dateFilter ? { purchaseDate: dateFilter } : {}),
    ...(filters.supplierId ? { supplierId: filters.supplierId } : {}),
    ...(filters.village ? { village: { contains: filters.village, mode: 'insensitive' } } : {}),
  }

  const purchases = await db.purchase.findMany({
    where,
    include: {
      supplier: { select: { id: true, name: true, contactType: true, phone: true } },
    },
    orderBy: { purchaseDate: 'desc' },
  })

  const supplierMap = new Map<string, {
    supplierId: string
    supplierName: string
    contactType: string
    phone: string | null
    village: string
    purchasesCount: number
    totalWeightKg: number
    totalReferenceBags: number
    totalAmount: number
    amountPaid: number
    amountDue: number
    sampleTestedCount: number
    kernelPercentageSum: number
    lastPurchaseDate: Date | null
  }>()

  let sumPurchases = 0
  let sumWeightKg = 0
  let sumBags = 0
  let sumAmount = 0
  let sumPaid = 0
  let sumDue = 0

  for (const p of purchases) {
    const sId = p.supplierId
    const kg = Number(p.totalWeightKg)
    const bags = Number(p.equivalentBags)
    const amt = Number(p.totalAmount)
    const paid = Number(p.amountPaid)
    const due = Number(p.amountDue)

    sumPurchases += 1
    sumWeightKg += kg
    sumBags += bags
    sumAmount += amt
    sumPaid += paid
    sumDue += due

    let entry = supplierMap.get(sId)
    if (!entry) {
      entry = {
        supplierId: sId,
        supplierName: p.supplier?.name || 'Unknown',
        contactType: p.supplier?.contactType || 'FARMER',
        phone: p.supplier?.phone || null,
        village: p.village || 'Unknown',
        purchasesCount: 0,
        totalWeightKg: 0,
        totalReferenceBags: 0,
        totalAmount: 0,
        amountPaid: 0,
        amountDue: 0,
        sampleTestedCount: 0,
        kernelPercentageSum: 0,
        lastPurchaseDate: p.purchaseDate,
      }
      supplierMap.set(sId, entry)
    }

    entry.purchasesCount += 1
    entry.totalWeightKg += kg
    entry.totalReferenceBags += bags
    entry.totalAmount += amt
    entry.amountPaid += paid
    entry.amountDue += due
    if (p.sampleTested && p.kernelPercentage !== null) {
      entry.sampleTestedCount += 1
      entry.kernelPercentageSum += Number(p.kernelPercentage)
    }
    if (!entry.lastPurchaseDate || p.purchaseDate > entry.lastPurchaseDate) {
      entry.lastPurchaseDate = p.purchaseDate
    }
  }

  const suppliers: SupplierReportRow[] = Array.from(supplierMap.values()).map((s) => ({
    supplierId: s.supplierId,
    supplierName: s.supplierName,
    contactType: s.contactType,
    phone: s.phone,
    village: s.village,
    purchasesCount: s.purchasesCount,
    totalWeightKg: Math.round(s.totalWeightKg * 100) / 100,
    totalReferenceBags: Math.round(s.totalReferenceBags * 100) / 100,
    totalAmount: Math.round(s.totalAmount * 100) / 100,
    amountPaid: Math.round(s.amountPaid * 100) / 100,
    amountDue: Math.round(s.amountDue * 100) / 100,
    averageRatePerBag: s.totalReferenceBags > 0 ? Math.round((s.totalAmount / s.totalReferenceBags) * 100) / 100 : 0,
    sampleTestedCount: s.sampleTestedCount,
    averageKernelPercentage: s.sampleTestedCount > 0 ? Math.round((s.kernelPercentageSum / s.sampleTestedCount) * 10) / 10 : null,
    lastPurchaseDate: s.lastPurchaseDate,
  })).sort((a, b) => b.totalAmount - a.totalAmount)

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      suppliersCount: suppliers.length,
      totalPurchases: sumPurchases,
      totalWeightKg: Math.round(sumWeightKg * 100) / 100,
      totalReferenceBags: Math.round(sumBags * 100) / 100,
      totalAmount: Math.round(sumAmount * 100) / 100,
      amountPaid: Math.round(sumPaid * 100) / 100,
      amountDue: Math.round(sumDue * 100) / 100,
    },
    suppliers,
  }
}

/**
 * 9. VILLAGE PROCUREMENT REPORT
 */
export async function getVillageProcurementReport(filters: VillageReportFilters = {}): Promise<VillageProcurementReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  const purchaseWhere: Prisma.PurchaseWhereInput = {
    tenantId: context.tenantId,
    ...(dateFilter ? { purchaseDate: dateFilter } : {}),
    ...(filters.village ? { village: { contains: filters.village, mode: 'insensitive' } } : {}),
  }

  const [purchases, trips] = await Promise.all([
    db.purchase.findMany({
      where: purchaseWhere,
      select: {
        supplierId: true,
        village: true,
        totalWeightKg: true,
        equivalentBags: true,
        totalAmount: true,
        sampleTested: true,
        kernelPercentage: true,
      },
    }),
    db.procurementTrip.findMany({
      where: {
        tenantId: context.tenantId,
        ...(dateFilter ? { tripDate: dateFilter } : {}),
        ...(filters.village ? { village: { contains: filters.village, mode: 'insensitive' } } : {}),
      },
      include: {
        expenses: { select: { amount: true } },
      },
    }),
  ])

  const tripMap = new Map<string, { count: number; cost: number }>()
  for (const t of trips) {
    const v = t.village?.trim() || 'Unknown / Not recorded'
    const expTotal = t.expenses.reduce((sum, e) => sum + Number(e.amount), 0)
    const existing = tripMap.get(v) || { count: 0, cost: 0 }
    tripMap.set(v, { count: existing.count + 1, cost: existing.cost + expTotal })
  }

  const villageMap = new Map<string, {
    village: string
    suppliers: Set<string>
    purchasesCount: number
    totalWeightKg: number
    totalReferenceBags: number
    totalPurchaseValue: number
    sampleTestedCount: number
    kernelPercentageSum: number
  }>()

  let sumPurchases = 0
  let sumWeightKg = 0
  let sumBags = 0
  let sumAmount = 0

  for (const p of purchases) {
    const v = p.village?.trim() || 'Unknown / Not recorded'
    const kg = Number(p.totalWeightKg)
    const bags = Number(p.equivalentBags)
    const amt = Number(p.totalAmount)

    sumPurchases += 1
    sumWeightKg += kg
    sumBags += bags
    sumAmount += amt

    let entry = villageMap.get(v)
    if (!entry) {
      entry = {
        village: v,
        suppliers: new Set(),
        purchasesCount: 0,
        totalWeightKg: 0,
        totalReferenceBags: 0,
        totalPurchaseValue: 0,
        sampleTestedCount: 0,
        kernelPercentageSum: 0,
      }
      villageMap.set(v, entry)
    }

    entry.suppliers.add(p.supplierId)
    entry.purchasesCount += 1
    entry.totalWeightKg += kg
    entry.totalReferenceBags += bags
    entry.totalPurchaseValue += amt
    if (p.sampleTested && p.kernelPercentage !== null) {
      entry.sampleTestedCount += 1
      entry.kernelPercentageSum += Number(p.kernelPercentage)
    }
  }

  const allVillages = new Set([...villageMap.keys(), ...tripMap.keys()])
  let totalTrips = 0
  let totalTripCost = 0
  const uniqueSuppliers = new Set<string>()

  const villages: VillageProcurementReportRow[] = Array.from(allVillages).map((v) => {
    const pData = villageMap.get(v)
    const tData = tripMap.get(v) || { count: 0, cost: 0 }
    totalTrips += tData.count
    totalTripCost += tData.cost
    if (pData) {
      pData.suppliers.forEach((s) => uniqueSuppliers.add(s))
    }

    const weightKg = pData ? pData.totalWeightKg : 0
    const bags = pData ? pData.totalReferenceBags : 0
    const purchaseVal = pData ? pData.totalPurchaseValue : 0

    return {
      village: v,
      suppliersCount: pData ? pData.suppliers.size : 0,
      purchasesCount: pData ? pData.purchasesCount : 0,
      totalWeightKg: Math.round(weightKg * 100) / 100,
      totalReferenceBags: Math.round(bags * 100) / 100,
      totalPurchaseValue: Math.round(purchaseVal * 100) / 100,
      averageRatePerBag: bags > 0 ? Math.round((purchaseVal / bags) * 100) / 100 : 0,
      tripsCount: tData.count,
      totalTripOperatingCost: Math.round(tData.cost * 100) / 100,
      averageSampleKernelPercentage: pData && pData.sampleTestedCount > 0
        ? Math.round((pData.kernelPercentageSum / pData.sampleTestedCount) * 10) / 10
        : null,
    }
  }).sort((a, b) => b.totalPurchaseValue - a.totalPurchaseValue)

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      villagesCount: villages.length,
      suppliersCount: uniqueSuppliers.size,
      purchasesCount: sumPurchases,
      totalWeightKg: Math.round(sumWeightKg * 100) / 100,
      totalReferenceBags: Math.round(sumBags * 100) / 100,
      totalPurchaseValue: Math.round(sumAmount * 100) / 100,
      tripsCount: totalTrips,
      totalTripOperatingCost: Math.round(totalTripCost * 100) / 100,
    },
    villages,
  }
}

/**
 * 10. CUSTOMER RECEIVABLES REPORT
 */
export async function getCustomerReceivablesReport(filters: CustomerReceivablesReportFilters = {}): Promise<CustomerReceivablesReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saleModel = (db as any).sale
  const sales = await saleModel.findMany({
    where: {
      tenantId: context.tenantId,
      ...(dateFilter ? { saleDate: dateFilter } : {}),
      ...(filters.customerId ? { customerId: filters.customerId } : {}),
      ...(filters.paymentStatus && filters.paymentStatus !== 'ALL' ? { paymentStatus: filters.paymentStatus } : {}),
    },
    include: {
      customer: { select: { id: true, name: true, phone: true, location: true } },
      items: { select: { quantityKg: true, equivalentBags: true } },
      returns: { select: { quantityKg: true, equivalentBags: true, deductedAmount: true } },
      payments: { select: { paymentDate: true, amount: true }, orderBy: { paymentDate: 'desc' } },
    },
    orderBy: { saleDate: 'desc' },
  })

  const customerMap = new Map<string, {
    customerId: string
    customerName: string
    phone: string | null
    village: string | null
    salesCount: number
    totalWeightKg: number
    totalBags: number
    grossAmount: number
    returnedAmount: number
    netAmount: number
    amountPaid: number
    amountDue: number
    overdueAmount: number
    lastSaleDate: Date | null
    lastPaymentDate: Date | null
  }>()

  let sumGross = 0
  let sumReturned = 0
  let sumNet = 0
  let sumPaid = 0
  let sumDue = 0
  let sumOverdue = 0
  let sumKg = 0
  let sumBags = 0

  const now = new Date()

  for (const s of sales) {
    const cId = s.customerId
    const net = Number(s.totalAmount)
    const paid = Number(s.amountPaid)
    const due = Number(s.amountDue)
    const retDeduction = (s.returns || []).reduce((sum: number, ret: { deductedAmount?: unknown }) => sum + Number(ret.deductedAmount || 0), 0)
    const gross = net + retDeduction

    const grossKg = (s.items || []).reduce((sum: number, i: { quantityKg?: unknown }) => sum + Number(i.quantityKg || 0), 0)
    const retKg = (s.returns || []).reduce((sum: number, r: { quantityKg?: unknown }) => sum + Number(r.quantityKg || 0), 0)
    const netKg = Math.max(0, grossKg - retKg)

    const grossBags = (s.items || []).reduce((sum: number, i: { equivalentBags?: unknown }) => sum + Number(i.equivalentBags || 0), 0)
    const retBags = (s.returns || []).reduce((sum: number, r: { equivalentBags?: unknown }) => sum + Number(r.equivalentBags || 0), 0)
    const netBags = Math.max(0, grossBags - retBags)

    const saleAgeDays = Math.floor((now.getTime() - new Date(s.saleDate).getTime()) / (1000 * 60 * 60 * 24))
    const isOverdue = due > 0 && saleAgeDays > 30
    const overdue = isOverdue ? due : 0

    sumGross += gross
    sumReturned += retDeduction
    sumNet += net
    sumPaid += paid
    sumDue += due
    sumOverdue += overdue
    sumKg += netKg
    sumBags += netBags

    let entry = customerMap.get(cId)
    if (!entry) {
      entry = {
        customerId: cId,
        customerName: s.customer?.name || 'Unknown',
        phone: s.customer?.phone || null,
        village: s.customer?.location || null,
        salesCount: 0,
        totalWeightKg: 0,
        totalBags: 0,
        grossAmount: 0,
        returnedAmount: 0,
        netAmount: 0,
        amountPaid: 0,
        amountDue: 0,
        overdueAmount: 0,
        lastSaleDate: s.saleDate,
        lastPaymentDate: s.payments && s.payments.length > 0 ? s.payments[0].paymentDate : null,
      }
      customerMap.set(cId, entry)
    }

    entry.salesCount += 1
    entry.totalWeightKg += netKg
    entry.totalBags += netBags
    entry.grossAmount += gross
    entry.returnedAmount += retDeduction
    entry.netAmount += net
    entry.amountPaid += paid
    entry.amountDue += due
    entry.overdueAmount += overdue

    if (!entry.lastSaleDate || s.saleDate > entry.lastSaleDate) {
      entry.lastSaleDate = s.saleDate
    }
    if (s.payments && s.payments.length > 0) {
      const pDate = s.payments[0].paymentDate
      if (!entry.lastPaymentDate || pDate > entry.lastPaymentDate) {
        entry.lastPaymentDate = pDate
      }
    }
  }

  const customers: CustomerReceivablesReportRow[] = Array.from(customerMap.values()).map((c) => ({
    customerId: c.customerId,
    customerName: c.customerName,
    phone: c.phone,
    village: c.village,
    salesCount: c.salesCount,
    totalWeightKg: Math.round(c.totalWeightKg * 100) / 100,
    totalBags: Math.round(c.totalBags * 100) / 100,
    grossAmount: Math.round(c.grossAmount * 100) / 100,
    returnedAmount: Math.round(c.returnedAmount * 100) / 100,
    netAmount: Math.round(c.netAmount * 100) / 100,
    amountPaid: Math.round(c.amountPaid * 100) / 100,
    amountDue: Math.round(c.amountDue * 100) / 100,
    overdueAmount: Math.round(c.overdueAmount * 100) / 100,
    paymentStatus: c.amountDue <= 0 ? PaymentStatus.PAID : c.amountPaid > 0 ? PaymentStatus.PARTIAL : PaymentStatus.UNPAID,
    lastSaleDate: c.lastSaleDate,
    lastPaymentDate: c.lastPaymentDate,
  })).sort((a, b) => b.amountDue - a.amountDue)

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      customersCount: customers.length,
      totalSalesCount: sales.length,
      totalWeightKg: Math.round(sumKg * 100) / 100,
      totalBags: Math.round(sumBags * 100) / 100,
      grossAmount: Math.round(sumGross * 100) / 100,
      returnedAmount: Math.round(sumReturned * 100) / 100,
      netAmount: Math.round(sumNet * 100) / 100,
      amountPaid: Math.round(sumPaid * 100) / 100,
      amountDue: Math.round(sumDue * 100) / 100,
      overdueAmount: Math.round(sumOverdue * 100) / 100,
    },
    customers,
  }
}

/**
 * 11. RAW STOCK REPORT
 */
export async function getRawStockReport(filters: { storageLocationId?: string; variety?: string; quality?: string } = {}): Promise<RawStockReportData> {
  const context = await requireTenantAdmin()
  const marketPrices = await getMarketPrices()

  const stocks = await db.stock.findMany({
    where: {
      tenantId: context.tenantId,
      status: 'RAW',
      quantityKg: { gt: 0 },
      ...(filters.storageLocationId ? { storageLocationId: filters.storageLocationId } : {}),
      ...(filters.variety ? { variety: { contains: filters.variety, mode: 'insensitive' } } : {}),
      ...(filters.quality ? { quality: { contains: filters.quality, mode: 'insensitive' } } : {}),
    },
    include: {
      storageLocation: { select: { id: true, name: true } },
      sourcePurchase: {
        select: {
          id: true,
          purchaseNumber: true,
          village: true,
          supplier: { select: { name: true } },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  let sumKg = 0
  let sumBags = 0
  let totalMinVal = 0
  let totalMaxVal = 0
  let totalAvgVal = 0

  const lots: RawStockReportRow[] = stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)
    sumKg += kg
    sumBags += bags

    const applicablePrice = findApplicableMarketPrice(marketPrices, {
      stockState: s.status,
      variety: s.variety,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
    })
    const lotVal = calculateLotValuation({
      quantityKg: kg,
      equivalentBags: bags,
      stockState: s.status,
      marketPrice: applicablePrice,
    })

    if (lotVal.hasPrice && lotVal.minValuation !== null) {
      totalMinVal += lotVal.minValuation
      totalMaxVal += (lotVal.maxValuation || lotVal.minValuation)
      totalAvgVal += (lotVal.avgValuation || lotVal.minValuation)
    }

    return {
      id: s.id,
      storageLocationId: s.storageLocationId,
      storageLocationName: s.storageLocation?.name || 'Unknown',
      variety: s.variety,
      quality: s.quality,
      quantityKg: Math.round(kg * 100) / 100,
      equivalentBags: Math.round(bags * 100) / 100,
      sourcePurchaseId: s.sourcePurchaseId,
      sourcePurchaseNumber: s.sourcePurchase?.purchaseNumber || null,
      supplierName: s.sourcePurchase?.supplier?.name || null,
      village: s.sourcePurchase?.village || null,
      processingStatus: 'In Godown Storage',
      marketPriceRange: lotVal.hasPrice && lotVal.minRatePerBag !== null ? { min: lotVal.minRatePerBag, max: lotVal.maxRatePerBag || lotVal.minRatePerBag } : null,
      estimatedValuation: lotVal.hasPrice && lotVal.minValuation !== null ? { min: lotVal.minValuation, max: lotVal.maxValuation || lotVal.minValuation, avg: lotVal.avgValuation || lotVal.minValuation } : null,
      lastUpdated: s.updatedAt,
    }
  })

  return {
    totals: {
      lotsCount: lots.length,
      totalKg: Math.round(sumKg * 100) / 100,
      totalBags: Math.round(sumBags * 100) / 100,
      totalMinValuation: Math.round(totalMinVal * 100) / 100,
      totalMaxValuation: Math.round(totalMaxVal * 100) / 100,
      totalAvgValuation: Math.round(totalAvgVal * 100) / 100,
    },
    lots,
  }
}

/**
 * 12. PROCESSED STOCK REPORT
 */
export async function getProcessedStockReport(filters: { storageLocationId?: string; variety?: string; quality?: string; sizeGrade?: string } = {}): Promise<ProcessedStockReportData> {
  const context = await requireTenantAdmin()
  const marketPrices = await getMarketPrices()

  const stocks = await db.stock.findMany({
    where: {
      tenantId: context.tenantId,
      status: 'PROCESSED',
      quantityKg: { gt: 0 },
      ...(filters.storageLocationId ? { storageLocationId: filters.storageLocationId } : {}),
      ...(filters.variety ? { variety: { contains: filters.variety, mode: 'insensitive' } } : {}),
      ...(filters.quality ? { quality: { contains: filters.quality, mode: 'insensitive' } } : {}),
      ...(filters.sizeGrade ? { sizeGrade: { contains: filters.sizeGrade, mode: 'insensitive' } } : {}),
    },
    include: {
      storageLocation: { select: { id: true, name: true } },
      sourceProcessingOutput: {
        select: {
          id: true,
          processing: {
            select: {
              processingNumber: true,
              sourceStock: {
                select: {
                  sourcePurchase: {
                    select: {
                      purchaseNumber: true,
                      supplier: { select: { name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  let sumKg = 0
  let sumBags = 0
  let totalMinVal = 0
  let totalMaxVal = 0
  let totalAvgVal = 0

  const lots: ProcessedStockReportRow[] = stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)
    sumKg += kg
    sumBags += bags

    const applicablePrice = findApplicableMarketPrice(marketPrices, {
      stockState: s.status,
      variety: s.variety,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
    })
    const lotVal = calculateLotValuation({
      quantityKg: kg,
      equivalentBags: bags,
      stockState: s.status,
      marketPrice: applicablePrice,
    })

    if (lotVal.hasPrice && lotVal.minValuation !== null) {
      totalMinVal += lotVal.minValuation
      totalMaxVal += (lotVal.maxValuation || lotVal.minValuation)
      totalAvgVal += (lotVal.avgValuation || lotVal.minValuation)
    }

    const run = s.sourceProcessingOutput?.processing
    const originalPurchase = run?.sourceStock?.sourcePurchase

    return {
      id: s.id,
      storageLocationId: s.storageLocationId,
      storageLocationName: s.storageLocation?.name || 'Unknown',
      variety: s.variety,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
      quantityKg: Math.round(kg * 100) / 100,
      equivalentBags: Math.round(bags * 100) / 100,
      sourceProcessingRunNumber: run?.processingNumber || null,
      originalPurchaseNumber: originalPurchase?.purchaseNumber || null,
      originalSupplierName: originalPurchase?.supplier?.name || null,
      marketPriceRange: lotVal.hasPrice && lotVal.minRatePerBag !== null ? { min: lotVal.minRatePerBag, max: lotVal.maxRatePerBag || lotVal.minRatePerBag } : null,
      estimatedValuation: lotVal.hasPrice && lotVal.minValuation !== null ? { min: lotVal.minValuation, max: lotVal.maxValuation || lotVal.minValuation, avg: lotVal.avgValuation || lotVal.minValuation } : null,
      lastUpdated: s.updatedAt,
    }
  })

  return {
    totals: {
      lotsCount: lots.length,
      totalKg: Math.round(sumKg * 100) / 100,
      totalBags: Math.round(sumBags * 100) / 100,
      totalMinValuation: Math.round(totalMinVal * 100) / 100,
      totalMaxValuation: Math.round(totalMaxVal * 100) / 100,
      totalAvgValuation: Math.round(totalAvgVal * 100) / 100,
    },
    lots,
  }
}

/**
 * 13. STOCK MOVEMENT REPORT
 */
export async function getStockMovementReport(filters: { storageLocationId?: string; variety?: string; status?: string; period?: ReportPeriod; startDate?: string; endDate?: string } = {}): Promise<StockMovementReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const delegate = (db as any).stockMovement
  const movements = await delegate.findMany({
    where: {
      tenantId: context.tenantId,
      ...(dateFilter ? { movementDate: dateFilter } : {}),
      ...(filters.variety ? { variety: { contains: filters.variety, mode: 'insensitive' } } : {}),
      ...(filters.status && filters.status !== 'ALL' ? { status: filters.status } : {}),
      ...(filters.storageLocationId ? {
        OR: [
          { sourceLocationId: filters.storageLocationId },
          { destinationLocationId: filters.storageLocationId },
        ],
      } : {}),
    },
    include: {
      sourceLocation: { select: { id: true, name: true } },
      destinationLocation: { select: { id: true, name: true } },
    },
    orderBy: { movementDate: 'desc' },
    take: 200,
  })

  let sumKg = 0
  let sumBags = 0

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: StockMovementReportRow[] = movements.map((m: any) => {
    const kg = Number(m.quantityKg)
    const bags = Number(m.equivalentBags)
    sumKg += kg
    sumBags += bags

    return {
      id: m.id,
      movementDate: m.movementDate,
      variety: m.variety,
      quality: m.quality,
      sizeGrade: m.sizeGrade,
      status: m.status,
      quantityKg: Math.round(kg * 100) / 100,
      equivalentBags: Math.round(bags * 100) / 100,
      sourceLocationName: m.sourceLocation?.name || 'Unknown Godown',
      destinationLocationName: m.destinationLocation?.name || 'Unknown Godown',
      userName: m.userName || 'System User',
      reason: m.reason,
    }
  })

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      movementsCount: rows.length,
      totalKgMoved: Math.round(sumKg * 100) / 100,
      totalBagsMoved: Math.round(sumBags * 100) / 100,
    },
    movements: rows,
  }
}

/**
 * 14. PROCESSING OUTPUT REPORT
 */
export async function getProcessingOutputReport(filters: { millType?: MillType | 'ALL'; variety?: string; period?: ReportPeriod; startDate?: string; endDate?: string } = {}): Promise<ProcessingOutputReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  const outputs = await db.processingOutput.findMany({
    where: {
      tenantId: context.tenantId,
      processing: {
        tenantId: context.tenantId,
        ...(dateFilter ? { processingDate: dateFilter } : {}),
        ...(filters.millType && filters.millType !== 'ALL' ? { millType: filters.millType } : {}),
        ...(filters.variety
          ? { sourceStock: { variety: { contains: filters.variety, mode: 'insensitive' } } }
          : {}),
      },
    },
    include: {
      processing: {
        select: {
          id: true,
          processingNumber: true,
          processingDate: true,
          millType: true,
          sourceStock: {
            select: {
              variety: true,
              sourcePurchase: {
                select: {
                  purchaseNumber: true,
                  supplier: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })

  let sumKernelKg = 0
  let sumHuskKg = 0
  let sumCombinedKg = 0
  let sumBags = 0

  const rows: ProcessingOutputReportRow[] = outputs.map((out) => {
    const kg = Number(out.quantityKg)
    const bags = Number(out.equivalentBags)
    const isKernel = out.outputType === 'KERNEL'

    if (isKernel) {
      sumKernelKg += kg
    } else {
      sumHuskKg += kg
    }
    sumCombinedKg += kg
    sumBags += bags

    const sourcePurchase = out.processing?.sourceStock?.sourcePurchase

    return {
      id: out.id,
      outputDate: out.processing?.processingDate || new Date(),
      processingId: out.processingId,
      processingNumber: out.processing?.processingNumber || 'Run',
      millType: out.processing?.millType || MillType.OWN_MILL,
      outputType: out.outputType,
      variety: out.processing?.sourceStock?.variety || 'Standard',
      quality: out.quality,
      sizeGrade: out.sizeGrade,
      quantityKg: Math.round(kg * 100) / 100,
      equivalentBags: Math.round(bags * 100) / 100,
      sourcePurchaseNumber: sourcePurchase?.purchaseNumber || null,
      sourceSupplierName: sourcePurchase?.supplier?.name || null,
    }
  })

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      outputsCount: rows.length,
      totalKernelKg: Math.round(sumKernelKg * 100) / 100,
      totalHuskKg: Math.round(sumHuskKg * 100) / 100,
      totalCombinedKg: Math.round(sumCombinedKg * 100) / 100,
      totalBags: Math.round(sumBags * 100) / 100,
    },
    outputs: rows,
  }
}

/**
 * 15. COMBINED PAYABLES REPORT (Trade Suppliers + External Mills + Operating Expenses)
 */
export async function getPayablesReport(filters: { type?: 'ALL' | 'TRADE_SUPPLIER' | 'EXTERNAL_MILL' | 'OPERATING_EXPENSE'; paymentStatus?: PaymentStatus | 'ALL'; period?: ReportPeriod; startDate?: string; endDate?: string } = {}): Promise<PayablesReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  const [purchases, expenses] = await Promise.all([
    // Trade Payables (Farmers / Traders / Brokers / External Mills)
    db.purchase.findMany({
      where: {
        tenantId: context.tenantId,
        amountDue: { gt: 0 },
        ...(dateFilter ? { purchaseDate: dateFilter } : {}),
        ...(filters.paymentStatus && filters.paymentStatus !== 'ALL' ? { paymentStatus: filters.paymentStatus } : {}),
      },
      include: {
        supplier: { select: { id: true, name: true, contactType: true } },
      },
      orderBy: { purchaseDate: 'asc' },
    }),
    // Operating Payables (Transport, Fuel, Mill Rent, Loading Labour, Repairs)
    db.expense.findMany({
      where: {
        tenantId: context.tenantId,
        amountDue: { gt: 0 },
        ...(dateFilter ? { expenseDate: dateFilter } : {}),
        ...(filters.paymentStatus && filters.paymentStatus !== 'ALL' ? { paymentStatus: filters.paymentStatus } : {}),
      },
      orderBy: { expenseDate: 'asc' },
    }),
  ])

  let sumIncurred = 0
  let sumPaid = 0
  let sumDue = 0
  let tradeDue = 0
  let externalMillDue = 0
  let operatingExpenseDue = 0

  const rows: PayablesReportRow[] = []

  // Map Trade Purchases
  for (const p of purchases) {
    const isExtMill = p.supplier?.contactType === 'EXTERNAL_MILL'
    const payableType: 'TRADE_SUPPLIER' | 'EXTERNAL_MILL' = isExtMill ? 'EXTERNAL_MILL' : 'TRADE_SUPPLIER'

    if (filters.type && filters.type !== 'ALL' && filters.type !== payableType) {
      continue
    }

    const inc = Number(p.totalAmount)
    const paid = Number(p.amountPaid)
    const due = Number(p.amountDue)

    sumIncurred += inc
    sumPaid += paid
    sumDue += due
    if (isExtMill) {
      externalMillDue += due
    } else {
      tradeDue += due
    }

    rows.push({
      id: p.id,
      type: payableType,
      partyName: p.supplier?.name || 'Trade Supplier',
      contactId: p.supplierId,
      reference: p.purchaseNumber,
      incurredDate: p.purchaseDate,
      categoryOrVariety: p.variety,
      amountIncurred: Math.round(inc * 100) / 100,
      amountPaid: Math.round(paid * 100) / 100,
      amountDue: Math.round(due * 100) / 100,
      paymentStatus: p.paymentStatus,
      dueDate: null,
    })
  }

  // Map Operating Expenses
  for (const e of expenses) {
    if (filters.type && filters.type !== 'ALL' && filters.type !== 'OPERATING_EXPENSE') {
      continue
    }

    const inc = Number(e.amount)
    const paid = Number(e.amountPaid)
    const due = Number(e.amountDue)

    sumIncurred += inc
    sumPaid += paid
    sumDue += due
    operatingExpenseDue += due

    rows.push({
      id: e.id,
      type: 'OPERATING_EXPENSE',
      partyName: e.description || e.category,
      contactId: null,
      reference: e.category,
      incurredDate: e.expenseDate,
      categoryOrVariety: e.category,
      amountIncurred: Math.round(inc * 100) / 100,
      amountPaid: Math.round(paid * 100) / 100,
      amountDue: Math.round(due * 100) / 100,
      paymentStatus: e.paymentStatus,
      dueDate: null,
    })
  }

  rows.sort((a, b) => b.amountDue - a.amountDue)

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      payablesCount: rows.length,
      totalIncurred: Math.round(sumIncurred * 100) / 100,
      totalPaid: Math.round(sumPaid * 100) / 100,
      totalDue: Math.round(sumDue * 100) / 100,
      tradeDue: Math.round(tradeDue * 100) / 100,
      externalMillDue: Math.round(externalMillDue * 100) / 100,
      operatingExpenseDue: Math.round(operatingExpenseDue * 100) / 100,
    },
    payables: rows,
  }
}

/**
 * 16. PURCHASE PAYMENT REPORT
 */
export async function getPurchasePaymentReport(filters: { supplierId?: string; paymentMethod?: string; period?: ReportPeriod; startDate?: string; endDate?: string } = {}): Promise<PurchasePaymentReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  const payments = await db.purchasePayment.findMany({
    where: {
      tenantId: context.tenantId,
      ...(dateFilter ? { paymentDate: dateFilter } : {}),
      ...(filters.paymentMethod && filters.paymentMethod !== 'ALL' ? { paymentMethod: filters.paymentMethod as PaymentMethod } : {}),
      ...(filters.supplierId ? { purchase: { supplierId: filters.supplierId } } : {}),
    },
    include: {
      purchase: {
        select: {
          id: true,
          purchaseNumber: true,
          totalAmount: true,
          amountDue: true,
          supplier: { select: { name: true } },
        },
      },
    },
    orderBy: { paymentDate: 'desc' },
    take: 200,
  })

  let sumAmount = 0
  const rows: PurchasePaymentReportRow[] = payments.map((p) => {
    const amt = Number(p.amount)
    sumAmount += amt

    return {
      id: p.id,
      paymentDate: p.paymentDate,
      purchaseId: p.purchaseId,
      purchaseNumber: p.purchase?.purchaseNumber || 'Purchase',
      supplierName: p.purchase?.supplier?.name || 'Unknown Supplier',
      purchaseTotalAmount: Number(p.purchase?.totalAmount || 0),
      paymentAmount: Math.round(amt * 100) / 100,
      paymentMethod: p.paymentMethod,
      reference: null,
      notes: p.notes,
      remainingPayable: Number(p.purchase?.amountDue || 0),
    }
  })

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      paymentsCount: rows.length,
      totalAmountPaid: Math.round(sumAmount * 100) / 100,
    },
    payments: rows,
  }
}

/**
 * 17. SALES PAYMENT REPORT
 */
export async function getSalesPaymentReport(filters: { customerId?: string; paymentMethod?: string; period?: ReportPeriod; startDate?: string; endDate?: string } = {}): Promise<SalesPaymentReportData> {
  const context = await requireTenantAdmin()
  const dateRange = resolveDateRange(filters.period, filters.startDate, filters.endDate)
  const dateFilter = dateRange.start && dateRange.end ? { gte: dateRange.start, lte: dateRange.end } : undefined

  const payments = await db.salePayment.findMany({
    where: {
      tenantId: context.tenantId,
      ...(dateFilter ? { paymentDate: dateFilter } : {}),
      ...(filters.paymentMethod && filters.paymentMethod !== 'ALL' ? { paymentMethod: filters.paymentMethod as PaymentMethod } : {}),
      ...(filters.customerId ? { sale: { customerId: filters.customerId } } : {}),
    },
    include: {
      sale: {
        select: {
          id: true,
          saleNumber: true,
          totalAmount: true,
          amountDue: true,
          customer: { select: { name: true } },
        },
      },
    },
    orderBy: { paymentDate: 'desc' },
    take: 200,
  })

  let sumAmount = 0
  const rows: SalesPaymentReportRow[] = payments.map((p) => {
    const amt = Number(p.amount)
    sumAmount += amt

    return {
      id: p.id,
      paymentDate: p.paymentDate,
      saleId: p.saleId,
      saleNumber: p.sale?.saleNumber || 'Sale',
      customerName: p.sale?.customer?.name || 'Unknown Customer',
      saleTotalAmount: Number(p.sale?.totalAmount || 0),
      paymentAmount: Math.round(amt * 100) / 100,
      paymentMethod: p.paymentMethod,
      reference: null,
      notes: p.notes,
      remainingReceivable: Number(p.sale?.amountDue || 0),
    }
  })

  return {
    period: filters.period || 'ALL_TIME',
    dateRange,
    totals: {
      paymentsCount: rows.length,
      totalAmountReceived: Math.round(sumAmount * 100) / 100,
    },
    payments: rows,
  }
}

/**
 * 18. UNSOLD STOCK MARKET VALUATION REPORT
 */
export async function getUnsoldStockValuationReport(): Promise<UnsoldStockValuationReportData> {
  await requireTenantAdmin()
  const valuation = await getInventoryValuation()

  const items: UnsoldStockValuationReportRow[] = valuation.items.map((v) => ({
    stockId: v.stockId,
    storageLocationName: v.storageLocation,
    variety: v.variety,
    status: v.status,
    quality: v.quality,
    sizeGrade: v.sizeGrade,
    quantityKg: Math.round(v.quantityKg * 100) / 100,
    equivalentBags: Math.round(v.equivalentBags * 100) / 100,
    minPricePerBag: v.minRatePerBag,
    maxPricePerBag: v.maxRatePerBag,
    minValuation: v.minValuation,
    maxValuation: v.maxValuation,
    avgValuation: v.avgValuation,
    effectiveDate: v.applicablePrice?.effectiveDate || null,
    priceStatus: v.hasPrice ? 'PRICED' : 'UNPRICED',
  }))

  return {
    totals: {
      totalLotsCount: valuation.items.length,
      valuedLotsCount: valuation.valuedLotsCount,
      unvaluedLotsCount: valuation.unvaluedLotsCount,
      totalKg: Math.round(valuation.totalUnsoldKg * 100) / 100,
      totalBags: Math.round(valuation.totalUnsoldBags * 100) / 100,
      totalMinValuation: Math.round(valuation.totalMinValuation * 100) / 100,
      totalMaxValuation: Math.round(valuation.totalMaxValuation * 100) / 100,
      totalAvgValuation: Math.round(((valuation.totalMinValuation + valuation.totalMaxValuation) / 2) * 100) / 100,
    },
    items,
  }
}


