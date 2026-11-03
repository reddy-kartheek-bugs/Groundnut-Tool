import { PaymentStatus, SourceType, StockState, MillType, ProcessingStatus, ExpenseCategory } from '@prisma/client'

export type ReportPeriod =
  | 'TODAY'
  | 'YESTERDAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_YEAR'
  | 'ALL_TIME'
  | 'CUSTOM'

export interface BaseReportFilters {
  period?: ReportPeriod
  startDate?: string
  endDate?: string
}

export interface SalesReportFilters extends BaseReportFilters {
  customerId?: string
  paymentStatus?: PaymentStatus | 'ALL'
  quality?: string
}

export interface PurchasesReportFilters extends BaseReportFilters {
  supplierId?: string
  sourceType?: SourceType | 'ALL'
  stockState?: StockState | 'ALL'
  paymentStatus?: PaymentStatus | 'ALL'
}

export interface StockReportFilters {
  storageLocationId?: string
  stockState?: StockState | 'ALL'
  variety?: string
}

export interface ProcessingReportFilters extends BaseReportFilters {
  millType?: MillType | 'ALL'
  status?: ProcessingStatus | 'ALL'
}

export type ProfitReportFilters = BaseReportFilters

// 1. Profit & Operational Margin Data
export interface ProfitExpenseBreakdown {
  category: string
  label: string
  amount: number
}

export interface ProfitReportData {
  period: ReportPeriod
  dateRange: {
    start: Date | null
    end: Date | null
    label: string
  }
  sales: {
    grossRevenue: number
    returnedDeduction: number
    totalRevenue: number
    cashCollected: number
    floatingReceivables: number
    salesCount: number
    totalKgSold: number
  }
  procurement: {
    totalCost: number
    cashPaid: number
    floatingPayables: number
    purchasesCount: number
    totalKgPurchased: number
  }
  operations: {
    processingFees: number
    labourWages: number
    operatingExpenses: number
    operatingExpensesIncurred: number
    operatingExpensesPaid: number
    operatingExpensesDue: number
    totalExpenses: number
    totalCashOutflows: number
  }
  margins: {
    // Net Operational Margin = Total Sales Value - (Procurement + Milling + Labour + Other Expenses)
    netOperationalMargin: number
    netOperationalMarginPercentage: number
    // Cash Realized Margin = Cash Collected - (Cash Paid for Purchases + Milling + Labour + Other Expenses)
    cashRealizedMargin: number
  }
  expenseBreakdown: ProfitExpenseBreakdown[]
}

// 2. Sales Report Data
export interface SalesCustomerBreakdown {
  customerId: string
  customerName: string
  salesCount: number
  totalKg: number
  totalBags: number
  totalAmount: number
  amountPaid: number
  amountDue: number
}

export interface SalesGradeBreakdown {
  gradeKey: string // quality + sizeGrade
  quality: string
  sizeGrade: string
  totalKg: number
  totalBags: number
  totalAmount: number
}

export interface SalesReportReturnItem {
  id: string
  returnNumber: string
  returnDate: Date
  saleId: string
  saleNumber: string
  customerId: string
  customerName: string
  variety: string
  quality: string
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  ratePerBag: number
  deductedAmount: number
  reason: string
  userName: string
  destinationLocationName: string
}

export interface SalesReportRow {
  id: string
  saleNumber: string
  saleDate: Date
  customerName: string
  customerId: string
  variety: string
  gradesSummary: string
  totalWeightKg: number
  totalBags: number
  grossAmount: number
  returnedAmount: number
  hasReturns: boolean
  totalAmount: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
}

export interface SalesReportData {
  period: ReportPeriod
  dateRange: {
    start: Date | null
    end: Date | null
    label: string
  }
  totals: {
    salesCount: number
    grossAmount: number
    returnedAmount: number
    totalAmount: number
    grossKg: number
    returnedKg: number
    totalKg: number
    grossBags: number
    returnedBags: number
    totalBags: number
    amountReceived: number
    amountDue: number
  }
  customerBreakdown: SalesCustomerBreakdown[]
  gradeBreakdown: SalesGradeBreakdown[]
  returns: SalesReportReturnItem[]
  sales: SalesReportRow[]
}

// 3. Purchases Report Data
export interface PurchasesSupplierBreakdown {
  supplierId: string
  supplierName: string
  contactType: string
  purchasesCount: number
  totalKg: number
  totalBags: number
  totalAmount: number
  amountPaid: number
  amountDue: number
}

