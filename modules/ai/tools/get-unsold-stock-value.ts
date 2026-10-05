import { getInventoryValuation } from '@/modules/inventory/valuation'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import { getUnsoldStockValueSchema, GetUnsoldStockValueInput } from './schemas'

export const getUnsoldStockValueTool: AIToolDefinition<GetUnsoldStockValueInput> = {
  name: 'getUnsoldStockValue',
  description:
    'Calculate the estimated market value of remaining unsold inventory using Admin-entered current market price ranges. Clearly separates unsold stock valuation from realized profit. If market price is not set for a quality grade, reports price unavailable without guessing. Restricted to Administrator role.',
  parameters: getUnsoldStockValueSchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetUnsoldStockValueInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to market valuation and unsold inventory value is restricted to Administrators.',
      }
    }

    try {
      const asOf = input.asOfDate ? new Date(input.asOfDate) : new Date()
      const valuation = await getInventoryValuation(asOf)

      let items = valuation.items

      if (input.stockState && input.stockState !== 'ALL') {
        items = items.filter((i) => i.status === input.stockState)
      }

      if (input.variety && input.variety.trim() !== '') {
        const v = input.variety.toLowerCase().trim()
        items = items.filter((i) => i.variety.toLowerCase().includes(v))
      }

      if (input.quality && input.quality.trim() !== '') {
        const q = input.quality.toLowerCase().trim()
        items = items.filter((i) => i.quality && i.quality.toLowerCase().includes(q))
      }

      return {
        success: true,
        data: {
          asOfDate: valuation.asOfDate.toISOString().split('T')[0],
          summary: {
            totalUnsoldKg: valuation.totalUnsoldKg,
            totalUnsoldBags: valuation.totalUnsoldBags,
            valuedBags: valuation.valuedBags,
            unvaluedBags: valuation.unvaluedBags,
            valuedLotsCount: valuation.valuedLotsCount,
            unvaluedLotsCount: valuation.unvaluedLotsCount,
            estimatedMinValuation: valuation.totalMinValuation,
            estimatedMaxValuation: valuation.totalMaxValuation,
            estimatedAvgValuation: valuation.totalAvgValuation,
          },
          importantNotice:
            'Unsold stock valuation is an estimate based on current market price ranges. It is NOT realized profit and NOT actual revenue.',
          lots: items.slice(0, 15).map((item) => ({
            stockId: item.stockId,
            variety: item.variety,
            quality: item.quality,
            sizeGrade: item.sizeGrade,
            status: item.status,
            quantityKg: item.quantityKg,
            equivalentBags: item.equivalentBags,
            storageLocation: item.storageLocation,
            hasMarketPrice: item.hasPrice,
            marketPriceRangePerBag: item.hasPrice
              ? `₹${item.minRatePerBag} – ₹${item.maxRatePerBag}`
              : 'Market price unavailable (unpriced)',
            estimatedValueRange: item.hasPrice
              ? `₹${item.minValuation?.toLocaleString('en-IN')} – ₹${item.maxValuation?.toLocaleString('en-IN')}`
              : 'Unavailable',
          })),
        },
        source: {
          type: 'MARKET_VALUATION',
          label: 'View Market Prices & Valuation',
          route: '/stock/market-prices',
        },
      }
    } catch (error) {
      console.error('[getUnsoldStockValueTool] Error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve unsold stock valuation.',
      }
    }
  },
}
