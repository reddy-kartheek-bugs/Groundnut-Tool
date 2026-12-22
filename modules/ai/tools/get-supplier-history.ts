import { db } from '@/lib/db'
import { getFarmerProcurementProfile, getSupplierBalances } from '@/modules/procurement/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getSupplierHistorySchema,
  GetSupplierHistoryInput,
} from './schemas'

export const getSupplierHistoryTool: AIToolDefinition<GetSupplierHistoryInput> = {
  name: 'getSupplierHistory',
  description:
    'Provide a comprehensive commercial, quality, and payment ledger view of a groundnut supplier (farmer, broker, or trader). Includes total purchase volume (kg & reference bags), total purchase amounts, cash/bank payments, outstanding payables, village sourcing origin, 100g sample test yield records, and linked procurement trips. Restricted to Administrator role.',
  parameters: getSupplierHistorySchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetSupplierHistoryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to supplier payment ledger and balance history is restricted to Administrators.',
      }
    }

    try {
      let targetSupplierId = input.supplierId

      // Search by name/phone/village if ID is not directly supplied
      if (!targetSupplierId && input.search && input.search.trim()) {
        const found = await db.contact.findFirst({
          where: {
            tenantId: context.tenantId,
            contactType: { in: ['FARMER', 'BROKER', 'TRADER', 'BOTH'] },
            OR: [
              { name: { contains: input.search.trim(), mode: 'insensitive' } },
              { phone: { contains: input.search.trim(), mode: 'insensitive' } },
              { location: { contains: input.search.trim(), mode: 'insensitive' } },
            ],
          },
          select: { id: true },
        })
        if (found) {
          targetSupplierId = found.id
        }
      }

      // If no specific supplier found or provided, return list of supplier balances
      if (!targetSupplierId) {
        const balances = await getSupplierBalances({ search: input.search })
        const overallPurchases = balances.reduce((sum, s) => sum + s.totalPurchasedAmount, 0)
        const overallPaid = balances.reduce((sum, s) => sum + s.totalAmountPaid, 0)
        const overallDue = balances.reduce((sum, s) => sum + s.totalAmountDue, 0)

        return {
          success: true,
          data: {
            message:
              'No specific supplier identified. Showing supplier balances summary. Specify supplierId or exact supplier name for full transaction history.',
            totalSuppliers: balances.length,
            overallTotalPurchases: overallPurchases,
            overallTotalPaid: overallPaid,
            overallTotalDue: overallDue,
            suppliers: balances.slice(0, 15).map((s) => ({
              id: s.supplierId,
              name: s.supplierName,
              phone: s.phone,
              location: s.location,
              contactType: s.contactType,
              totalPurchases: s.totalPurchasedAmount,
              totalPaid: s.totalAmountPaid,
              totalDue: s.totalAmountDue,
              purchasesCount: s.totalPurchasesCount,
            })),
          },
          source: {
            type: 'SUPPLIER',
            label: 'View Supplier Balances',
            route: '/money/to-pay',
          },
        }
      }

      // Fetch authoritative farmer procurement profile
      const profile = await getFarmerProcurementProfile(targetSupplierId, context.tenantId)
      if (!profile) {
        return {
          success: true,
          data: {
            message: `Supplier record not found for ID "${targetSupplierId}".`,
          },
        }
      }

      const p = profile
      const contact = p.contact

      // Filter purchases by date range if provided
      let purchases = p.purchases
      if (input.dateFrom || input.dateTo) {
        purchases = purchases.filter((item) => {
          const pDate = new Date(item.purchaseDate)
          if (input.dateFrom && pDate < new Date(input.dateFrom)) return false
          if (input.dateTo && pDate > new Date(input.dateTo)) return false
          return true
        })
      }

      // All payments made to this supplier
      const payments = purchases.flatMap((item) =>
        item.payments.map((pm) => ({
          purchaseNumber: item.purchaseNumber,
          paymentDate: pm.paymentDate.toISOString().split('T')[0],
          amount: Number(pm.amount),
          paymentMethod: pm.paymentMethod,
          notes: pm.notes,
        }))
      ).sort((a, b) => (b.paymentDate > a.paymentDate ? 1 : -1))

      return {
        success: true,
        data: {
          supplier: {
            id: contact.id,
            name: contact.name,
            phone: contact.phone,
            location: contact.location,
            contactType: contact.contactType,
          },
          summary: {
            totalPurchasesCount: purchases.length,
            totalQuantityKg: Math.round(purchases.reduce((acc, x) => acc + Number(x.totalWeightKg), 0) * 100) / 100,
            totalEquivalentBags: Math.round(purchases.reduce((acc, x) => acc + Number(x.equivalentBags), 0) * 10) / 10,
            totalPurchaseValue: Math.round(purchases.reduce((acc, x) => acc + Number(x.totalAmount), 0) * 100) / 100,
            totalAmountPaid: Math.round(purchases.reduce((acc, x) => acc + Number(x.amountPaid), 0) * 100) / 100,
            currentOutstandingPayable: Math.round(purchases.reduce((acc, x) => acc + Number(x.amountDue), 0) * 100) / 100,
            sampleTestedCount: purchases.filter((x) => x.sampleTested).length,
            averageKernelPercentage: p.avgKernelPercentage,
          },
          qualityBreakdown: p.qualityDistribution,
          villagesSourced: p.villageHistory,
          recentPurchases: purchases.slice(0, 15).map((item) => ({
            purchaseId: item.id,
            purchaseNumber: item.purchaseNumber,
            purchaseDate: item.purchaseDate.toISOString().split('T')[0],
            variety: item.variety,
            quality: item.quality,
            sizeGrade: item.sizeGrade,
            stockState: item.stockState,
            totalWeightKg: Number(item.totalWeightKg),
            equivalentBags: Number(item.equivalentBags),
            ratePerBag: Number(item.ratePerBag),
            totalAmount: Number(item.totalAmount),
            amountPaid: Number(item.amountPaid),
            amountDue: Number(item.amountDue),
            paymentStatus: item.paymentStatus,
            sampleTested: item.sampleTested,
            kernelPercentage: item.kernelPercentage ? Number(item.kernelPercentage) : null,
            tripNumber: item.procurementTrip?.tripNumber || null,
          })),
          recentPayments: payments.slice(0, 15),
        },
        source: {
          type: 'SUPPLIER',
          label: `Supplier Profile (${contact.name})`,
          route: '/money/to-pay',
        },
      }
    } catch (error) {
      console.error('[getSupplierHistoryTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve supplier history.',
      }
    }
  },
}
