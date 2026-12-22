import { z } from 'zod'

const optionalDateString = z
  .string()
  .max(64)
  .optional()
  .refine(
    (val) => !val || !val.trim() || !Number.isNaN(Date.parse(val)),
    'Invalid date string'
  )

const optionalFilterText = z.string().max(200).optional()

export const getCurrentStockSchema = z.object({
  stockType: z.enum(['RAW', 'PROCESSED', 'HUSK', 'ALL']).default('ALL'),
  storageLocation: optionalFilterText,
  variety: optionalFilterText,
  quality: optionalFilterText,
  sizeGrade: optionalFilterText,
})
export type GetCurrentStockInput = z.infer<typeof getCurrentStockSchema>

export const getCustomerReceivablesSchema = z.object({
  customerId: optionalFilterText,
  search: optionalFilterText,
})
export type GetCustomerReceivablesInput = z.infer<typeof getCustomerReceivablesSchema>

export const getSupplierPayablesSchema = z.object({
  supplierId: optionalFilterText,
  includeExternalMills: z.boolean().default(true),
  search: optionalFilterText,
})
export type GetSupplierPayablesInput = z.infer<typeof getSupplierPayablesSchema>

export const getOverduePaymentsSchema = z.object({
  category: z.enum(['ALL', 'RECEIVABLES', 'PAYABLES', 'EXPENSES']).default('ALL'),
  search: optionalFilterText,
})
export type GetOverduePaymentsInput = z.infer<typeof getOverduePaymentsSchema>

export const getPurchaseSummarySchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: optionalDateString,
  endDate: optionalDateString,
  supplierId: optionalFilterText,
  village: optionalFilterText,
  stockState: z.enum(['RAW', 'PROCESSED', 'ALL']).default('ALL'),
})
export type GetPurchaseSummaryInput = z.infer<typeof getPurchaseSummarySchema>

export const getSalesSummarySchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: optionalDateString,
  endDate: optionalDateString,
  customerId: optionalFilterText,
  variety: optionalFilterText,
  quality: optionalFilterText,
  sizeGrade: optionalFilterText,
})
export type GetSalesSummaryInput = z.infer<typeof getSalesSummarySchema>

export const getProcessingSummarySchema = z.object({
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ALL']).default('ALL'),
  millType: z.enum(['OWN_MILL', 'MONTHLY_RENTED_MILL', 'EXTERNAL_MILL', 'ALL']).default('ALL'),
  startDate: optionalDateString,
  endDate: optionalDateString,
})
export type GetProcessingSummaryInput = z.infer<typeof getProcessingSummarySchema>

export const getRealizedProfitSchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: optionalDateString,
  endDate: optionalDateString,
  purchaseId: optionalFilterText,
})
export type GetRealizedProfitInput = z.infer<typeof getRealizedProfitSchema>

export const getTasksDueSchema = z.object({
  view: z.enum(['TODAY', 'OVERDUE', 'UPCOMING', 'ALL']).default('TODAY'),
  taskType: optionalFilterText,
  priority: optionalFilterText,
})
export type GetTasksDueInput = z.infer<typeof getTasksDueSchema>

export const getUnsoldStockValueSchema = z.object({
  asOfDate: optionalDateString,
  variety: optionalFilterText,
  quality: optionalFilterText,
  stockState: z.enum(['RAW', 'PROCESSED', 'ALL']).default('ALL'),
})
export type GetUnsoldStockValueInput = z.infer<typeof getUnsoldStockValueSchema>

// ==========================================
// PHASE 2 BUSINESS TOOLS SCHEMAS
// ==========================================

export const getPurchaseProfitDetailSchema = z.object({
  purchaseId: optionalFilterText,
  supplierId: optionalFilterText,
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
  status: z
    .enum(['FULLY_SOLD', 'PARTIALLY_SOLD', 'UNSOLD', 'PROCESSING_INCOMPLETE', 'RAW_SOLD', 'ALREADY_PROCESSED_SOLD', 'NOT_PROCESSED', 'ALL'])
    .default('ALL'),
  limit: z.number().int().min(1).max(20).default(5),
})
export type GetPurchaseProfitDetailInput = z.infer<typeof getPurchaseProfitDetailSchema>

