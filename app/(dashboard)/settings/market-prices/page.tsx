import { requireAdmin } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { getTranslations } from '@/lib/i18n/server'
import { db } from '@/lib/db'
import {
  getCurrentEffectiveMarketPrices,
  getMarketPriceHistory,
  getInventoryValuation,
} from '@/modules/inventory/valuation'
import { MarketPriceClient } from '@/app/(dashboard)/stock/market-prices/market-price-client'

export const dynamic = 'force-dynamic'

export default async function SettingsMarketPricesPage() {
  await requireAdmin()
  const { tenantId } = await getTenantContext()
  const { locale } = await getTranslations()
  const isTelugu = locale === 'te'

  const [currentPrices, historyData, valuation, stockLots] = await Promise.all([
    getCurrentEffectiveMarketPrices(),
    getMarketPriceHistory({ limit: 100 }),
    getInventoryValuation(),
    db.stock.findMany({
      where: { tenantId },
      select: { variety: true },
      distinct: ['variety'],
    }),
  ])

  const activeVarieties = stockLots.map((s) => s.variety).filter(Boolean)
  if (activeVarieties.length === 0) {
    activeVarieties.push('TMV-2', 'G-2', 'Kadiri-6', 'Local Bold')
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <MarketPriceClient
        currentPrices={currentPrices}
        historyPrices={historyData.items}
        valuation={valuation}
        activeVarieties={activeVarieties}
        isTelugu={isTelugu}
      />
    </div>
  )
}

