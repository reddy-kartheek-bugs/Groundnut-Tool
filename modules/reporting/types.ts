import { PaymentStatus, SourceType, StockState, MillType, ProcessingStatus } from '@prisma/client'

export type ReportPeriod = 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'ALL_TIME' | 'CUSTOM'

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
    totalExpenses: number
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
    totalKg: number
    totalBags: number
    totalAmount: number
    amountReceived: number
    amountDue: number
  }
  customerBreakdown: SalesCustomerBreakdown[]
  gradeBreakdown: SalesGradeBreakdown[]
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
    totalProcessingCost: number
  }
  millTypeBreakdown: {
    millType: MillType
    label: string
    runsCount: number
    inputKg: number
    outputKg: number
    cost: number
  }[]
  runs: ProcessingRunRow[]
}
