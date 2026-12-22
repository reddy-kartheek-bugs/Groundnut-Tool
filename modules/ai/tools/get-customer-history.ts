import { db } from '@/lib/db'
import { getCustomerReceivablesReport } from '@/modules/reporting/queries'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getCustomerHistorySchema,
  GetCustomerHistoryInput,
} from './schemas'

export const getCustomerHistoryTool: AIToolDefinition<GetCustomerHistoryInput> = {
  name: 'getCustomerHistory',
  description:
    'Provide a complete read-only commercial and ledger view of a customer. Retrieves total sales volume (kg & bags), gross and net billable values, returns deductions, payment history (cash/UPI/bank transfer), outstanding receivables, overdue amounts, and customer credits based on authoritative oldest-first allocation. Restricted to Administrator role.',
  parameters: getCustomerHistorySchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetCustomerHistoryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to customer financial ledger and balance history is restricted to Administrators.',
      }
    }

    try {
      // 1. Identify target customer
      let targetCustomerId = input.customerId

      if (!targetCustomerId && input.search && input.search.trim()) {
        const found = await db.contact.findFirst({
          where: {
            tenantId: context.tenantId,
            contactType: { in: ['CUSTOMER', 'BOTH', 'TRADER'] },
            OR: [
              { name: { contains: input.search.trim(), mode: 'insensitive' } },
              { phone: { contains: input.search.trim(), mode: 'insensitive' } },
              { location: { contains: input.search.trim(), mode: 'insensitive' } },
            ],
          },
          select: { id: true },
        })
        if (found) {
          targetCustomerId = found.id
        }
      }

      // If no customer specified, return directory of customers with receivables
      if (!targetCustomerId) {
        const summary = await getCustomerReceivablesSummary({ search: input.search })
        return {
          success: true,
          data: {
            message:
              'No specific customer identified. Showing customer receivables summary. To see detailed ledger, specify customerId or exact customer name.',
            totalCustomers: summary.activeDebtorsCount,
            overallSales: summary.totalSalesValue,
            overallReceived: summary.totalReceivedValue,
            overallDue: summary.totalReceivable,
            totalCustomerCredit: summary.totalCustomerCredit,
            customers: summary.debtors.slice(0, 15).map((c) => ({
              id: c.customer.id,
              name: c.customer.name,
              phone: c.customer.phone,
              location: c.customer.location,
              totalSales: c.totalSales,
              totalReceived: c.totalReceived,
              totalDue: c.totalDue,
              customerCredit: c.customerCredit,
              salesCount: c.salesCount,
              lastSaleDate: c.lastSaleDate ? c.lastSaleDate.toISOString().split('T')[0] : null,
            })),
          },
          source: {
            type: 'CUSTOMER',
            label: 'View Customer Receivables',
            route: '/money/to-receive',
          },
        }
      }

      // Fetch specific customer contact
      const contact = await db.contact.findFirst({
        where: { id: targetCustomerId, tenantId: context.tenantId },
      })

      if (!contact) {
        return {
          success: true,
          data: {
            message: `Customer record not found for ID "${targetCustomerId}".`,
          },
        }
      }

      // Fetch customer report from authoritative domain reporting query
      const report = await getCustomerReceivablesReport({
        customerId: targetCustomerId,
        startDate: input.dateFrom,
        endDate: input.dateTo,
      })

      // Fetch individual sales for detailed transaction ledger
      const sales = await db.sale.findMany({
        where: {
          tenantId: context.tenantId,
          customerId: targetCustomerId,
          ...(input.dateFrom || input.dateTo
            ? {
                saleDate: {
                  ...(input.dateFrom ? { gte: new Date(input.dateFrom) } : {}),
                  ...(input.dateTo ? { lte: new Date(input.dateTo) } : {}),
                },
              }
            : {}),
        },
        include: {
          items: true,
          returns: true,
          payments: {
            orderBy: { paymentDate: 'desc' },
          },
        },
        orderBy: { saleDate: 'desc' },
      })

      const customerMetrics = report.customers.find((c) => c.customerId === targetCustomerId)

      const transactions = sales.map((s) => {
        let itemsKg = 0
        let itemsBags = 0
        for (const item of s.items) {
          itemsKg += Number(item.quantityKg)
          itemsBags += Number(item.equivalentBags)
        }

        let returnedKg = 0
        let returnedBags = 0
        let returnedVal = 0
        for (const r of s.returns) {
          returnedKg += Number(r.quantityKg)
          returnedBags += Number(r.equivalentBags)
          returnedVal += Number(r.deductedAmount)
        }

        return {
          saleId: s.id,
          saleNumber: s.saleNumber,
          saleDate: s.saleDate.toISOString().split('T')[0],
          grossAmount: Number(s.totalAmount),
          returnedAmount: Math.round(returnedVal * 100) / 100,
          netBillableAmount: Math.max(0, Math.round((Number(s.totalAmount) - returnedVal) * 100) / 100),
          amountPaid: Number(s.amountPaid),
          amountDue: Number(s.amountDue),
          paymentStatus: s.paymentStatus,
          promisedPaymentDate: s.promisedPaymentDate ? s.promisedPaymentDate.toISOString().split('T')[0] : null,
          totalWeightKg: Math.round(itemsKg * 100) / 100,
          totalBags: Math.round(itemsBags * 10) / 10,
          returnedWeightKg: Math.round(returnedKg * 100) / 100,
          returnedBags: Math.round(returnedBags * 10) / 10,
          payments: s.payments.map((p) => ({
            id: p.id,
            paymentDate: p.paymentDate.toISOString().split('T')[0],
            amount: Number(p.amount),
            paymentMethod: p.paymentMethod,
            notes: p.notes,
          })),
        }
      })

      // Aggregate all payments received from this customer
      const allPayments = sales.flatMap((s) =>
        s.payments.map((p) => ({
          saleNumber: s.saleNumber,
          paymentDate: p.paymentDate.toISOString().split('T')[0],
          amount: Number(p.amount),
          paymentMethod: p.paymentMethod,
          notes: p.notes,
        }))
      ).sort((a, b) => (b.paymentDate > a.paymentDate ? 1 : -1))

      return {
        success: true,
        data: {
          customer: {
            id: contact.id,
            name: contact.name,
            phone: contact.phone,
            location: contact.location,
            contactType: contact.contactType,
          },
          summary: {
            totalSalesCount: customerMetrics?.salesCount ?? sales.length,
            totalQuantityKg: customerMetrics?.totalWeightKg ?? 0,
            totalBags: customerMetrics?.totalBags ?? 0,
            grossSalesValue: customerMetrics?.grossAmount ?? 0,
            returnedStockValueDeducted: customerMetrics?.returnedAmount ?? 0,
            netBillableAmount: customerMetrics?.netAmount ?? 0,
            totalAmountPaid: customerMetrics?.amountPaid ?? 0,
            currentOutstandingReceivable: customerMetrics?.amountDue ?? 0,
            overdueAmount: customerMetrics?.overdueAmount ?? 0,
            lastSaleDate: customerMetrics?.lastSaleDate ? customerMetrics.lastSaleDate.toISOString().split('T')[0] : null,
            lastPaymentDate: customerMetrics?.lastPaymentDate ? customerMetrics.lastPaymentDate.toISOString().split('T')[0] : null,
          },
          recentSales: transactions.slice(0, 15),
          recentPayments: allPayments.slice(0, 15),
        },
        source: {
          type: 'CUSTOMER',
          label: `Customer Ledger (${contact.name})`,
          route: `/money/to-receive`,
        },
      }
    } catch (error) {
      console.error('[getCustomerHistoryTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve customer history.',
      }
    }
  },
}
