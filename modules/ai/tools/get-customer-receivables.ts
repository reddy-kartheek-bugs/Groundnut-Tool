import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getCustomerReceivablesSchema, GetCustomerReceivablesInput } from './schemas'

export const getCustomerReceivablesTool: AIToolDefinition<GetCustomerReceivablesInput> = {
  name: 'getCustomerReceivables',
  description:
    'Retrieve customer trade receivables, outstanding credit balances, and debtor list. Respects the authoritative oldest-first payment allocation and admin manual overrides. Restricted to Administrator role.',
  parameters: getCustomerReceivablesSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetCustomerReceivablesInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to financial receivables and customer balances is restricted to Administrators.',
      }
    }

    try {
      const summary = await getCustomerReceivablesSummary({
        search: input.search,
      })

      let debtors = summary.debtors
      if (input.customerId) {
        debtors = debtors.filter((d) => d.customer.id === input.customerId)
      }

      return {
        success: true,
        data: {
          summary: {
            totalReceivable: summary.totalReceivable,
            totalCustomerCredit: summary.totalCustomerCredit,
            totalSalesValue: summary.totalSalesValue,
            totalReceivedValue: summary.totalReceivedValue,
            activeDebtorsCount: summary.activeDebtorsCount,
          },
          debtors: debtors.slice(0, 20).map((d) => ({
            customerId: d.customer.id,
            customerName: d.customer.name,
            phone: d.customer.phone,
            location: d.customer.location,
            contactType: d.customer.contactType,
            totalSales: d.totalSales,
            totalReceived: d.totalReceived,
            outstandingDue: d.totalDue,
            customerCredit: d.customerCredit,
            salesCount: d.salesCount,
            lastSaleDate: d.lastSaleDate ? d.lastSaleDate.toISOString().split('T')[0] : null,
            lastPaymentDate: d.lastPaymentDate ? d.lastPaymentDate.toISOString().split('T')[0] : null,
          })),
        },
        source: {
          type: 'CUSTOMER_RECEIVABLE',
          label: 'View Customer Receivables',
          route: '/money/to-receive',
        },
      }
    } catch (error) {
      console.error('[getCustomerReceivablesTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve customer receivables.',
      }
    }
  },
}
