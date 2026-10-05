import { getSalesReport } from '@/modules/reporting/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getSalesSummarySchema, GetSalesSummaryInput } from './schemas'

export const getSalesSummaryTool: AIToolDefinition<GetSalesSummaryInput> = {
  name: 'getSalesSummary',
  description:
    'Retrieve sales summaries for a period (TODAY, THIS_WEEK, THIS_MONTH, ALL_TIME, CUSTOM). Returns actual net sales weight in KG, equivalent bags, customer purchase rankings, and grade distribution. Revenue and financial totals are available only to Administrator.',
  parameters: getSalesSummarySchema,
  requiredRole: 'DATA_ENTRY', // Volumes accessible to all, revenue values scoped to role
  execute: async (
    input: GetSalesSummaryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    try {
      const report = await getSalesReport({
        period: input.period,
        startDate: input.startDate,
        endDate: input.endDate,
        customerId: input.customerId,
      })

      const isAdmin = context.userRole === 'ADMIN'

      return {
        success: true,
        data: {
          periodLabel: report.dateRange.label,
          summary: {
            netWeightKg: report.totals.totalKg,
            netBags: report.totals.totalBags,
            salesCount: report.totals.salesCount,
            netRevenue: isAdmin ? report.totals.totalAmount : null,
            totalCollected: isAdmin ? report.totals.amountReceived : null,
            totalOutstanding: isAdmin ? report.totals.amountDue : null,
            returnsCount: report.returns.length,
            returnedAmount: isAdmin ? report.totals.returnedAmount : null,
          },
          byCustomer: report.customerBreakdown.slice(0, 10).map((c) => ({
            customerName: c.customerName,
            netWeightKg: c.totalKg,
            netBags: c.totalBags,
            salesCount: c.salesCount,
            netRevenue: isAdmin ? c.totalAmount : null,
          })),
          byGrade: report.gradeBreakdown.slice(0, 10).map((g) => ({
            grade: g.gradeKey,
            netWeightKg: g.totalKg,
            netBags: g.totalBags,
            itemCount: 1,
            netRevenue: isAdmin ? g.totalAmount : null,
          })),
          recentSales: report.sales.slice(0, 10).map((r) => ({
            saleNumber: r.saleNumber,
            date: r.saleDate,
            customer: r.customerName,
            weightKg: r.totalWeightKg,
            bags: r.totalBags,
            netAmount: isAdmin ? r.totalAmount : null,
            paymentStatus: isAdmin ? r.paymentStatus : null,
          })),
        },
        source: {
          type: 'SALE',
          label: 'View Sales',
          route: '/sales',
        },
      }
    } catch (error) {
      console.error('[getSalesSummaryTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve sales summary.',
      }
    }
  },
}
