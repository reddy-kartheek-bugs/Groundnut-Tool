import { getProcessingRuns } from '@/modules/processing/queries'
import { AIToolDefinition, AIToolResult } from '../types'
import { getProcessingSummarySchema, GetProcessingSummaryInput } from './schemas'

export const getProcessingSummaryTool: AIToolDefinition<GetProcessingSummaryInput> = {
  name: 'getProcessingSummary',
  description:
    'Retrieve groundnut decortication and milling processing runs. Returns actual input KG, output KG (kernels and husk), mill type breakdowns (OWN_MILL, MONTHLY_RENTED_MILL, EXTERNAL_MILL), and run status (PLANNED, IN_PROGRESS, COMPLETED). Strictly reflects actual yields without theoretical formulas.',
  parameters: getProcessingSummarySchema,
  requiredRole: 'DATA_ENTRY', // Operational - both ADMIN and DATA_ENTRY can view processing activity
  execute: async (
    input: GetProcessingSummaryInput
  ): Promise<AIToolResult> => {
    try {
      const allRuns = await getProcessingRuns(input.status === 'ALL' ? undefined : input.status)

      let runs = allRuns

      if (input.millType && input.millType !== 'ALL') {
        runs = runs.filter((r) => r.millType === input.millType)
      }

      if (input.startDate) {
        const start = new Date(input.startDate)
        runs = runs.filter((r) => new Date(r.processingDate) >= start)
      }

      if (input.endDate) {
        const end = new Date(input.endDate)
        runs = runs.filter((r) => new Date(r.processingDate) <= end)
      }

      let totalInputKg = 0
      let totalInputBags = 0
      let totalOutputKg = 0
      let totalOutputBags = 0
      let totalKernelKg = 0
      let totalHuskKg = 0

      const millTypeMap = new Map<string, { runsCount: number; inputKg: number; outputKg: number }>()

      for (const r of runs) {
        totalInputKg += r.inputQuantityKg
        totalInputBags += r.inputEquivalentBags
        totalOutputKg += r.totalOutputKg
        totalOutputBags += r.totalOutputBags

        for (const out of r.outputs) {
          if (out.outputType === 'HUSK') {
            totalHuskKg += Number(out.quantityKg)
          } else {
            totalKernelKg += Number(out.quantityKg)
          }
        }

        const mt = r.millType
        const existing = millTypeMap.get(mt)
        if (existing) {
          existing.runsCount += 1
          existing.inputKg += r.inputQuantityKg
          existing.outputKg += r.totalOutputKg
        } else {
          millTypeMap.set(mt, {
            runsCount: 1,
            inputKg: r.inputQuantityKg,
            outputKg: r.totalOutputKg,
          })
        }
      }

      const byMillType = Array.from(millTypeMap.entries()).map(([millType, val]) => ({
        millType,
        runsCount: val.runsCount,
        inputKg: Math.round(val.inputKg * 1000) / 1000,
        outputKg: Math.round(val.outputKg * 1000) / 1000,
      }))

      return {
        success: true,
        data: {
          summary: {
            runsCount: runs.length,
            totalInputKg: Math.round(totalInputKg * 1000) / 1000,
            totalInputBags: Math.round(totalInputBags * 100) / 100,
            totalOutputKg: Math.round(totalOutputKg * 1000) / 1000,
            totalOutputBags: Math.round(totalOutputBags * 100) / 100,
            totalKernelKg: Math.round(totalKernelKg * 1000) / 1000,
            totalHuskKg: Math.round(totalHuskKg * 1000) / 1000,
          },
          byMillType,
          recentRuns: runs.slice(0, 15).map((r) => ({
            id: r.id,
            processingNumber: r.processingNumber,
            date: r.processingDate.toISOString().split('T')[0],
            status: r.status,
            millType: r.millType,
            inputKg: r.inputQuantityKg,
            inputBags: r.inputEquivalentBags,
            outputKg: r.totalOutputKg,
            outputBags: r.totalOutputBags,
            outputsSummary: r.outputs.map((o) => ({
              type: o.outputType,
              quality: o.quality,
              sizeGrade: o.sizeGrade,
              kg: Number(o.quantityKg),
              bags: Number(o.equivalentBags),
            })),
          })),
        },
        source: {
          type: 'PROCESSING',
          label: 'View Processing Runs',
          route: '/processing',
        },
      }
    } catch (error) {
      console.error('[getProcessingSummaryTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve processing summary.',
      }
    }
  },
}
