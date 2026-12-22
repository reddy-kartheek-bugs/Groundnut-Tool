import { MillType, ProcessingStatus } from '@prisma/client'
import { getProcessingRunById } from '@/modules/processing/queries'
import { getProcessingReport } from '@/modules/reporting/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getProcessingAnalysisSchema,
  GetProcessingAnalysisInput,
} from './schemas'

export const getProcessingAnalysisTool: AIToolDefinition<GetProcessingAnalysisInput> = {
  name: 'getProcessingAnalysis',
  description:
    'Analyze groundnut milling and processing runs. Returns input kg, output kernels, husk quantities, mill types (OWN_MILL, MONTHLY_RENTED_MILL, EXTERNAL_MILL), linked purchases, and completion status. Crucial: for OWN_MILL, husk is business stock; for MONTHLY_RENTED_MILL and EXTERNAL_MILL, the mill operator keeps the husk and it is NEVER business stock. Yield is purely actual recorded output with no theoretical formula.',
  parameters: getProcessingAnalysisSchema,
  requiredRole: 'DATA_ENTRY',
  execute: async (
    input: GetProcessingAnalysisInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    try {
      const isAdmin = context.userRole === 'ADMIN'

      // 1. Single Processing Run Detail
      if (input.processingId) {
        const run = await getProcessingRunById(input.processingId)
        if (!run) {
          return {
            success: true,
            data: {
              message: `No processing run found for ID "${input.processingId}".`,
            },
          }
        }

        const isOwnMill = run.millType === 'OWN_MILL'
        let kernelKg = 0
        let kernelBags = 0
        let huskKg = 0
        let huskBags = 0

        const detailedOutputs = run.outputs.map((o) => {
          const isHusk = (o as { outputType?: string }).outputType === 'HUSK'
          if (isHusk) {
            huskKg += o.quantityKg
            huskBags += o.equivalentBags
          } else {
            kernelKg += o.quantityKg
            kernelBags += o.equivalentBags
          }

          return {
            id: o.id,
            outputType: isHusk ? 'HUSK' : 'KERNEL',
            quality: o.quality,
            sizeGrade: o.sizeGrade,
            quantityKg: o.quantityKg,
            equivalent50kgBags: o.equivalentBags,
            storageLocation: o.storageLocation?.name || 'Unassigned Godown',
            belongsToBusinessStock: isHusk ? isOwnMill : true,
            huskOwnershipNotice: isHusk
              ? isOwnMill
                ? 'Husk is owned by business stock (Own Mill facility).'
                : 'Husk was retained by the external/rented mill operator. Not business stock.'
              : null,
          }
        })

        const totalOutputKg = kernelKg + (isOwnMill ? huskKg : 0)
        const unrecoveredWeightKg = Math.max(0, Math.round((run.inputQuantityKg - (kernelKg + huskKg)) * 100) / 100)

        return {
          success: true,
          data: {
            processingId: run.id,
            processingDate: run.processingDate.toISOString().split('T')[0],
            status: run.status,
            millType: run.millType,
            millFacilityNotice: isOwnMill
              ? 'OWN_MILL: Own milling plant. Business receives and owns kernels + husk.'
              : run.millType === 'MONTHLY_RENTED_MILL'
              ? 'MONTHLY_RENTED_MILL: Fixed monthly rent. Mill operator retains all husk. Business receives kernels only.'
              : 'EXTERNAL_MILL: Custom job milling. External mill keeps all husk. Business receives kernels only.',
            input: {
              variety: run.sourceStock?.variety || 'Unknown',
              quantityKg: run.inputQuantityKg,
              equivalentBags: run.inputEquivalentBags,
              sourceStorageLocation: run.sourceStock?.storageLocation?.name || 'Unknown',
              linkedPurchase: run.sourceStock?.sourcePurchase
                ? {
                    purchaseNumber: run.sourceStock.sourcePurchase.purchaseNumber,
                    supplierName: run.sourceStock.sourcePurchase.supplier?.name || 'Unknown',
                  }
                : null,
            },
            outputSummary: {
              kernelWeightKg: Math.round(kernelKg * 100) / 100,
              kernel50kgBags: Math.round(kernelBags * 10) / 10,
              huskWeightKg: Math.round(huskKg * 100) / 100,
              husk50kgBags: Math.round(huskBags * 10) / 10,
              huskOwnedByBusiness: isOwnMill,
              totalRecognizedStockKg: Math.round(totalOutputKg * 100) / 100,
              processWeightLossOrWasteKg: unrecoveredWeightKg,
            },
            outputs: detailedOutputs,
            financials: isAdmin
              ? {
                  processingRatePerBag: run.processingRatePerBag,
                  processingCost: run.processingCost,
                }
              : undefined,
            notes: run.notes,
          },
          source: {
            type: 'PROCESSING',
            label: 'View Processing Run',
            route: `/processing/${run.id}`,
          },
        }
      }

      // 2. Filtered Processing Runs Aggregate
      const report = await getProcessingReport({
        millType: input.millType as MillType | 'ALL' | undefined,
        status: input.status as ProcessingStatus | 'ALL' | undefined,
        startDate: input.dateFrom,
        endDate: input.dateTo,
      })

      return {
        success: true,
        data: {
          period: report.period,
          dateRange: report.dateRange,
          millTypeFilter: input.millType,
          statusFilter: input.status,
          summary: {
            totalRuns: report.totals.runsCount,
            totalInputKg: report.totals.totalInputKg,
            totalInputBags: report.totals.totalInputBags,
            totalOutputKg: report.totals.totalOutputKg,
            totalKernelKg: report.totals.totalKernelKg,
            totalKernelBags: report.totals.totalKernelBags,
            totalHuskKg: report.totals.totalHuskKg,
            totalHuskBags: report.totals.totalHuskBags,
            huskRuleEnforced:
              'Husk from OWN_MILL is included in business stock; husk from MONTHLY_RENTED_MILL and EXTERNAL_MILL is excluded.',
            totalProcessingCost: isAdmin ? report.totals.totalProcessingCost : undefined,
          },
          byMillType: report.millTypeBreakdown.map((m) => ({
            millType: m.millType,
            label: m.label,
            runsCount: m.runsCount,
            inputKg: m.inputKg,
            outputKg: m.outputKg,
            kernelKg: m.kernelKg,
            huskKg: m.huskKg,
            huskRetainedByMill: m.millType !== 'OWN_MILL',
            processingCost: isAdmin ? m.cost : undefined,
          })),
          recentRuns: report.runs.slice(0, 15).map((r) => ({
            id: r.id,
            date: r.processingDate.toISOString().split('T')[0],
            millType: r.millType,
            status: r.status,
            variety: r.inputVariety,
            inputKg: r.inputKg,
            inputBags: r.inputBags,
            outputKg: r.outputKg,
            kernelKg: r.kernelKg,
            huskKg: r.huskKg,
            huskBelongsToBusiness: r.millType === 'OWN_MILL',
            cost: isAdmin ? r.processingCost : undefined,
          })),
        },
        source: {
          type: 'PROCESSING',
          label: 'View Processing Runs',
          route: '/processing',
        },
      }
    } catch (error) {
      console.error('[getProcessingAnalysisTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve processing analysis.',
      }
    }
  },
}