export interface PurchasesSourceBreakdown {
  sourceType: SourceType
  label: string
  purchasesCount: number
  totalKg: number
  totalBags: number
  totalAmount: number
}

export interface PurchasesStateBreakdown {
  stockState: StockState
  label: string
  purchasesCount: number
  totalKg: number
  totalBags: number
  totalAmount: number
}

export interface PurchasesReportRow {
  id: string
  purchaseNumber: string
  purchaseDate: Date
  supplierName: string
  supplierId: string
  sourceType: SourceType
  brokerName?: string | null
  variety: string
  stockState: StockState
  qualityGrade?: string | null
  totalWeightKg: number
  referenceBagWeightKg: number
  equivalentBags: number
  ratePerBag: number
  totalAmount: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
}

export interface PurchasesReportData {
  period: ReportPeriod
  dateRange: {
    start: Date | null
    end: Date | null
    label: string
  }
  totals: {
    purchasesCount: number
    totalKg: number
    totalBags: number
    totalAmount: number
    amountPaid: number
    amountDue: number
  }
  supplierBreakdown: PurchasesSupplierBreakdown[]
  sourceBreakdown: PurchasesSourceBreakdown[]
  stateBreakdown: PurchasesStateBreakdown[]
  purchases: PurchasesReportRow[]
}

// 4. Stock Report Data
export interface StockLocationBreakdown {
  locationId: string
  locationName: string
  rawKg: number
  rawBags: number
  processedKg: number
  processedBags: number
  totalKg: number
}

export interface StockItemRow {
  id: string
  locationName: string
  variety: string
  status: StockState
  quality: string | null
  sizeGrade: string | null
  quantityKg: number
  equivalentBags: number
  sourceInfo: string
  lastUpdated: Date
  marketPriceRange?: { min: number; max: number } | null
  estimatedValuation?: { min: number; max: number; avg: number } | null
}

export interface StockReportData {
  totals: {
    totalRawKg: number
    totalRawBags: number
    totalProcessedKg: number
    totalProcessedBags: number
    totalCombinedKg: number
    totalActiveLots: number
    locationsCount: number
    totalMinValuation?: number
    totalMaxValuation?: number
    totalAvgValuation?: number
    valuedLotsCount?: number
    unvaluedLotsCount?: number
  }
  locationBreakdown: StockLocationBreakdown[]
  stockItems: StockItemRow[]
}

// 5. Processing Report Data
export interface ProcessingRunRow {
  id: string
  processingNumber: string
  processingDate: Date
  millType: MillType
  externalMillName?: string | null
  status: ProcessingStatus
  inputVariety: string
  inputKg: number
  inputBags: number
  outputKg: number
  outputBags: number
  kernelKg: number
  kernelBags: number
  huskKg: number
  huskBags: number
  processingCost: number | null
  outputsSummary: string
}

export interface ProcessingReportData {
  period: ReportPeriod
  dateRange: {
    start: Date | null
    end: Date | null
    label: string
  }
  totals: {
    runsCount: number
    totalInputKg: number
    totalInputBags: number
    totalOutputKg: number
    totalOutputBags: number
    totalKernelKg: number
    totalKernelBags: number
    totalHuskKg: number
    totalHuskBags: number
    totalProcessingCost: number
  }
  millTypeBreakdown: {
    millType: MillType
    label: string
    runsCount: number
    inputKg: number
    outputKg: number
    kernelKg: number
    huskKg: number
    cost: number
  }[]
  runs: ProcessingRunRow[]
}

// 6. Expenses & Operating Payables Report Data
export interface ExpensesReportFilters extends BaseReportFilters {
  category?: ExpenseCategory | 'ALL'
  paymentStatus?: PaymentStatus | 'ALL'
}

export interface ExpenseReportPaymentItem {
  id: string
  paymentDate: Date
  amount: number
  paymentMethod: string
  reference?: string | null
  notes?: string | null
}

export interface ExpenseReportRow {
  id: string
  expenseDate: Date
  category: ExpenseCategory
  categoryLabel: string
  description: string
  amount: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
  payments: ExpenseReportPaymentItem[]
}

export interface ExpenseCategoryBreakdown {
  category: ExpenseCategory
  label: string
  count: number
  amountIncurred: number
  amountPaid: number
  amountDue: number
}