export const getStockTraceabilitySchema = z.object({
  purchaseId: optionalFilterText,
  stockId: optionalFilterText,
  processingRunId: optionalFilterText,
  saleId: optionalFilterText,
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
  quality: optionalFilterText,
  size: optionalFilterText,
})
export type GetStockTraceabilityInput = z.infer<typeof getStockTraceabilitySchema>

export const getProcurementSummarySchema = z.object({
  tripId: optionalFilterText,
  village: optionalFilterText,
  supplierId: optionalFilterText,
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
})
export type GetProcurementSummaryInput = z.infer<typeof getProcurementSummarySchema>

export const getExpenseSummarySchema = z.object({
  period: z
    .enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'ALL_TIME', 'CUSTOM'])
    .default('THIS_MONTH'),
  startDate: optionalDateString,
  endDate: optionalDateString,
  category: z.enum(['MILL_RENT', 'TRANSPORT', 'FUEL', 'PROCESSING', 'LABOUR', 'OTHER', 'ALL']).default('ALL'),
  paymentStatus: z.enum(['UNPAID', 'PARTIAL', 'PAID', 'ALL']).default('ALL'),
  search: optionalFilterText,
})
export type GetExpenseSummaryInput = z.infer<typeof getExpenseSummarySchema>

export const getMarketPriceSummarySchema = z.object({
  stockState: z.enum(['RAW', 'PROCESSED', 'ALL']).default('ALL'),
  variety: optionalFilterText,
  quality: optionalFilterText,
  sizeGrade: optionalFilterText,
  asOfDate: optionalDateString,
  includeHistory: z.boolean().default(false),
})
export type GetMarketPriceSummaryInput = z.infer<typeof getMarketPriceSummarySchema>

export const getCustomerHistorySchema = z.object({
  customerId: optionalFilterText,
  search: optionalFilterText,
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
})
export type GetCustomerHistoryInput = z.infer<typeof getCustomerHistorySchema>

export const getSupplierHistorySchema = z.object({
  supplierId: optionalFilterText,
  search: optionalFilterText,
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
})
export type GetSupplierHistoryInput = z.infer<typeof getSupplierHistorySchema>

export const getProcessingAnalysisSchema = z.object({
  processingId: optionalFilterText,
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ALL']).default('ALL'),
  millType: z.enum(['OWN_MILL', 'MONTHLY_RENTED_MILL', 'EXTERNAL_MILL', 'ALL']).default('ALL'),
  dateFrom: optionalDateString,
  dateTo: optionalDateString,
})
export type GetProcessingAnalysisInput = z.infer<typeof getProcessingAnalysisSchema>

export const getPaymentHistorySchema = z.object({
  partyType: z.enum(['CUSTOMER', 'SUPPLIER', 'EXPENSE', 'WORKER', 'ALL']).default('ALL'),
  partyId: optionalFilterText,
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'ALL']).default('ALL'),
  startDate: optionalDateString,
  endDate: optionalDateString,
  limit: z.number().int().min(1).max(50).default(20),
})
export type GetPaymentHistoryInput = z.infer<typeof getPaymentHistorySchema>

export const getBusinessComparisonSchema = z.object({
  period1: z.enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'CUSTOM']).default('THIS_MONTH'),
  period2: z.enum(['TODAY', 'YESTERDAY', 'THIS_WEEK', 'THIS_MONTH', 'LAST_MONTH', 'THIS_YEAR', 'CUSTOM']).default('LAST_MONTH'),
  period1Start: optionalDateString,
  period1End: optionalDateString,
  period2Start: optionalDateString,
  period2End: optionalDateString,
})
export type GetBusinessComparisonInput = z.infer<typeof getBusinessComparisonSchema>

