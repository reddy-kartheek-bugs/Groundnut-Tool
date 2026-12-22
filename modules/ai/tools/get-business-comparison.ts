import {
  getPurchasesReport,
  getSalesReport,
  getExpensesReport,
  getProcessingReport,
  getProfitReport,
} from '@/modules/reporting/queries'
import { ReportPeriod } from '@/modules/reporting/types'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getBusinessComparisonSchema,
  GetBusinessComparisonInput,
} from './schemas'

export interface MetricComparisonItem {
  metric: string
  unit: string
  period1Value: number
  period2Value: number
  absoluteDifference: number
  percentageChange: number | null
  trend: 'UP' | 'DOWN' | 'FLAT'
}

export const getBusinessComparisonTool: AIToolDefinition<GetBusinessComparisonInput> = {
  name: 'getBusinessComparison',
  description:
    'Compare core business performance between two time periods (e.g., this month vs last month, this year vs last year, or custom dates). Compares authoritative domain figures for Purchases, Sales, Milling & Processing, Operating Expenses, and Realized Traceable Profit. Reuses official reporting services; zero invented metrics. Restricted to Administrator role.',
  parameters: getBusinessComparisonSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetBusinessComparisonInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to comparative business performance metrics is restricted to Administrators.',
      }
    }

    try {
      // 1. Run authoritative domain reports for Period 1
      const [
        purchasesP1,
        salesP1,
        expensesP1,
        processingP1,
        profitP1,
      ] = await Promise.all([
        getPurchasesReport({
          period: input.period1 as ReportPeriod,
          startDate: input.period1Start,
          endDate: input.period1End,
        }),
        getSalesReport({
          period: input.period1 as ReportPeriod,
          startDate: input.period1Start,
          endDate: input.period1End,
        }),
        getExpensesReport({
          period: input.period1 as ReportPeriod,
          startDate: input.period1Start,
          endDate: input.period1End,
        }),
        getProcessingReport({
          period: input.period1 as ReportPeriod,
          startDate: input.period1Start,
          endDate: input.period1End,
        }),
        getProfitReport({
          period: input.period1 as ReportPeriod,
          startDate: input.period1Start,
          endDate: input.period1End,
        }),
      ])

      // 2. Run authoritative domain reports for Period 2
      const [
        purchasesP2,
        salesP2,
        expensesP2,
        processingP2,
        profitP2,
      ] = await Promise.all([
        getPurchasesReport({
          period: input.period2 as ReportPeriod,
          startDate: input.period2Start,
          endDate: input.period2End,
        }),
        getSalesReport({
          period: input.period2 as ReportPeriod,
          startDate: input.period2Start,
          endDate: input.period2End,
        }),
        getExpensesReport({
          period: input.period2 as ReportPeriod,
          startDate: input.period2Start,
          endDate: input.period2End,
        }),
        getProcessingReport({
          period: input.period2 as ReportPeriod,
          startDate: input.period2Start,
          endDate: input.period2End,
        }),
        getProfitReport({
          period: input.period2 as ReportPeriod,
          startDate: input.period2Start,
          endDate: input.period2End,
        }),
      ])

      const buildMetric = (
        name: string,
        unit: string,
        val1: number,
        val2: number
      ): MetricComparisonItem => {
        const diff = Math.round((val1 - val2) * 100) / 100
        const pct =
          val2 !== 0
            ? Math.round(((val1 - val2) / Math.abs(val2)) * 1000) / 10
            : null
        const trend = diff > 0 ? 'UP' : diff < 0 ? 'DOWN' : 'FLAT'
        return {
          metric: name,
          unit,
          period1Value: Math.round(val1 * 100) / 100,
          period2Value: Math.round(val2 * 100) / 100,
          absoluteDifference: diff,
          percentageChange: pct,
          trend,
        }
      }

      const comparisons: MetricComparisonItem[] = [
        // Procurement
        buildMetric('Purchases Count', 'transactions', purchasesP1.totals.purchasesCount, purchasesP2.totals.purchasesCount),
        buildMetric('Purchase Volume', 'KG', purchasesP1.totals.totalKg, purchasesP2.totals.totalKg),
        buildMetric('Purchase Reference Bags', '43kg bags', purchasesP1.totals.totalBags, purchasesP2.totals.totalBags),
        buildMetric('Total Purchase Cost', '₹', purchasesP1.totals.totalAmount, purchasesP2.totals.totalAmount),

        // Sales
        buildMetric('Sales Count', 'transactions', salesP1.totals.salesCount, salesP2.totals.salesCount),
        buildMetric('Sales Volume', 'KG', salesP1.totals.totalKg, salesP2.totals.totalKg),
        buildMetric('Sales Bags', 'bags', salesP1.totals.totalBags, salesP2.totals.totalBags),
        buildMetric('Gross Sales Revenue', '₹', salesP1.totals.grossAmount, salesP2.totals.grossAmount),
        buildMetric('Net Sales Revenue (After Returns)', '₹', salesP1.totals.totalAmount, salesP2.totals.totalAmount),
        buildMetric('Customer Cash Collected', '₹', salesP1.totals.amountReceived, salesP2.totals.amountReceived),

        // Processing
        buildMetric('Processing Runs', 'runs', processingP1.totals.runsCount, processingP2.totals.runsCount),
        buildMetric('Processing Input Weight', 'KG', processingP1.totals.totalInputKg, processingP2.totals.totalInputKg),
        buildMetric('Milled Kernel Output', 'KG', processingP1.totals.totalKernelKg, processingP2.totals.totalKernelKg),

        // Expenses
        buildMetric('Operating Expenses Incurred', '₹', expensesP1.totals.totalIncurred, expensesP2.totals.totalIncurred),
        buildMetric('Operating Expenses Paid', '₹', expensesP1.totals.totalPaid, expensesP2.totals.totalPaid),
        buildMetric('Operating Expenses Outstanding', '₹', expensesP1.totals.totalOutstanding, expensesP2.totals.totalOutstanding),

        // Realized Operational Margins
        buildMetric('Net Operational Margin', '₹', profitP1.margins.netOperationalMargin, profitP2.margins.netOperationalMargin),
        buildMetric('Cash Realized Margin', '₹', profitP1.margins.cashRealizedMargin, profitP2.margins.cashRealizedMargin),
      ]

      return {
        success: true,
        data: {
          period1: {
            label: input.period1,
            dateRange: purchasesP1.dateRange,
          },
          period2: {
            label: input.period2,
            dateRange: purchasesP2.dateRange,
          },
          metrics: comparisons,
          analyticalObservations: {
            salesRevenueTrend: comparisons.find((c) => c.metric === 'Net Sales Revenue (After Returns)')?.trend,
            salesVolumeTrend: comparisons.find((c) => c.metric === 'Sales Volume')?.trend,
            profitTrend: comparisons.find((c) => c.metric === 'Net Operational Margin')?.trend,
            expenseTrend: comparisons.find((c) => c.metric === 'Operating Expenses Incurred')?.trend,
          },
          businessRuleReminder:
            'All metrics are strictly grounded in authoritative domain transactions. Realized profit reflects completed purchase-to-sale traceability, excluding unsold inventory market valuations.',
        },
        source: {
          type: 'REPORTS',
          label: 'View Business Reports',
          route: '/reports',
        },
      }
    } catch (error) {
      console.error('[getBusinessComparisonTool] Error:', error)
      return {
        success: false,
        error: 'Failed to execute comparative business analysis.',
      }
    }
  },
}
