import { AIToolDefinition } from '../types'
// Phase 1 Tools
import { getCurrentStockTool } from './get-current-stock'
import { getCustomerReceivablesTool } from './get-customer-receivables'
import { getSupplierPayablesTool } from './get-supplier-payables'
import { getOverduePaymentsTool } from './get-overdue-payments'
import { getPurchaseSummaryTool } from './get-purchase-summary'
import { getSalesSummaryTool } from './get-sales-summary'
import { getProcessingSummaryTool } from './get-processing-summary'
import { getRealizedProfitTool } from './get-realized-profit'
import { getTasksDueTool } from './get-tasks-due'
import { getUnsoldStockValueTool } from './get-unsold-stock-value'

// Phase 2 Tools
import { getPurchaseProfitDetailTool } from './get-purchase-profit-detail'
import { getStockTraceabilityTool } from './get-stock-traceability'
import { getProcurementSummaryTool } from './get-procurement-summary'
import { getExpenseSummaryTool } from './get-expense-summary'
import { getMarketPriceSummaryTool } from './get-market-price-summary'
import { getCustomerHistoryTool } from './get-customer-history'
import { getSupplierHistoryTool } from './get-supplier-history'
import { getProcessingAnalysisTool } from './get-processing-analysis'
import { getPaymentHistoryTool } from './get-payment-history'
import { getBusinessComparisonTool } from './get-business-comparison'

// Strictly read-only tools list (20 Approved Tools)
const ALL_AI_TOOLS: AIToolDefinition[] = [
  // Phase 1 (10 tools)
  getCurrentStockTool as unknown as AIToolDefinition,
  getCustomerReceivablesTool as unknown as AIToolDefinition,
  getSupplierPayablesTool as unknown as AIToolDefinition,
  getOverduePaymentsTool as unknown as AIToolDefinition,
  getPurchaseSummaryTool as unknown as AIToolDefinition,
  getSalesSummaryTool as unknown as AIToolDefinition,
  getProcessingSummaryTool as unknown as AIToolDefinition,
  getRealizedProfitTool as unknown as AIToolDefinition,
  getTasksDueTool as unknown as AIToolDefinition,
  getUnsoldStockValueTool as unknown as AIToolDefinition,

  // Phase 2 (10 tools)
  getPurchaseProfitDetailTool as unknown as AIToolDefinition,
  getStockTraceabilityTool as unknown as AIToolDefinition,
  getProcurementSummaryTool as unknown as AIToolDefinition,
  getExpenseSummaryTool as unknown as AIToolDefinition,
  getMarketPriceSummaryTool as unknown as AIToolDefinition,
  getCustomerHistoryTool as unknown as AIToolDefinition,
  getSupplierHistoryTool as unknown as AIToolDefinition,
  getProcessingAnalysisTool as unknown as AIToolDefinition,
  getPaymentHistoryTool as unknown as AIToolDefinition,
  getBusinessComparisonTool as unknown as AIToolDefinition,
]

const TOOL_MAP = new Map<string, AIToolDefinition>(
  ALL_AI_TOOLS.map((t) => [t.name, t])
)

/**
 * Returns approved tools matching the caller's role.
 * - ADMIN: All 20 tools.
 * - DATA_ENTRY: Only tools with requiredRole: 'DATA_ENTRY' (operational stock, purchase volume, sales volume, processing, tasks, traceability).
 */
export function getAvailableTools(role: 'ADMIN' | 'DATA_ENTRY'): AIToolDefinition[] {
  if (role === 'ADMIN') {
    return ALL_AI_TOOLS
  }
  return ALL_AI_TOOLS.filter((t) => t.requiredRole === 'DATA_ENTRY')
}

export function getToolByName(name: string): AIToolDefinition | undefined {
  return TOOL_MAP.get(name)
}

export function isToolRegistered(name: string): boolean {
  return TOOL_MAP.has(name)
}