export interface ExpensesReportData {
  period: ReportPeriod
  dateRange: {
    start: Date | null
    end: Date | null
    label: string
  }
  totals: {
    expensesCount: number
    totalIncurred: number
    totalPaid: number
    totalOutstanding: number
    unpaidCount: number
    partialCount: number
    paidCount: number
  }
  categoryBreakdown: ExpenseCategoryBreakdown[]
  expenses: ExpenseReportRow[]
  recentPayments: {
    id: string
    expenseId: string
    category: ExpenseCategory
    description: string
    paymentDate: Date
    amount: number
    paymentMethod: string
    reference?: string | null
  }[]
}

export interface TripCostReportFilters extends BaseReportFilters {
  village?: string
  vehicle?: string
  driver?: string
}

export interface TripCostReportRow {
  id: string
  tripNumber: string
  tripDate: Date
  village: string
  vehicle: string | null
  driver: string | null
  totalWeightKg: number
  totalReferenceBags: number
  totalPhysicalBags?: number
  avgPhysicalBagWeightKg?: number
  totalPurchaseValue: number
  vehicleCost: number
  workerCost: number
  otherCost: number
  totalTripCost: number
  costPerKg: number
  outstandingDue: number
}

export interface TripCostReportData {
  period: ReportPeriod
  dateRange: {
    start: Date | null
    end: Date | null
    label: string
  }
  totals: {
    tripsCount: number
    totalPurchasesCount: number
    totalWeightKg: number
    totalReferenceBags: number
    totalPhysicalBags?: number
    totalPurchaseValue: number
    totalVehicleCost: number
    totalWorkerCost: number
    totalOtherCost: number
    totalTripCost: number
    totalOutstandingDue: number
    overallCostPerKg: number
  }
  trips: TripCostReportRow[]
}

// 7. Supplier / Farmer Report
export interface SupplierReportFilters extends BaseReportFilters {
  supplierId?: string
  village?: string
}

export interface SupplierReportRow {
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
  averageRatePerBag: number
  sampleTestedCount: number
  averageKernelPercentage: number | null
  lastPurchaseDate: Date | null
}

export interface SupplierReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    suppliersCount: number
    totalPurchases: number
    totalWeightKg: number
    totalReferenceBags: number
    totalAmount: number
    amountPaid: number
    amountDue: number
  }
  suppliers: SupplierReportRow[]
}

// 8. Village Procurement Report
export interface VillageReportFilters extends BaseReportFilters {
  village?: string
}

export interface VillageProcurementReportRow {
  village: string
  suppliersCount: number
  purchasesCount: number
  totalWeightKg: number
  totalReferenceBags: number
  totalPurchaseValue: number
  averageRatePerBag: number
  tripsCount: number
  totalTripOperatingCost: number
  averageSampleKernelPercentage: number | null
}

export interface VillageProcurementReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    villagesCount: number
    suppliersCount: number
    purchasesCount: number
    totalWeightKg: number
    totalReferenceBags: number
    totalPurchaseValue: number
    tripsCount: number
    totalTripOperatingCost: number
  }
  villages: VillageProcurementReportRow[]
}

// 9. Customer Receivables Report
export interface CustomerReceivablesReportFilters extends BaseReportFilters {
  customerId?: string
  paymentStatus?: PaymentStatus | 'ALL'
}

export interface CustomerReceivablesReportRow {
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
  paymentStatus: PaymentStatus
  lastSaleDate: Date | null
  lastPaymentDate: Date | null
}

export interface CustomerReceivablesReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    customersCount: number
    totalSalesCount: number
    totalWeightKg: number
    totalBags: number
    grossAmount: number
    returnedAmount: number
    netAmount: number
    amountPaid: number
    amountDue: number
    overdueAmount: number
  }
  customers: CustomerReceivablesReportRow[]
}

// 10. Raw Stock Report
export interface RawStockReportRow {
  id: string
  storageLocationId: string
  storageLocationName: string
  variety: string
  quality: string | null
  quantityKg: number
  equivalentBags: number
  sourcePurchaseId: string | null
  sourcePurchaseNumber: string | null
  supplierName: string | null
  village: string | null
  processingStatus: string
  marketPriceRange: { min: number; max: number } | null
  estimatedValuation: { min: number; max: number; avg: number } | null
  lastUpdated: Date
}

export interface RawStockReportData {
  totals: {
    lotsCount: number
    totalKg: number
    totalBags: number
    totalMinValuation: number
    totalMaxValuation: number
    totalAvgValuation: number
  }
  lots: RawStockReportRow[]
}

