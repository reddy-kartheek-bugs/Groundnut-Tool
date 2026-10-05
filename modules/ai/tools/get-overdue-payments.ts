import {
  getPaymentFollowUpSummary,
  getCustomerFollowUps,
  getSupplierFollowUps,
  getExpenseFollowUps,
} from '@/modules/finance/follow-up-queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getOverduePaymentsSchema, GetOverduePaymentsInput } from './schemas'

export const getOverduePaymentsTool: AIToolDefinition<GetOverduePaymentsInput> = {
  name: 'getOverduePayments',
  description:
    'Retrieve overdue payments and payment follow-ups due today across customer receivables, supplier payables, and operating expenses. Categorized strictly using recorded promised payment dates and authoritative aging rules. Restricted to Administrator role.',
  parameters: getOverduePaymentsSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetOverduePaymentsInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to financial payment follow-ups and overdue tracking is restricted to Administrators.',
      }
    }

    try {
      const summary = await getPaymentFollowUpSummary()

      let overdueReceivables: unknown[] = []
      let overduePayables: unknown[] = []
      let overdueExpenses: unknown[] = []

      if (input.category === 'ALL' || input.category === 'RECEIVABLES') {
        const custFollowUps = await getCustomerFollowUps({ search: input.search })
        overdueReceivables = custFollowUps
          .filter((c) => c.dueDateStatus === 'OVERDUE' || c.dueDateStatus === 'DUE_TODAY')
          .slice(0, 15)
          .map((c) => ({
            customerId: c.customerId,
            customerName: c.name,
            phone: c.phone,
            outstandingAmount: c.totalOutstanding,
            dueDateStatus: c.dueDateStatus,
            promisedPaymentDate: c.promisedPaymentDate,
            nextFollowUpDate: c.nextFollowUpDate,
            oldestUnpaidSale: c.oldestSaleNumber,
            activeTaskTitle: c.activeTaskTitle,
          }))
      }

      if (input.category === 'ALL' || input.category === 'PAYABLES') {
        const suppFollowUps = await getSupplierFollowUps({ search: input.search })
        overduePayables = suppFollowUps
          .filter((s) => s.dueDateStatus === 'OVERDUE' || s.dueDateStatus === 'DUE_TODAY')
          .slice(0, 15)
          .map((s) => ({
            supplierId: s.supplierId,
            supplierName: s.name,
            phone: s.phone,
            outstandingAmount: s.totalOutstanding,
            dueDateStatus: s.dueDateStatus,
            promisedPaymentDate: s.promisedPaymentDate,
            nextFollowUpDate: s.nextFollowUpDate,
            oldestUnpaidPurchase: s.oldestPurchaseNumber,
            activeTaskTitle: s.activeTaskTitle,
          }))
      }

      if (input.category === 'ALL' || input.category === 'EXPENSES') {
        const expFollowUps = await getExpenseFollowUps({ search: input.search })
        overdueExpenses = expFollowUps
          .filter((e) => e.dueDateStatus === 'OVERDUE' || e.dueDateStatus === 'DUE_TODAY')
          .slice(0, 15)
          .map((e) => ({
            expenseId: e.id,
            description: e.description,
            category: e.category,
            outstandingAmount: e.amountOutstanding,
            dueDateStatus: e.dueDateStatus,
            dueDate: e.dueDate,
            nextFollowUpDate: e.nextFollowUpDate,
            activeTaskTitle: e.activeTaskTitle,
          }))
      }

      return {
        success: true,
        data: {
          summary: {
            toReceiveOverdueCount: summary.toReceive.overdueCount,
            toReceiveDueTodayCount: summary.toReceive.dueTodayCount,
            totalReceivableOutstanding: summary.toReceive.totalOutstanding,
            toPayOverdueCount: summary.toPay.overdueCount,
            toPayDueTodayCount: summary.toPay.dueTodayCount,
            totalSupplierOutstanding: summary.toPay.totalSupplierOutstanding,
            expensesOverdueCount: summary.expenses.overdueCount,
            expensesDueTodayCount: summary.expenses.dueTodayCount,
            totalExpenseOutstanding: summary.expenses.totalOutstanding,
          },
          overdueReceivables,
          overduePayables,
          overdueExpenses,
        },
        source: {
          type: 'PAYMENT_FOLLOW_UP',
          label: 'View Payment Follow-ups',
          route: '/money/follow-ups',
        },
      }
    } catch (error) {
      console.error('[getOverduePaymentsTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve overdue payments.',
      }
    }
  },
}
