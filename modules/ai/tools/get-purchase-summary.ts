import { getPurchasesReport } from '@/modules/reporting/queries'
import { getVillagesProcurementSummary } from '@/modules/procurement/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getPurchaseSummarySchema, GetPurchaseSummaryInput } from './schemas'

export const getPurchaseSummaryTool: AIToolDefinition<GetPurchaseSummaryInput> = {
  name: 'getPurchaseSummary',
  description:
    'Retrieve procurement and purchase summaries for a given date range or period (TODAY, THIS_WEEK, THIS_MONTH, ALL_TIME, CUSTOM). Returns total weight in KG, equivalent bags, purchase counts, supplier breakdown, and village sourcing statistics. Financial values are available only to Administrator.',
  parameters: getPurchaseSummarySchema,
  requiredRole: 'DATA_ENTRY', // Volume/operational data accessible to all, financial values scoped to role
  execute: async (
    input: GetPurchaseSummaryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    try {
      const report = await getPurchasesReport({
        period: input.period,
        startDate: input.startDate,
        endDate: input.endDate,
        supplierId: input.supplierId,
        stockState: input.stockState === 'ALL' ? undefined : input.stockState,
      })

      const villages = await getVillagesProcurementSummary()
      const filteredVillages = input.village
        ? villages.filter((v) => v.village.toLowerCase().includes(input.village!.toLowerCase()))
        : villages

      const isAdmin = context.userRole === 'ADMIN'

      return {
        success: true,
        data: {
          periodLabel: report.dateRange.label,
          summary: {
            totalWeightKg: report.totals.totalKg,
            totalEquivalentBags: report.totals.totalBags,
            purchaseCount: report.totals.purchasesCount,
            totalAmount: isAdmin ? report.totals.totalAmount : null,
            totalPaid: isAdmin ? report.totals.amountPaid : null,
            totalDue: isAdmin ? report.totals.amountDue : null,
            uniqueSuppliersCount: report.supplierBreakdown.length,
          },
          bySupplier: report.supplierBreakdown.slice(0, 10).map((s) => ({
            supplierName: s.supplierName,
            totalWeightKg: s.totalKg,
            equivalentBags: s.totalBags,
            purchaseCount: s.purchasesCount,
            totalAmount: isAdmin ? s.totalAmount : null,
          })),
          byVillage: filteredVillages.slice(0, 10).map((v) => ({
            village: v.village,
            totalWeightKg: v.totalWeightKg,
            equivalentBags: v.totalEquivalentBags,
            purchasesCount: v.totalPurchases,
            uniqueFarmersCount: v.uniqueFarmersCount,
            avgKernelPercentage: v.avgKernelPercentage,
            totalAmount: isAdmin ? v.totalAmount : null,
          })),
          recentPurchases: report.purchases.slice(0, 10).map((r) => ({
            purchaseNumber: r.purchaseNumber,
            date: r.purchaseDate,
            supplier: r.supplierName,
            variety: r.variety,
            weightKg: r.totalWeightKg,
            bags: r.equivalentBags,
            totalAmount: isAdmin ? r.totalAmount : null,
            paymentStatus: isAdmin ? r.paymentStatus : null,
          })),
        },
        source: {
          type: 'PURCHASE',
          label: 'View Purchases',
          route: '/purchases',
        },
      }
    } catch (error) {
      console.error('[getPurchaseSummaryTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve purchase summary.',
      }
    }
  },
}