// 11. Processed Stock Report
export interface ProcessedStockReportRow {
  id: string
  storageLocationId: string
  storageLocationName: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  quantityKg: number
  equivalentBags: number
  sourceProcessingRunNumber: string | null
  originalPurchaseNumber: string | null
  originalSupplierName: string | null
  marketPriceRange: { min: number; max: number } | null
  estimatedValuation: { min: number; max: number; avg: number } | null
  lastUpdated: Date
}

export interface ProcessedStockReportData {
  totals: {
    lotsCount: number
    totalKg: number
    totalBags: number
    totalMinValuation: number
    totalMaxValuation: number
    totalAvgValuation: number
  }
  lots: ProcessedStockReportRow[]
}

// 12. Stock Movement Report
export interface StockMovementReportRow {
  id: string
  movementDate: Date
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: string
  quantityKg: number
  equivalentBags: number
  sourceLocationName: string
  destinationLocationName: string
  userName: string
  reason: string | null
}

export interface StockMovementReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    movementsCount: number
    totalKgMoved: number
    totalBagsMoved: number
  }
  movements: StockMovementReportRow[]
}

// 13. Processing Output Report
export interface ProcessingOutputReportRow {
  id: string
  outputDate: Date
  processingId: string
  processingNumber: string
  millType: MillType
  outputType: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  quantityKg: number
  equivalentBags: number
  sourcePurchaseNumber: string | null
  sourceSupplierName: string | null
}

export interface ProcessingOutputReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    outputsCount: number
    totalKernelKg: number
    totalHuskKg: number
    totalCombinedKg: number
    totalBags: number
  }
  outputs: ProcessingOutputReportRow[]
}

// 14. Combined Payables Report (Trade Suppliers + External Mills + Operating Expenses)
export interface PayablesReportRow {
  id: string
  type: 'TRADE_SUPPLIER' | 'EXTERNAL_MILL' | 'OPERATING_EXPENSE'
  partyName: string
  contactId: string | null
  reference: string
  incurredDate: Date
  categoryOrVariety: string
  amountIncurred: number
  amountPaid: number
  amountDue: number
  paymentStatus: PaymentStatus
  dueDate: Date | null
}

export interface PayablesReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    payablesCount: number
    totalIncurred: number
    totalPaid: number
    totalDue: number
    tradeDue: number
    externalMillDue: number
    operatingExpenseDue: number
  }
  payables: PayablesReportRow[]
}

// 15. Purchase Payment Report
export interface PurchasePaymentReportRow {
  id: string
  paymentDate: Date
  purchaseId: string
  purchaseNumber: string
  supplierName: string
  purchaseTotalAmount: number
  paymentAmount: number
  paymentMethod: string
  reference: string | null
  notes: string | null
  remainingPayable: number
}

export interface PurchasePaymentReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    paymentsCount: number
    totalAmountPaid: number
  }
  payments: PurchasePaymentReportRow[]
}

// 16. Sales Payment Report
export interface SalesPaymentReportRow {
  id: string
  paymentDate: Date
  saleId: string
  saleNumber: string
  customerName: string
  saleTotalAmount: number
  paymentAmount: number
  paymentMethod: string
  reference: string | null
  notes: string | null
  remainingReceivable: number
}

export interface SalesPaymentReportData {
  period: ReportPeriod
  dateRange: { start: Date | null; end: Date | null; label: string }
  totals: {
    paymentsCount: number
    totalAmountReceived: number
  }
  payments: SalesPaymentReportRow[]
}

// 17. Unsold Stock Valuation Report
export interface UnsoldStockValuationReportRow {
  stockId: string
  storageLocationName: string
  variety: string
  status: StockState
  quality: string | null
  sizeGrade: string | null
  quantityKg: number
  equivalentBags: number
  minPricePerBag: number | null
  maxPricePerBag: number | null
  minValuation: number | null
  maxValuation: number | null
  avgValuation: number | null
  effectiveDate: Date | null
  priceStatus: 'PRICED' | 'UNPRICED'
}

export interface UnsoldStockValuationReportData {
  totals: {
    totalLotsCount: number
    valuedLotsCount: number
    unvaluedLotsCount: number
    totalKg: number
    totalBags: number
    totalMinValuation: number
    totalMaxValuation: number
    totalAvgValuation: number
  }
  items: UnsoldStockValuationReportRow[]
}


