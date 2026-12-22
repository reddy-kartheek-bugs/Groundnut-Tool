import { db } from '@/lib/db'
import {
  getPurchaseStockTraceability,
  getStockLotTraceability,
  TraceableProcessingRunInfo,
  TraceableOutputInfo,
  TraceableSaleLineInfo,
} from '@/modules/inventory/traceability'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getStockTraceabilitySchema,
  GetStockTraceabilityInput,
} from './schemas'

export const getStockTraceabilityTool: AIToolDefinition<GetStockTraceabilityInput> = {
  name: 'getStockTraceability',
  description:
    'Trace groundnut stock through the complete business lifecycle: Purchase → Raw Stock Storage → Processing Runs → Output Kernels & Husk → Processed Godowns → Sales. Also supports raw groundnut direct sales and already-processed purchases. Highlights physical stock movements, remaining balances, and any incomplete links.',
  parameters: getStockTraceabilitySchema,
  requiredRole: 'DATA_ENTRY',
  execute: async (
    input: GetStockTraceabilityInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    try {
      const isAdmin = context.userRole === 'ADMIN'

      // 1. Trace by specific Stock Lot ID
      if (input.stockId) {
        const lotTrace = await getStockLotTraceability(input.stockId, context.tenantId)
        if (!lotTrace) {
          return {
            success: true,
            data: {
              message: `No stock lot found for ID "${input.stockId}".`,
            },
          }
        }

        const isUnlinked = lotTrace.origin.type === 'UNLINKED_HISTORICAL'

        return {
          success: true,
          data: {
            stockLotId: lotTrace.stock.id,
            variety: lotTrace.stock.variety,
            quality: lotTrace.stock.quality,
            sizeGrade: lotTrace.stock.sizeGrade,
            status: lotTrace.stock.status,
            currentWeightKg: lotTrace.stock.quantityKg,
            currentBags: lotTrace.stock.equivalentBags,
            currentGodown: lotTrace.stock.storageLocationName,
            origin: {
              type: lotTrace.origin.type,
              title: lotTrace.origin.title,
              description: lotTrace.origin.description,
              isTraceable: !isUnlinked,
              purchase: lotTrace.origin.purchase
                ? {
                    id: lotTrace.origin.purchase.id,
                    purchaseNumber: lotTrace.origin.purchase.purchaseNumber,
                    purchaseDate: lotTrace.origin.purchase.purchaseDate.toISOString().split('T')[0],
                    supplierName: lotTrace.origin.purchase.supplierName,
                    village: lotTrace.origin.purchase.village,
                    originalWeightKg: lotTrace.origin.purchase.totalWeightKg,
                  }
                : null,
              processingRun: lotTrace.origin.processing
                ? {
                    id: lotTrace.origin.processing.id,
                    processingNumber: lotTrace.origin.processing.processingNumber,
                    processingDate: lotTrace.origin.processing.processingDate.toISOString().split('T')[0],
                    millType: lotTrace.origin.processing.millType,
                    inputQuantityKg: lotTrace.origin.processing.inputQuantityKg,
                  }
                : null,
            },
            movements: lotTrace.movements.map((m) => ({
              date: m.movementDate.toISOString().split('T')[0],
              fromGodown: m.sourceLocationName,
              toGodown: m.destinationLocationName,
              quantityKg: m.quantityKg,
              bags: m.equivalentBags,
              reason: m.reason || 'Storage Transfer',
            })),
            linkedSales: lotTrace.sales.map((s) => ({
              saleNumber: s.saleNumber,
              saleDate: s.saleDate.toISOString().split('T')[0],
              customerName: s.customerName,
              quantityKg: s.quantityKg,
              bags: s.equivalentBags,
              ratePerBag: isAdmin ? s.ratePerBag : undefined,
            })),
            reconciliation: lotTrace.reconciliation,
            traceabilityGaps: lotTrace.traceabilityGaps,
          },
          source: {
            type: 'STOCK_TRACEABILITY',
            id: lotTrace.stock.id,
            label: `View Lot Traceability (${lotTrace.stock.variety})`,
            route: `/stock/${lotTrace.stock.id}/traceability`,
          },
        }
      }

      // 2. Trace by Purchase ID (or resolve by processingRunId / saleId)
      let resolvedPurchaseId = input.purchaseId

      if (!resolvedPurchaseId && input.processingRunId) {
        const proc = await db.processing.findFirst({
          where: { id: input.processingRunId, tenantId: context.tenantId },
          include: { sourceStock: { select: { sourcePurchaseId: true } } },
        })
        if (proc?.sourceStock?.sourcePurchaseId) {
          resolvedPurchaseId = proc.sourceStock.sourcePurchaseId
        }
      }

      if (!resolvedPurchaseId && input.saleId) {
        const sale = await db.sale.findFirst({
          where: { id: input.saleId, tenantId: context.tenantId },
          include: { items: { select: { stockId: true } } },
        })
        if (sale?.items?.[0]?.stockId) {
          const lot = await getStockLotTraceability(sale.items[0].stockId, context.tenantId)
          if (lot?.origin?.purchase?.id) {
            resolvedPurchaseId = lot.origin.purchase.id
          }
        }
      }

      if (resolvedPurchaseId) {
        const trace = await getPurchaseStockTraceability(resolvedPurchaseId, context.tenantId)
        if (!trace) {
          return {
            success: true,
            data: {
              message: `No purchase record found for ID "${resolvedPurchaseId}".`,
            },
          }
        }

        const p = trace.purchase
        return {
          success: true,
          data: {
            purchaseId: p.id,
            purchaseNumber: p.purchaseNumber,
            purchaseDate: p.purchaseDate.toISOString().split('T')[0],
            supplier: {
              name: p.supplierName,
              village: p.village,
              sourceType: p.sourceType,
            },
            originalPurchase: {
              variety: p.variety,
              quality: p.quality || 'Standard',
              sizeGrade: p.sizeGrade || 'Unspecified',
              stockState: p.stockState,
              purchasedKg: p.totalWeightKg,
              purchasedBags: p.equivalentBags,
              ratePerBag: isAdmin ? p.ratePerBag : undefined,
              initialGodown: p.storageLocationName || 'Unassigned',
            },
            lifecycleType: trace.isRawPurchase
              ? trace.hasProcessing
                ? 'RAW_PROCESSED_FLOW'
                : 'RAW_DIRECT_FLOW'
              : 'ALREADY_PROCESSED_FLOW',
            status: trace.status,
            statusLabel: trace.statusLabel,
            statusDescription: trace.statusDescription,
            reconciliation: {
              purchasedWeightKg: trace.reconciliation.purchasedWeightKg,
              processingInputKg: trace.reconciliation.processingInputKg,
              rawSalesKg: trace.reconciliation.rawSalesKg,
              actualRemainingRawKg: trace.reconciliation.actualRemainingRawKg,
              expectedRemainingRawKg: trace.reconciliation.expectedRemainingRawKg,
              isRawBalanced: trace.reconciliation.isRawBalanced,
              totalOutputProducedKg: trace.reconciliation.totalOutputProducedKg,
              totalOutputSoldKg: trace.reconciliation.totalOutputSoldKg,
              actualRemainingProcessedKg: trace.reconciliation.actualRemainingProcessedKg,
              isProcessedBalanced: trace.reconciliation.isProcessedBalanced,
            },
            processingRuns: trace.processingRuns.map((r: TraceableProcessingRunInfo) => ({
              processingNumber: r.processingNumber,
              processingDate: r.processingDate.toISOString().split('T')[0],
              millType: r.millType,
              externalMillName: r.externalMillName,
              inputKg: r.inputQuantityKg,
              outputs: r.outputs.map((o: TraceableOutputInfo) => ({
                outputType: o.outputType,
                quality: o.quality,
                sizeGrade: o.sizeGrade,
                quantityKg: o.quantityKg,
                bags: o.equivalentBags,
                godown: o.storageLocationName,
                isHuskBelongingToUs: o.isHuskBelongingToUs,
                remainingKg: o.remainingStockKg,
                soldKg: o.soldKg,
              })),
            })),
            sales: trace.allLinkedSales.map((s: TraceableSaleLineInfo) => ({
              saleNumber: s.saleNumber,
              saleDate: s.saleDate.toISOString().split('T')[0],
              customerName: s.customerName,
              saleType: s.saleType,
              variety: s.variety,
              quantityKg: s.quantityKg,
              bags: s.equivalentBags,
              ratePerBag: isAdmin ? s.ratePerBag : undefined,
            })),
            traceabilityGaps: trace.traceabilityGaps,
          },
          source: {
            type: 'PURCHASE_TRACEABILITY',
            id: p.id,
            label: `View Traceability: ${p.purchaseNumber}`,
            route: `/purchases/${p.id}/traceability`,
          },
        }
      }

      // If no specific ID, find latest purchases or stock lots with gaps / traceability
      const recentPurchases = await db.purchase.findMany({
        where: { tenantId: context.tenantId },
        take: 5,
        orderBy: { purchaseDate: 'desc' },
        select: {
          id: true,
          purchaseNumber: true,
          purchaseDate: true,
          supplier: { select: { name: true, location: true } },
          variety: true,
          totalWeightKg: true,
          equivalentBags: true,
          stockState: true,
        },
      })

      return {
        success: true,
        data: {
          message:
            'Please specify a purchaseId, stockId, or processingRunId to view complete traceability. Here are recent purchases available for tracing:',
          recentPurchases: recentPurchases.map((p) => ({
            id: p.id,
            purchaseNumber: p.purchaseNumber,
            date: p.purchaseDate.toISOString().split('T')[0],
            supplier: p.supplier.name,
            variety: p.variety,
            totalWeightKg: p.totalWeightKg,
            equivalentBags: p.equivalentBags,
            stockState: p.stockState,
          })),
        },
        source: {
          type: 'STOCK',
          label: 'View Stock Inventory',
          route: '/stock',
        },
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      return {
        success: false,
        error: `Failed to retrieve stock traceability: ${msg}`,
      }
    }
  },
}
