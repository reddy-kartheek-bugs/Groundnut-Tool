import {
  getCurrentEffectiveMarketPrices,
  getMarketPriceHistory,
  MarketPriceItem,
} from '@/modules/inventory/valuation'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getMarketPriceSummarySchema,
  GetMarketPriceSummaryInput,
} from './schemas'

export const getMarketPriceSummaryTool: AIToolDefinition<GetMarketPriceSummaryInput> = {
  name: 'getMarketPriceSummary',
  description:
    'Retrieve current or historical groundnut market price benchmarks entered by Administrators. Covers raw groundnuts (per 43kg reference bag) and processed kernels/husk (per 50kg bag) across variety, quality grade, and size grade. Essential: market price is an estimate used solely for unsold inventory valuation, NOT realized profit or actual sales revenue.',
  parameters: getMarketPriceSummarySchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetMarketPriceSummaryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to market price valuation data is restricted to Administrators.',
      }
    }

    try {
      const asOf = input.asOfDate ? new Date(input.asOfDate) : new Date()

      if (input.includeHistory) {
        const historyData = await getMarketPriceHistory({
          stockState: input.stockState,
          variety: input.variety,
          quality: input.quality,
          sizeGrade: input.sizeGrade,
          limit: 30,
        })

        return {
          success: true,
          data: {
            mode: 'HISTORICAL',
            filters: {
              stockState: input.stockState,
              variety: input.variety || 'ALL',
              quality: input.quality || 'ALL',
              sizeGrade: input.sizeGrade || 'ALL',
            },
            totalCount: historyData.totalCount,
            prices: historyData.items.map((p) => ({
              id: p.id,
              stockState: p.stockState,
              variety: p.variety,
              quality: p.quality || 'Standard',
              sizeGrade: p.sizeGrade || 'Standard',
              minPricePerBag: p.minPricePerBag,
              maxPricePerBag: p.maxPricePerBag,
              effectiveDate: p.effectiveDate.toISOString().split('T')[0],
              enteredBy: p.userName || 'Admin',
              notes: p.notes,
            })),
            valuationRuleNotice:
              'Market prices represent benchmark ranges used for balance sheet inventory valuation. They do not represent realized revenue or actual sale agreements.',
          },
          source: {
            type: 'STOCK',
            label: 'Market Prices Valuation',
            route: '/inventory/market-prices',
          },
        }
      }

      // Latest effective prices as of specified date
      const currentPrices = await getCurrentEffectiveMarketPrices(asOf)

      let filtered = currentPrices
      if (input.stockState !== 'ALL') {
        filtered = filtered.filter((p) => p.stockState === input.stockState)
      }
      if (input.variety && input.variety.trim()) {
        const v = input.variety.trim().toLowerCase()
        filtered = filtered.filter((p) => p.variety.toLowerCase().includes(v))
      }
      if (input.quality && input.quality.trim()) {
        const q = input.quality.trim().toLowerCase()
        filtered = filtered.filter((p) => p.quality?.toLowerCase().includes(q))
      }
      if (input.sizeGrade && input.sizeGrade.trim()) {
        const s = input.sizeGrade.trim().toLowerCase()
        filtered = filtered.filter((p) => p.sizeGrade?.toLowerCase().includes(s))
      }

      if (filtered.length === 0) {
        return {
          success: true,
          data: {
            mode: 'CURRENT_EFFECTIVE',
            asOfDate: asOf.toISOString().split('T')[0],
            prices: [],
            message:
              'No active market prices found matching the specified criteria. Market prices must be configured by an Administrator under Inventory Valuation.',
          },
        }
      }

      return {
        success: true,
        data: {
          mode: 'CURRENT_EFFECTIVE',
          asOfDate: asOf.toISOString().split('T')[0],
          pricesCount: filtered.length,
          prices: filtered.map((p: MarketPriceItem) => ({
            id: p.id,
            stockState: p.stockState,
            bagWeightReference: p.stockState === 'RAW' ? '43 KG' : '50 KG',
            variety: p.variety,
            quality: p.quality || 'Standard',
            sizeGrade: p.sizeGrade || 'Standard',
            minPricePerBag: p.minPricePerBag,
            maxPricePerBag: p.maxPricePerBag,
            avgPricePerBag: Math.round(((p.minPricePerBag + p.maxPricePerBag) / 2) * 100) / 100,
            effectiveDate: p.effectiveDate.toISOString().split('T')[0],
            notes: p.notes,
          })),
          valuationRuleNotice:
            'Raw groundnut prices reference 43 KG bags; processed kernels reference 50 KG bags. Market valuation is strictly unrealized.',
        },
        source: {
          type: 'STOCK',
          label: 'Market Prices Valuation',
          route: '/inventory/market-prices',
        },
      }
    } catch (error) {
      console.error('[getMarketPriceSummaryTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve market price summary.',
      }
    }
  },
}
