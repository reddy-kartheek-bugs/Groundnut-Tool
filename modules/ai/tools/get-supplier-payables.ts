import { getPayablesSummary } from '@/modules/finance/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getSupplierPayablesSchema, GetSupplierPayablesInput } from './schemas'

export const getSupplierPayablesTool: AIToolDefinition<GetSupplierPayablesInput> = {
  name: 'getSupplierPayables',
  description:
    'Retrieve money owed to suppliers (farmers/traders/brokers), external processing mills, and operating expenses. Respects the authoritative oldest-first payment allocation and admin manual overrides. Restricted to Administrator role.',
  parameters: getSupplierPayablesSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetSupplierPayablesInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to supplier payables and financial liabilities is restricted to Administrators.',
      }
    }

    try {
      const payables = await getPayablesSummary({ search: input.search })

      let suppliers = payables.suppliers || []
      if (input.supplierId) {
        suppliers = suppliers.filter((s) => s.id === input.supplierId)
      }

      const mills = payables.mills || []

      return {
        success: true,
        data: {
          summary: {
            totalPayable: payables.totalPayablesDue,
            totalSupplierDue: payables.totalSupplierDue,
            totalMillDue: payables.totalMillDue,
            totalExpenseDue: payables.totalExpensesDue,
            supplierCount: suppliers.length,
            externalMillCount: mills.length,
          },
          suppliers: suppliers.slice(0, 20).map((s) => ({
            supplierId: s.id,
            name: s.name,
            phone: s.phone,
            location: s.location,
            contactType: s.contactType,
            totalPurchased: s.totalPurchased,
            totalPaid: s.totalPaid,
            outstandingDue: s.amountDue,
            purchasesCount: s.purchasesCount,
          })),
          externalMills: input.includeExternalMills
            ? mills.slice(0, 10).map((m) => ({
                id: m.id,
                millName: m.millName,
                totalBagsProcessed: m.totalBagsProcessed,
                totalCost: m.totalCost,
                totalPaid: m.totalPaid,
                outstandingDue: m.amountDue,
                paymentStatus: m.paymentStatus,
                runsCount: m.runsCount,
              }))
            : [],
        },
        source: {
          type: 'SUPPLIER_PAYABLE',
          label: 'View Money To Pay',
          route: '/money',
        },
      }
    } catch (error) {
      console.error('[getSupplierPayablesTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve supplier payables.',
      }
    }
  },
}
