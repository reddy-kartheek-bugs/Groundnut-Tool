import {
  getPurchaseProfitability,
  getPurchaseProfitabilityReport,
  PurchaseProfitStatus,
} from '@/modules/procurement/profitability'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getPurchaseProfitDetailSchema,
  GetPurchaseProfitDetailInput,
} from './schemas'

export const getPurchaseProfitDetailTool: AIToolDefinition<GetPurchaseProfitDetailInput> = {
  name: 'getPurchaseProfitDetail',
  description:
    'Retrieve granular purchase profitability and cost-return breakdown for specific purchase lots or filtered by supplier and date range. Covers purchase price, linked procurement/trip costs, processing fees, output sales, realized profit, and unsold stock market valuation. Restricted to Administrator role.',
  parameters: getPurchaseProfitDetailSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetPurchaseProfitDetailInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to purchase profitability details is restricted to Administrators.',
      }
    }

    try {
      if (input.purchaseId) {
        const item = await getPurchaseProfitability(input.purchaseId, context.tenantId)
        if (!item) {
          return {
            success: true,
            data: {
              message: `No purchase record found for ID ${input.purchaseId}.`,
            },
          }
        }

        const p = item.purchase
        const prof = item.profitability
        const inv = item.investmentSummary
        const proc = item.procurementCosts
        const mill = item.processingCosts
        const sales = item.salesSummary
        const stock = item.remainingStock

        return {
          success: true,
          data: {
            purchaseId: p.id,
            purchaseNumber: p.purchaseNumber,
            purchaseDate: p.purchaseDate.toISOString().split('T')[0],
            supplier: {
              id: p.supplierId,
              name: p.supplierName,
              phone: p.supplierPhone,
              village: p.village,
              sourceType: p.sourceType,
              brokerName: p.brokerName,
            },
            specifications: {
              variety: p.variety,
              quality: p.quality || 'Standard',
              sizeGrade: p.sizeGrade || 'Unspecified',
              stockState: p.stockState,
              totalWeightKg: p.totalWeightKg,
              equivalentBags: p.equivalentBags,
              ratePerBag: p.ratePerBag,
              referenceBagWeightKg: p.referenceBagWeightKg,
            },
            costAndInvestment: {
              rawPurchaseCost: inv.purchaseCost,
              tripProcurementCosts: inv.procurementCosts,
              procurementTripId: proc.tripId,
              tripNumber: proc.tripNumber,
              tripCostAllocationNote: proc.allocationNote,
              recordedProcessingCosts: inv.processingCosts,
              totalApplicableInvestment: inv.totalApplicableInvestment,
              supplierPaymentStatus: inv.supplierPaymentStatus,
              supplierPaid: inv.supplierAmountPaid,
              supplierDue: inv.supplierAmountDue,
            },
            processingInformation: {
              hasProcessing: mill.runs.length > 0,
              runCount: mill.runs.length,
              runs: mill.runs.map((r) => ({
                processingNumber: r.processingNumber,
                processingDate: r.processingDate.toISOString().split('T')[0],
                millType: r.millType,
                externalMillName: r.externalMillName,
                status: r.status,
                inputKg: r.inputQuantityKg,
                inputBags: r.inputEquivalentBags,
                allocatedCost: r.allocatedCost,
                costNote: r.costNote,
                outputCount: r.outputs.length,
              })),
            },
            salesAndRevenue: {
              totalKgSold: sales.totalKgSold,
              totalBagsSold: sales.totalBagsSold,
              realizedRevenue: sales.totalRealizedRevenue,
              grossRevenue: sales.totalGrossRevenue,
              returnsDeducted: sales.totalReturnsDeducted,
              linkedSalesCount: item.allLinkedSales.length,
              customerAmountCollected: sales.totalCustomerAmountPaid,
              customerAmountPending: sales.totalCustomerAmountDue,
            },
            remainingStock: {
              totalRemainingKg: stock.totalRemainingKg,
              totalRemainingBags: stock.totalRemainingBags,
              estimatedMarketValue: prof.estimatedRemainingStockValue,
              lotsCount: stock.items.length,
            },
            profitabilitySummary: {
              status: prof.status,
              statusLabel: prof.statusLabel,
              statusDescription: prof.statusDescription,
              costOfSoldStock: prof.costOfSoldStock,
              realizedProfit: prof.realizedProfit,
              profitMarginPercent: prof.profitMarginPercent,
              projectedTotalValue: prof.projectedTotalValue,
              projectedNetReturn: prof.projectedNetReturn,
              traceabilityCompleteness: prof.traceabilityCompleteness,
              traceabilityNotes: prof.traceabilityNotes,
            },
            authoritativeRulesNote:
              'Realized profit is strictly derived from closed sales linked to this purchase. Payments collected/due are cashflow tracking and strictly distinct from profit. Unsold stock uses current market price valuation.',
          },
          source: {
            type: 'PURCHASE_PROFITABILITY',
            id: p.id,
            label: `View Profitability: ${p.purchaseNumber}`,
            route: `/purchases/${p.id}/profitability`,
          },
        }
      }

      // Query multi-purchase profitability report
      const report = await getPurchaseProfitabilityReport({
        startDate: input.dateFrom,
        endDate: input.dateTo,
        supplierId: input.supplierId,
        status: input.status as PurchaseProfitStatus | 'ALL',
      })

      const topPurchases = report.results.slice(0, input.limit || 5).map((r) => ({
        purchaseId: r.purchase.id,
        purchaseNumber: r.purchase.purchaseNumber,
        purchaseDate: r.purchase.purchaseDate.toISOString().split('T')[0],
        supplierName: r.purchase.supplierName,
        village: r.purchase.village,
        variety: r.purchase.variety,
        totalWeightKg: r.purchase.totalWeightKg,
        totalInvestment: r.investmentSummary.totalApplicableInvestment,
        realizedRevenue: r.salesSummary.totalRealizedRevenue,
        realizedProfit: r.profitability.realizedProfit,
        profitMarginPercent: r.profitability.profitMarginPercent,
        status: r.profitability.status,
        statusLabel: r.profitability.statusLabel,
        remainingBags: r.remainingStock.totalRemainingBags,
        estimatedRemainingValue: r.profitability.estimatedRemainingStockValue,
      }))

      return {
        success: true,
        data: {
          summary: report.summary,
          purchases: topPurchases,
          totalPurchasesEvaluated: report.results.length,
        },
        source: {
          type: 'REPORTS',
          label: 'View Purchases Profitability Report',
          route: '/reports?tab=purchases',
        },
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      return {
        success: false,
        error: `Failed to retrieve purchase profitability details: ${msg}`,
      }
    }
  },
}
