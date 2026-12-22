import { getExpensesReport } from '@/modules/reporting/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getExpenseSummarySchema,
  GetExpenseSummaryInput,
} from './schemas'

export const getExpenseSummaryTool: AIToolDefinition<GetExpenseSummaryInput> = {
  name: 'getExpenseSummary',
  description:
    'Analyze operating expenses across mill rent, transport, fuel, milling/processing, hamali/labour wages, and other categories. Strictly distinguishes between expenses incurred and expenses paid, returning total incurred, cash paid, outstanding liabilities, and breakdown by payment status (UNPAID, PARTIAL, PAID). Restricted to Administrator role.',
  parameters: getExpenseSummarySchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetExpenseSummaryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to business expense summaries is restricted to Administrators.',
      }
    }

    try {
      const report = await getExpensesReport({
        period: input.period,
        startDate: input.startDate,
        endDate: input.endDate,
        category: input.category,
        paymentStatus: input.paymentStatus,
      })

      let rows = report.expenses
      if (input.search && input.search.trim() !== '') {
        const query = input.search.trim().toLowerCase()
        rows = rows.filter(
          (r) =>
            r.description.toLowerCase().includes(query) ||
            r.categoryLabel.toLowerCase().includes(query)
        )
      }

      return {
        success: true,
        data: {
          period: input.period,
          dateRange: report.dateRange,
          categoryFilter: input.category,
          paymentStatusFilter: input.paymentStatus,
          summary: {
            totalIncurred: report.totals.totalIncurred,
            totalPaid: report.totals.totalPaid,
            totalOutstandingDue: report.totals.totalOutstanding,
            counts: {
              totalExpenses: report.totals.expensesCount,
              unpaidCount: report.totals.unpaidCount,
              partialCount: report.totals.partialCount,
              paidCount: report.totals.paidCount,
            },
          },
          byCategory: report.categoryBreakdown.map((c) => ({
            category: c.category,
            label: c.label,
            count: c.count,
            amountIncurred: c.amountIncurred,
            amountPaid: c.amountPaid,
            amountDue: c.amountDue,
          })),
          expenses: rows.slice(0, 20).map((e) => ({
            id: e.id,
            date: e.expenseDate.toISOString().split('T')[0],
            category: e.category,
            categoryLabel: e.categoryLabel,
            description: e.description,
            amountIncurred: e.amount,
            amountPaid: e.amountPaid,
            amountDue: e.amountDue,
            paymentStatus: e.paymentStatus,
            paymentsCount: e.payments.length,
          })),
        },
        source: {
          type: 'EXPENSES',
          label: 'View Expenses Ledger',
          route: '/money/expenses',
        },
      }
    } catch (error) {
      console.error('[getExpenseSummaryTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve expense summary.',
      }
    }
  },
}
