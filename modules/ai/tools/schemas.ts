import { z } from 'zod'

export const getCurrentStockSchema = z.object({
  stockType: z.enum(['RAW', 'PROCESSED', 'HUSK', 'ALL']).default('ALL'),
  storageLocation: z.string().optional(),
  variety: z.string().optional(),
  quality: z.string().optional(),
  sizeGrade: z.string().optional(),
})
export type GetCurrentStockInput = z.infer<typeof getCurrentStockSchema>

export const getCustomerReceivablesSchema = z.object({
  customerId: z.string().optional(),
  search: z.string().optional(),
})
export type GetCustomerReceivablesInput = z.infer<typeof getCustomerReceivablesSchema>

export const getSupplierPayablesSchema = z.object({
  supplierId: z.string().optional(),
  includeExternalMills: z.boolean().default(true),
  search: z.string().optional(),
})
export type GetSupplierPayablesInput = z.infer<typeof getSupplierPayablesSchema>

export const getOverduePaymentsSchema = z.object({
  category: z.enum(['ALL', 'RECEIVABLES', 'PAYABLES', 'EXPENSES']).default('ALL'),
  search: z.string().optional(),
})
export type GetOverduePaymentsInput = z.infer<typeof getOverduePaymentsSchema>

export const getPurchaseSummarySchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  supplierId: z.string().optional(),
  village: z.string().optional(),
  stockState: z.enum(['RAW', 'PROCESSED', 'ALL']).default('ALL'),
})
export type GetPurchaseSummaryInput = z.infer<typeof getPurchaseSummarySchema>

export const getSalesSummarySchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  customerId: z.string().optional(),
  variety: z.string().optional(),
  quality: z.string().optional(),
  sizeGrade: z.string().optional(),
})
export type GetSalesSummaryInput = z.infer<typeof getSalesSummarySchema>

export const getProcessingSummarySchema = z.object({
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ALL']).default('ALL'),
  millType: z.enum(['OWN_MILL', 'MONTHLY_RENTED_MILL', 'EXTERNAL_MILL', 'ALL']).default('ALL'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})
export type GetProcessingSummaryInput = z.infer<typeof getProcessingSummarySchema>

export const getRealizedProfitSchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  purchaseId: z.string().optional(),
})
export type GetRealizedProfitInput = z.infer<typeof getRealizedProfitSchema>

export const getTasksDueSchema = z.object({
  view: z.enum(['TODAY', 'OVERDUE', 'UPCOMING', 'ALL']).default('TODAY'),
  taskType: z.string().optional(),
  priority: z.string().optional(),
})
export type GetTasksDueInput = z.infer<typeof getTasksDueSchema>

export const getUnsoldStockValueSchema = z.object({
  asOfDate: z.string().optional(),
  variety: z.string().optional(),
  quality: z.string().optional(),
  stockState: z.enum(['RAW', 'PROCESSED', 'ALL']).default('ALL'),
})
export type GetUnsoldStockValueInput = z.infer<typeof getUnsoldStockValueSchema>

// ==========================================
// PHASE 2 BUSINESS TOOLS SCHEMAS
// ==========================================

export const getPurchaseProfitDetailSchema = z.object({
  purchaseId: z.string().optional(),
  supplierId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  status: z
    .enum(['FULLY_SOLD', 'PARTIALLY_SOLD', 'UNSOLD', 'PROCESSING_INCOMPLETE', 'RAW_SOLD', 'ALREADY_PROCESSED_SOLD', 'NOT_PROCESSED', 'ALL'])
    .default('ALL'),
  limit: z.number().int().min(1).max(20).default(5),
})
export type GetPurchaseProfitDetailInput = z.infer<typeof getPurchaseProfitDetailSchema>

export const getStockTraceabilitySchema = z.object({
  purchaseId: z.string().optional(),
  stockId: z.string().optional(),
  processingRunId: z.string().optional(),
  saleId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  quality: z.string().optional(),
  size: z.string().optional(),
})
export type GetStockTraceabilityInput = z.infer<typeof getStockTraceabilitySchema>

export const getProcurementSummarySchema = z.object({
  tripId: z.string().optional(),
  village: z.string().optional(),
  supplierId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
})
export type GetProcurementSummaryInput = z.infer<typeof getProcurementSummarySchema>

export const getExpenseSummarySchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  category: z.enum(['MILL_RENT', 'TRANSPORT', 'FUEL', 'PROCESSING', 'LABOUR', 'OTHER', 'ALL']).default('ALL'),
  paymentStatus: z.enum(['UNPAID', 'PARTIAL', 'PAID', 'ALL']).default('ALL'),
  search: z.string().optional(),
})
export type GetExpenseSummaryInput = z.infer<typeof getExpenseSummarySchema>

export const getMarketPriceSummarySchema = z.object({
  stockState: z.enum(['RAW', 'PROCESSED', 'ALL']).default('ALL'),
  variety: z.string().optional(),
  quality: z.string().optional(),
  sizeGrade: z.string().optional(),
  asOfDate: z.string().optional(),
  includeHistory: z.boolean().default(false),
})
export type GetMarketPriceSummaryInput = z.infer<typeof getMarketPriceSummarySchema>

export const getCustomerHistorySchema = z.object({
  customerId: z.string().optional(),
  search: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
})
export type GetCustomerHistoryInput = z.infer<typeof getCustomerHistorySchema>

export const getSupplierHistorySchema = z.object({
  supplierId: z.string().optional(),
  search: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
})
export type GetSupplierHistoryInput = z.infer<typeof getSupplierHistorySchema>

export const getProcessingAnalysisSchema = z.object({
  processingId: z.string().optional(),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ALL']).default('ALL'),
  millType: z.enum(['OWN_MILL', 'MONTHLY_RENTED_MILL', 'EXTERNAL_MILL', 'ALL']).default('ALL'),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
})
export type GetProcessingAnalysisInput = z.infer<typeof getProcessingAnalysisSchema>

export const getPaymentHistorySchema = z.object({
  partyType: z.enum(['CUSTOMER', 'SUPPLIER', 'EXPENSE', 'WORKER', 'ALL']).default('ALL'),
  partyId: z.string().optional(),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'ALL']).default('ALL'),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(20),
})
export type GetPaymentHistoryInput = z.infer<typeof getPaymentHistorySchema>

export const getBusinessComparisonSchema = z.object({
  period1: z.enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'CUSTOM']).default('THIS_MONTH'),
  period2: z.enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'CUSTOM']).default('LAST_MONTH'),
  period1Start: z.string().optional(),
  period1End: z.string().optional(),
  period2Start: z.string().optional(),
  period2End: z.string().optional(),
})
export type GetBusinessComparisonInput = z.infer<typeof getBusinessComparisonSchema>

