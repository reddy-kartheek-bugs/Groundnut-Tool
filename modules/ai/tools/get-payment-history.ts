import { db } from '@/lib/db'
import {
  getPurchasePaymentReport,
  getSalesPaymentReport,
} from '@/modules/reporting/queries'
import { PaymentMethod } from '@prisma/client'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getPaymentHistorySchema,
  GetPaymentHistoryInput,
} from './schemas'

export interface UnifiedPaymentItem {
  id: string
  partyType: 'CUSTOMER' | 'SUPPLIER' | 'EXPENSE' | 'WORKER'
  partyName: string
  partyId?: string | null
  paymentDate: string
  amount: number
  paymentMethod: string
  reference?: string | null
  notes?: string | null
  relatedTransaction: {
    type: 'SALE' | 'PURCHASE' | 'EXPENSE' | 'WORKER_WAGE'
    id: string
    identifier: string
    totalAmount?: number
    remainingDue?: number
  }
}

export const getPaymentHistoryTool: AIToolDefinition<GetPaymentHistoryInput> = {
  name: 'getPaymentHistory',
  description:
    'Retrieve historical cashflow payments across customers (collections), suppliers (procurement payouts), operating expenses, and worker wages. Supports filtering by party type, specific contact ID, payment method (CASH, UPI, BANK_TRANSFER), and date ranges. Strictly highlights that cash payments are liquidity movements, not accrual profit. Restricted to Administrator role.',
  parameters: getPaymentHistorySchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetPaymentHistoryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to business payment ledger is restricted to Administrators.',
      }
    }

    try {
      const records: UnifiedPaymentItem[] = []
      const methodFilter = input.paymentMethod !== 'ALL' ? input.paymentMethod : undefined
      const dateFilter =
        input.startDate || input.endDate
          ? {
              ...(input.startDate ? { gte: new Date(input.startDate) } : {}),
              ...(input.endDate ? { lte: new Date(input.endDate) } : {}),
            }
          : undefined

      // 1. Customer Payments (Inflows)
      if (input.partyType === 'ALL' || input.partyType === 'CUSTOMER') {
        const salesReport = await getSalesPaymentReport({
          customerId: input.partyId,
          paymentMethod: methodFilter,
          startDate: input.startDate,
          endDate: input.endDate,
        })
        for (const p of salesReport.payments) {
          records.push({
            id: p.id,
            partyType: 'CUSTOMER',
            partyName: p.customerName,
            paymentDate: p.paymentDate.toISOString().split('T')[0],
            amount: p.paymentAmount,
            paymentMethod: p.paymentMethod,
            reference: p.reference,
            notes: p.notes,
            relatedTransaction: {
              type: 'SALE',
              id: p.saleId,
              identifier: p.saleNumber,
              totalAmount: p.saleTotalAmount,
              remainingDue: p.remainingReceivable,
            },
          })
        }
      }

      // 2. Supplier Payments (Outflows)
      if (input.partyType === 'ALL' || input.partyType === 'SUPPLIER') {
        const purchaseReport = await getPurchasePaymentReport({
          supplierId: input.partyId,
          paymentMethod: methodFilter,
          startDate: input.startDate,
          endDate: input.endDate,
        })
        for (const p of purchaseReport.payments) {
          records.push({
            id: p.id,
            partyType: 'SUPPLIER',
            partyName: p.supplierName,
            paymentDate: p.paymentDate.toISOString().split('T')[0],
            amount: p.paymentAmount,
            paymentMethod: p.paymentMethod,
            reference: p.reference,
            notes: p.notes,
            relatedTransaction: {
              type: 'PURCHASE',
              id: p.purchaseId,
              identifier: p.purchaseNumber,
              totalAmount: p.purchaseTotalAmount,
              remainingDue: p.remainingPayable,
            },
          })
        }
      }

      // 3. Operating Expense Payments (Outflows)
      if (input.partyType === 'ALL' || input.partyType === 'EXPENSE') {
        const expensePayments = await db.expensePayment.findMany({
          where: {
            ...(dateFilter ? { paymentDate: dateFilter } : {}),
            ...(methodFilter ? { paymentMethod: methodFilter as PaymentMethod } : {}),
            expense: { tenantId: context.tenantId },
            ...(input.partyId ? { expenseId: input.partyId } : {}),
          },
          include: {
            expense: {
              select: {
                id: true,
                description: true,
                category: true,
                amount: true,
                amountDue: true,
              },
            },
          },
          orderBy: { paymentDate: 'desc' },
          take: 100,
        })

        for (const ep of expensePayments) {
          records.push({
            id: ep.id,
            partyType: 'EXPENSE',
            partyName: ep.expense.description || ep.expense.category,
            paymentDate: ep.paymentDate.toISOString().split('T')[0],
            amount: Number(ep.amount),
            paymentMethod: ep.paymentMethod,
            reference: ep.reference,
            notes: ep.notes,
            relatedTransaction: {
              type: 'EXPENSE',
              id: ep.expense.id,
              identifier: `${ep.expense.category} - ${ep.expense.description}`,
              totalAmount: Number(ep.expense.amount),
              remainingDue: Number(ep.expense.amountDue),
            },
          })
        }
      }

      // 4. Worker Wage Payments (Outflows)
      if (input.partyType === 'ALL' || input.partyType === 'WORKER') {
        const workerPayments = await db.workerPayment.findMany({
          where: {
            ...(dateFilter ? { paymentDate: dateFilter } : {}),
            ...(methodFilter ? { paymentMethod: methodFilter as PaymentMethod } : {}),
            worker: { tenantId: context.tenantId },
            ...(input.partyId ? { workerId: input.partyId } : {}),
          },
          include: {
            worker: {
              select: {
                id: true,
                name: true,
                workerType: true,
              },
            },
          },
          orderBy: { paymentDate: 'desc' },
          take: 100,
        })

        for (const wp of workerPayments) {
          records.push({
            id: wp.id,
            partyType: 'WORKER',
            partyName: wp.worker.name,
            partyId: wp.worker.id,
            paymentDate: wp.paymentDate.toISOString().split('T')[0],
            amount: Number(wp.amount),
            paymentMethod: wp.paymentMethod,
            reference: null,
            notes: wp.notes,
            relatedTransaction: {
              type: 'WORKER_WAGE',
              id: wp.id,
              identifier: `${wp.worker.name} (${wp.paymentType})`,
            },
          })
        }
      }

      // Sort chronological descending
      records.sort((a, b) => (b.paymentDate > a.paymentDate ? 1 : -1))

      const totalAmount = Math.round(records.reduce((sum, r) => sum + r.amount, 0) * 100) / 100
      const customerInflows = Math.round(
        records.filter((r) => r.partyType === 'CUSTOMER').reduce((sum, r) => sum + r.amount, 0) * 100
      ) / 100
      const supplierOutflows = Math.round(
        records.filter((r) => r.partyType === 'SUPPLIER').reduce((sum, r) => sum + r.amount, 0) * 100
      ) / 100
      const expenseOutflows = Math.round(
        records.filter((r) => r.partyType === 'EXPENSE').reduce((sum, r) => sum + r.amount, 0) * 100
      ) / 100
      const workerOutflows = Math.round(
        records.filter((r) => r.partyType === 'WORKER').reduce((sum, r) => sum + r.amount, 0) * 100
      ) / 100

      const limit = input.limit || 20
      const paginated = records.slice(0, limit)

      return {
        success: true,
        data: {
          filters: {
            partyType: input.partyType,
            paymentMethod: input.paymentMethod,
            startDate: input.startDate || 'ALL',
            endDate: input.endDate || 'ALL',
          },
          summary: {
            totalPaymentsCount: records.length,
            totalAmountVolume: totalAmount,
            customerCollectionsInflow: customerInflows,
            supplierPaymentsOutflow: supplierOutflows,
            expensePaymentsOutflow: expenseOutflows,
            workerWagePaymentsOutflow: workerOutflows,
            netCashflowMovement: Math.round((customerInflows - (supplierOutflows + expenseOutflows + workerOutflows)) * 100) / 100,
            notice:
              'Payment transactions track actual cash liquidity. They are separate from accrual profitability and balance sheets.',
          },
          payments: paginated,
        },
        source: {
          type: 'PAYMENT',
          label: 'View Payment Reports',
          route: '/reports/payments',
        },
      }
    } catch (error) {
      console.error('[getPaymentHistoryTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve payment history.',
      }
    }
  },
}
