import {
  getPurchaseProfitabilityReport,
  getPurchaseProfitability,
} from '@/modules/procurement/profitability'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getRealizedProfitSchema, GetRealizedProfitInput } from './schemas'

export const getRealizedProfitTool: AIToolDefinition<GetRealizedProfitInput> = {
  name: 'getRealizedProfit',
  description:
    'Retrieve authoritative purchase-to-sale realized profit. Strictly reflects closed and realized profit derived from actual purchase-to-sale traceability. Distinguishes realized profit from cash collection and unsold inventory valuation. Restricted to Administrator role.',
  parameters: getRealizedProfitSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetRealizedProfitInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to financial profitability and profit reports is restricted to Administrators.',
      }
    }

    try {
      if (input.purchaseId) {
        const single = await getPurchaseProfitability(input.purchaseId, context.tenantId)
        if (!single) {
          return {
            success: true,
            data: {
              message: `No profitability record found for purchase ID ${input.purchaseId}. Traceability may be pending.`,
            },
          }
        }

        return {
          success: true,
          data: {
            purchaseNumber: single.purchase.purchaseNumber,
            supplierName: single.purchase.supplierName,
            status: single.profitability.status,
            traceabilityCompleteness: single.profitability.traceabilityCompleteness,
            realizedProfit: single.profitability.realizedProfit,
            realizedProfitMarginPercent: single.profitability.profitMarginPercent,
            realizedSalesRevenue: single.profitability.realizedSalesRevenue,
            totalApplicableInvestment: single.investmentSummary.totalApplicableInvestment,
            estimatedRemainingStockValue: single.profitability.estimatedRemainingStockValue,
            projectedTotalValue: single.profitability.projectedTotalValue,
            notes:
              'Realized profit represents actual revenue from sales linked to this purchase minus the cost of sold stock. Estimated remaining stock value is based on current market prices and is NOT realized profit.',
          },
          source: {
            type: 'PURCHASE_PROFITABILITY',
            id: single.purchase.id,
            label: `View Profit for ${single.purchase.purchaseNumber}`,
            route: `/purchases/${single.purchase.id}/profitability`,
          },
        }
      }

      const report = await getPurchaseProfitabilityReport({
        startDate: input.startDate,
        endDate: input.endDate,
      })
      const allSummary = report

      const completedLots = allSummary.results.filter(
        (r) => r.profitability.status === 'FULLY_SOLD'
      )
      const partiallySoldLots = allSummary.results.filter(
        (r) => r.profitability.status === 'PARTIALLY_SOLD'
      )
      const unsoldLots = allSummary.results.filter(
        (r) => r.profitability.status === 'UNSOLD'
      )

      return {
        success: true,
        data: {
          summary: {
            totalEvaluatedLots: allSummary.summary.count,
            totalRealizedProfit: allSummary.summary.totalRealizedProfit,
            totalRealizedRevenue: allSummary.summary.totalRevenue,
            totalInvestment: allSummary.summary.totalInvestment,
            totalEstimatedRemainingStockValue: allSummary.summary.totalEstimatedRemainingValue,
            overallProjectedNetReturn: allSummary.summary.overallProjectedNetReturn,
            completedLotsCount: completedLots.length,
            partiallySoldLotsCount: partiallySoldLots.length,
            unsoldLotsCount: unsoldLots.length,
          },
          importantNotice:
            'Realized profit only includes earnings from verified completed and partially-sold lots traced to sales. Estimated remaining stock value uses market prices and is NOT realized profit or cash in hand.',
          topProfitableLots: allSummary.results
            .filter((r) => r.profitability.realizedProfit > 0)
            .sort((a, b) => b.profitability.realizedProfit - a.profitability.realizedProfit)
            .slice(0, 5)
            .map((r) => ({
              purchaseId: r.purchase.id,
              purchaseNumber: r.purchase.purchaseNumber,
              supplierName: r.purchase.supplierName,
              realizedProfit: r.profitability.realizedProfit,
              profitMarginPercent: r.profitability.profitMarginPercent,
              status: r.profitability.status,
            })),
        },
        source: {
          type: 'PROFIT_REPORT',
          label: 'View Profitability Report',
          route: '/reports',
        },
      }
    } catch (error) {
      console.error('[getRealizedProfitTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve realized profit.',
      }
    }
  },
}
