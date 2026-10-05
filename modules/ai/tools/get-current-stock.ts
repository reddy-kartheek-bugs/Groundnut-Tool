import { getStockSummary, getStorageLocations } from '@/modules/inventory/queries'
import { AIToolDefinition, AIToolResult } from '../types'
import { getCurrentStockSchema, GetCurrentStockInput } from './schemas'

export const getCurrentStockTool: AIToolDefinition<GetCurrentStockInput> = {
  name: 'getCurrentStock',
  description:
    'Retrieve current groundnut stock inventory. Returns actual weight in KG (the authoritative source of truth), equivalent bag counts, and breakdowns by storage room, variety, quality, and grade. Supports filtering by stockType (RAW, PROCESSED, HUSK), location, variety, quality, or sizeGrade.',
  parameters: getCurrentStockSchema,
  requiredRole: 'DATA_ENTRY', // Operational - both ADMIN and DATA_ENTRY can view physical stock quantities
  execute: async (
    input: GetCurrentStockInput
  ): Promise<AIToolResult> => {
    try {
      const [stockData, locations] = await Promise.all([
        getStockSummary(),
        getStorageLocations(),
      ])

      let filteredStocks = stockData.stocks

      if (input.stockType && input.stockType !== 'ALL') {
        filteredStocks = filteredStocks.filter(
          (s) => (s.status as string) === input.stockType
        )
      }

      if (input.storageLocation && input.storageLocation.trim() !== '') {
        const loc = input.storageLocation.toLowerCase().trim()
        filteredStocks = filteredStocks.filter(
          (s) =>
            s.storageLocation.name.toLowerCase().includes(loc) ||
            s.storageLocationId === input.storageLocation
        )
      }

      if (input.variety && input.variety.trim() !== '') {
        const v = input.variety.toLowerCase().trim()
        filteredStocks = filteredStocks.filter((s) =>
          s.variety.toLowerCase().includes(v)
        )
      }

      if (input.quality && input.quality.trim() !== '') {
        const q = input.quality.toLowerCase().trim()
        filteredStocks = filteredStocks.filter(
          (s) => s.quality && s.quality.toLowerCase().includes(q)
        )
      }

      if (input.sizeGrade && input.sizeGrade.trim() !== '') {
        const g = input.sizeGrade.toLowerCase().trim()
        filteredStocks = filteredStocks.filter(
          (s) => s.sizeGrade && s.sizeGrade.toLowerCase().includes(g)
        )
      }

      // Aggregate filtered totals
      let totalRawKg = 0
      let totalRawBags = 0
      let totalProcessedKg = 0
      let totalProcessedBags = 0
      let totalHuskKg = 0
      let totalHuskBags = 0

      for (const s of filteredStocks) {
        const kg = Number(s.quantityKg)
        const bags = Number(s.equivalentBags)
        if (s.status === 'RAW') {
          totalRawKg += kg
          totalRawBags += bags
        } else if (s.status === 'HUSK') {
          totalHuskKg += kg
          totalHuskBags += bags
        } else {
          totalProcessedKg += kg
          totalProcessedBags += bags
        }
      }

      const locationBreakdown = locations.map((loc) => ({
        locationId: loc.id,
        locationName: loc.name,
        rawKg: loc.rawKg,
        rawBags: loc.rawBags,
        processedKg: loc.processedKg,
        processedBags: loc.processedBags,
        huskKg: loc.huskKg,
        huskBags: loc.huskBags,
        totalKg: Math.round((loc.rawKg + loc.processedKg + loc.huskKg) * 1000) / 1000,
      }))

      // Variety breakdown
      const varietyMap = new Map<string, { variety: string; status: string; totalKg: number; totalBags: number }>()
      for (const s of filteredStocks) {
        const key = `${s.variety}_${s.status}`
        const existing = varietyMap.get(key)
        if (existing) {
          existing.totalKg += Number(s.quantityKg)
          existing.totalBags += Number(s.equivalentBags)
        } else {
          varietyMap.set(key, {
            variety: s.variety,
            status: s.status,
            totalKg: Number(s.quantityKg),
            totalBags: Number(s.equivalentBags),
          })
        }
      }

      const byVariety = Array.from(varietyMap.values()).map((v) => ({
        variety: v.variety,
        status: v.status,
        totalKg: Math.round(v.totalKg * 1000) / 1000,
        totalBags: Math.round(v.totalBags * 100) / 100,
      }))

      return {
        success: true,
        data: {
          summary: {
            actualTotalKg: Math.round((totalRawKg + totalProcessedKg + totalHuskKg) * 1000) / 1000,
            totalRawKg: Math.round(totalRawKg * 1000) / 1000,
            totalRawBags: Math.round(totalRawBags * 100) / 100,
            totalProcessedKg: Math.round(totalProcessedKg * 1000) / 1000,
            totalProcessedBags: Math.round(totalProcessedBags * 100) / 100,
            totalHuskKg: Math.round(totalHuskKg * 1000) / 1000,
            totalHuskBags: Math.round(totalHuskBags * 100) / 100,
            lotCount: filteredStocks.length,
          },
          byLocation: locationBreakdown,
          byVariety,
          activeLots: filteredStocks.slice(0, 15).map((s) => ({
            id: s.id,
            variety: s.variety,
            quality: s.quality,
            sizeGrade: s.sizeGrade,
            status: s.status,
            quantityKg: s.quantityKg,
            equivalentBags: s.equivalentBags,
            referenceBagWeightKg: s.referenceBagWeightKg,
            location: s.storageLocation.name,
          })),
        },
        source: {
          type: 'STOCK',
          label: 'View Stock Inventory',
          route: '/stock',
        },
      }
    } catch (error) {
      console.error('[getCurrentStockTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve current stock.',
      }
    }
  },
}
