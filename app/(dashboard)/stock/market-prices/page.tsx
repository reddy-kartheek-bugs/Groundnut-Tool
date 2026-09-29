import { requireAdmin } from '@/lib/auth'
import { getTranslations } from '@/lib/i18n/server'
import { db } from '@/lib/db'
import {
  getCurrentEffectiveMarketPrices,
  getMarketPriceHistory,
  getInventoryValuation,
} from '@/modules/inventory/valuation'
import { MarketPriceClient } from './market-price-client'

export const dynamic = 'force-dynamic'

export default async function MarketPricesPage() {
  await requireAdmin()
  const { locale } = await getTranslations()
  const isTelugu = locale === 'te'

  const [currentPrices, historyData, valuation, stockLots] = await Promise.all([
    getCurrentEffectiveMarketPrices(),
    getMarketPriceHistory({ limit: 100 }),
    getInventoryValuation(),
    db.stock.findMany({
      select: { variety: true },
      distinct: ['variety'],
    }),
  ])

  const activeVarieties = stockLots.map((s) => s.variety).filter(Boolean)
  if (activeVarieties.length === 0) {
    activeVarieties.push('TMV-2', 'G-2', 'Kadiri-6', 'Local Bold')
  }

  return (
    <MarketPriceClient
      currentPrices={currentPrices}
      historyPrices={historyData.items}
      valuation={valuation}
      activeVarieties={activeVarieties}
      isTelugu={isTelugu}
    />
  )
}
