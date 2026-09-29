import Link from 'next/link'
import { Warehouse, Wheat, PackageCheck, Layers, MapPin, ArrowUpRight, Tag, TrendingUp, ArrowRightLeft, Sliders, GitMerge } from 'lucide-react'
import {
  getStockSummary,
  getStorageLocations,
  getStockMovements,
  getStockAdjustments,
  getMarketPrices,
  getInventoryValuation,
  StockMovementItem,
  StockAdjustmentItem,
  MarketPriceItem,
  StockSummaryItem,
} from '@/modules/inventory/queries'
import { getAllStockTraceabilitySummary } from '@/modules/inventory/traceability'
import { requireAuth } from '@/lib/auth'
import { NewRoomModal } from './new-room-modal'
import { StockModals } from './stock-modals'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tab?: string }>
}) {
  const session = await requireAuth()
  const isAdmin = session.role === 'ADMIN'
  const { t } = await getTranslations()

  const { status: statusFilter, tab: activeTab } = await searchParams
  const filter = statusFilter || 'ALL'
  const currentTab = activeTab || 'inventory'

  const [summary, locations, movements, adjustments, marketPrices, valuation, traceabilitySummary] = await Promise.all([
    getStockSummary(),
    getStorageLocations(),
    getStockMovements(30),
    isAdmin ? getStockAdjustments(30) : Promise.resolve([]),
    getMarketPrices(30),
    getInventoryValuation(),
    currentTab === 'traceability'
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? getAllStockTraceabilitySummary({ status: filter !== 'ALL' ? (filter as any) : undefined })
      : Promise.resolve(null),
  ])


  const valuationByStockId = new Map(valuation.items.map((item) => [item.stockId, item]))

  const filteredStocks = summary.stocks.filter((s: { status: string }) => {
    if (filter === 'RAW') return s.status === 'RAW'
    if (filter === 'PROCESSED') return s.status === 'PROCESSED'
    if (filter === 'HUSK') return s.status === 'HUSK'
    return true
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#283128] tracking-tight">
            {t('stock.pageTitle')}
          </h1>
          <p className="text-sm text-[#65705F]">
            {t('stock.pageSubtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] font-semibold text-xs transition-colors shadow-xs"
          >
            <Tag className="w-3.5 h-3.5" />
            {t('stock.sellStock')}
          </Link>
          <Link
            href="/processing/new"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-semibold text-xs transition-colors shadow-xs"
          >
            <Layers className="w-3.5 h-3.5" />
            {t('stock.processStock')}
          </Link>
          <NewRoomModal />
          <StockModals stocks={summary.stocks} locations={locations} isAdmin={isAdmin} />
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Raw Stock Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('stock.totalRawPods')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] text-[#C8943D] flex items-center justify-center border border-[#E8D5AC]">
              <Wheat className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">
              {summary.totalRawKg.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-[#65705F]">kg</span>
            </div>
            <div className="text-xs font-semibold text-[#C8943D] mt-1">
              ≈ {summary.totalRawBags.toLocaleString('en-IN')} bags (43kg ref)
            </div>
          </div>
        </div>

        {/* Processed Stock Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('stock.totalProcessedStock')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center border border-[#C6DCC3]">
              <PackageCheck className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">
              {summary.totalProcessedKg.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-[#65705F]">kg</span>
            </div>
            <div className="text-xs font-semibold text-[#3F6B3A] mt-1">
              ≈ {summary.totalProcessedBags.toLocaleString('en-IN')} bags (50kg ref)
            </div>
          </div>
        </div>

        {/* Husk Stock Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('stock.huskByProduct')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] text-[#8A5A32] flex items-center justify-center border border-[#E8D5AC]">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">
              {summary.totalHuskKg.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-[#65705F]">kg</span>
            </div>
            <div className="text-xs font-semibold text-[#8A5A32] mt-1">
              ≈ {summary.totalHuskBags.toLocaleString('en-IN')} bags (50kg ref)
            </div>
          </div>
        </div>

        {/* Estimated Market Valuation Range Card (ADMIN CONFIRMED RULE) */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('stock.marketValuationRange')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] text-[#966B24] flex items-center justify-center border border-[#E8D5AC]">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div>
            {valuation.totalMaxValuation > 0 ? (
              <>
                <div className="text-lg font-black text-[#283128] tracking-tight">
                  ₹{valuation.totalMinValuation.toLocaleString('en-IN')} – ₹{valuation.totalMaxValuation.toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-[#65705F] mt-1 flex items-center justify-between flex-wrap gap-1">
                  <span>{t('stock.basedOnAdminPrices', { count: valuation.valuedBags })}</span>
                  {valuation.unvaluedLotsCount > 0 && isAdmin && (
                    <Link
                      href="/stock/market-prices"
                      className="text-[#C8943D] hover:underline font-bold text-[11px]"
                    >
                      {valuation.unvaluedLotsCount} unvalued lot(s) →
                    </Link>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="text-base font-bold text-[#65705F]">{t('stock.pendingPrices')}</div>
                <div className="text-xs text-[#966B24] mt-1">
                  {t('stock.pendingPricesAdminTip')}
                </div>
                {isAdmin && (
                  <Link
                    href="/stock/market-prices"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#C8943D] hover:underline mt-2"
                  >
                    <span>Set Market Prices</span>
                    <span>→</span>
                  </Link>
                )}
              </>
            )}
          </div>
        </div>

        {/* Storage Rooms Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('stock.storageRooms')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F7F4EA] text-[#65705F] flex items-center justify-center border border-[#E0DBCB]">
              <Warehouse className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">{locations.length}</div>
            <div className="text-xs font-medium text-[#65705F] mt-1">
              {t('stock.activeGodownsCount')}
            </div>
          </div>
        </div>
      </div>

      {/* Storage Rooms Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#3F6B3A]" />
          {t('stock.storageLocationsHeading')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {locations.map((loc: { id: string; name: string; description?: string | null; itemCount: number; rawKg: number; rawBags: number; processedKg: number; processedBags: number }) => (
            <div
              key={loc.id}
              className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-[#283128] text-base">{loc.name}</h3>
                  {loc.description && (
                    <p className="text-xs text-[#65705F] line-clamp-1">{loc.description}</p>
                  )}
                </div>
                <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#F7F4EA] text-[#65705F] border border-[#E0DBCB]">
                  {t('stock.lotsCount', { count: loc.itemCount })}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DDD8C9]/60 text-xs">
                <div className="bg-[#FAF4E6]/60 p-2.5 rounded-xl border border-[#E8D5AC]/60">
                  <div className="text-[11px] font-semibold text-[#966B24] uppercase">{t('stock.rawBadge')}</div>
                  <div className="font-extrabold text-[#283128]">
                    {loc.rawKg.toLocaleString('en-IN')} kg
                  </div>
                  <div className="text-[11px] font-medium text-[#C8943D]">
                    {loc.rawBags} bags (43kg)
                  </div>
                </div>
                <div className="bg-[#EBF2E8]/60 p-2.5 rounded-xl border border-[#C6DCC3]/60">
                  <div className="text-[11px] font-semibold text-[#3F6B3A] uppercase">
                    {t('stock.processedBadge')}
                  </div>
                  <div className="font-extrabold text-[#283128]">
                    {loc.processedKg.toLocaleString('en-IN')} kg
                  </div>
                  <div className="text-[11px] font-medium text-[#3F6B3A]">
                    {loc.processedBags} bags (50kg)
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Inventory & Ledger Multi-Tab Section */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        {/* Main Section Navigation Tabs */}
        <div className="p-4 border-b border-[#DDD8C9] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAF8F2]">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/stock?tab=inventory"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                currentTab === 'inventory'
                  ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('stock.currentLotsTab')} ({summary.stocks.length})
            </Link>
            <Link
              href="/stock?tab=movements"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                currentTab === 'movements'
                  ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-[#3F6B3A]" />
              {t('stock.movementLedgerTab')} ({movements.length})
            </Link>
            {isAdmin && (
              <Link
                href="/stock?tab=adjustments"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  currentTab === 'adjustments'
                    ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                    : 'text-[#65705F] hover:text-[#283128]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-[#C8943D]" />
                {t('stock.auditAdjustmentsTab')} ({adjustments.length})
              </Link>
            )}
            <Link
              href="/stock?tab=traceability"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                currentTab === 'traceability'
                  ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              <GitMerge className="w-3.5 h-3.5 text-[#3F6B3A]" />
              {t('stock.traceabilityTab')}
            </Link>
            <Link
              href="/stock?tab=prices"
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                currentTab === 'prices'
                  ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#966B24]" />
              {t('stock.marketPricesTab')} ({marketPrices.length})
            </Link>
          </div>

          {(currentTab === 'inventory' || currentTab === 'traceability') && (
            <div className="flex items-center gap-1.5 bg-[#F7F4EA] p-1 rounded-xl border border-[#E0DBCB] text-xs font-semibold">
              <Link
                href={`/stock?tab=${currentTab}`}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filter === 'ALL'
                    ? 'bg-white text-[#283128] shadow-xs'
                    : 'text-[#65705F] hover:text-[#283128]'
                }`}
              >
                {t('stock.allLotsFilter')}
              </Link>
              <Link
                href={`/stock?tab=${currentTab}&status=RAW`}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filter === 'RAW'
                    ? 'bg-white text-[#966B24] shadow-xs'
                    : 'text-[#65705F] hover:text-[#283128]'
                }`}
              >
                {t('stock.rawPodsFilter')}
              </Link>
              <Link
                href={`/stock?tab=${currentTab}&status=PROCESSED`}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filter === 'PROCESSED'
                    ? 'bg-white text-[#3F6B3A] shadow-xs'
                    : 'text-[#65705F] hover:text-[#283128]'
                }`}
              >
                {t('stock.processedFilter')}
              </Link>
              <Link
                href={`/stock?tab=${currentTab}&status=HUSK`}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filter === 'HUSK'
                    ? 'bg-white text-[#8A5A32] shadow-xs'
                    : 'text-[#65705F] hover:text-[#283128]'
                }`}
              >
                {t('stock.huskFilter')}
              </Link>
            </div>
          )}
        </div>

        {/* TAB 1: Current Stock Inventory */}
        {currentTab === 'inventory' && (
          filteredStocks.length === 0 ? (
            <div className="p-12 text-center text-[#65705F] space-y-3">
              <Warehouse className="w-10 h-10 mx-auto text-[#DDD8C9]" />
              <p className="text-sm font-medium">{t('stock.noLotsInFilter')}</p>
              <p className="text-xs text-[#65705F]">
                Stock enters automatically when you record a purchase or complete a processing run.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#283128]">
                <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                  <tr>
                    <th className="py-3 px-4">{t('stock.statusTh')}</th>
                    <th className="py-3 px-4">{t('stock.varietyAndLotTh')}</th>
                    <th className="py-3 px-4">{t('stock.storageLocationTh')}</th>
                    <th className="py-3 px-4 text-right">{t('stock.actualWeightTh')} (KG)</th>
                    <th className="py-3 px-4 text-right">{t('stock.derivedBagsTh')}</th>
                    <th className="py-3 px-4 text-right">{t('stock.marketPriceRangeTh')}</th>
                    <th className="py-3 px-4 text-right">{t('stock.estimatedValuationTh')}</th>
                    <th className="py-3 px-4">{t('stock.sourceOriginTh')}</th>
                    <th className="py-3 px-4 text-center">{t('stock.traceStockAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]/60">
                  {filteredStocks.map((stock: StockSummaryItem) => {
                    const lotVal = valuationByStockId.get(stock.id)
                    return (
                      <tr key={stock.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {stock.status === 'RAW' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC] text-xs font-bold">
                              <Wheat className="w-3.5 h-3.5" />
                              RAW
                            </span>
                          ) : stock.status === 'HUSK' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC] text-xs font-bold">
                              <Layers className="w-3.5 h-3.5" />
                              HUSK
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] text-xs font-bold">
                              <PackageCheck className="w-3.5 h-3.5" />
                              PROCESSED
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#283128]">{stock.variety}</div>
                          {(stock.quality || stock.sizeGrade) && (
                            <div className="text-xs text-[#65705F]">
                              {[stock.quality, stock.sizeGrade].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#283128]">
                          {stock.storageLocation.name}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-[#283128]">
                          {stock.quantityKg.toLocaleString('en-IN')} kg
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#65705F]">
                          <div>{stock.equivalentBags.toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-[#65705F]/80 font-normal">
                            {stock.status === 'RAW' ? '43kg ref' : '50kg ref'}
                          </div>
                        </td>

                        {/* Market Price Range */}
                        <td className="py-3.5 px-4 text-right font-medium text-[#8A5A32]">
                          {lotVal?.hasPrice && lotVal.minRatePerBag !== null ? (
                            <div>
                              <div className="font-semibold text-xs">
                                ₹{lotVal.minRatePerBag.toLocaleString('en-IN')} – ₹{lotVal.maxRatePerBag?.toLocaleString('en-IN')}
                              </div>
                              <div className="text-[10px] text-[#65705F]">
                                /bag (₹{lotVal.minRatePerKg}–{lotVal.maxRatePerKg}/kg)
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">
                              {t('stock.marketPriceUnavailable')}
                            </span>
                          )}
                        </td>

                        {/* Estimated Market Valuation */}
                        <td className="py-3.5 px-4 text-right font-black text-[#283128]">
                          {lotVal?.hasPrice && lotVal.minValuation !== null ? (
                            <div>
                              <div className="text-xs text-[#966B24]">
                                ₹{lotVal.minValuation.toLocaleString('en-IN')} – ₹{lotVal.maxValuation?.toLocaleString('en-IN')}
                              </div>
                              <div className="text-[10px] text-[#65705F] font-normal">
                                (avg: ₹{lotVal.avgValuation?.toLocaleString('en-IN')})
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic font-normal">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-[#65705F]">
                          {stock.sourcePurchase ? (
                            <Link
                              href={`/purchases/${stock.sourcePurchaseId || ''}`}
                              className="inline-flex items-center gap-1 text-[#3F6B3A] font-semibold hover:underline"
                            >
                              {stock.sourcePurchase.purchaseNumber} ({stock.sourcePurchase.supplier?.name || 'Supplier'})
                              <ArrowUpRight className="w-3 h-3" />
                            </Link>
                          ) : stock.sourceProcessingOutput ? (
                            <Link
                              href={`/processing/${stock.sourceProcessingOutput.processingId}`}
                              className="inline-flex items-center gap-1 text-[#C8943D] font-semibold hover:underline"
                            >
                              {stock.sourceProcessingOutput.processing?.processingNumber || 'Run'} (Milled)
                              <ArrowUpRight className="w-3 h-3" />
                            </Link>
                          ) : stock.notes ? (
                            <span>{stock.notes}</span>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <Link
                            href={`/stock/${stock.id}/traceability`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F2] hover:bg-[#F3EFE3] text-[#3F6B3A] border border-[#DDD8C9] text-xs font-bold transition-colors shadow-xs"
                            title={t('stock.traceStockAction')}
                          >
                            <GitMerge className="w-3 h-3" />
                            <span>{t('stock.traceStockAction')}</span>
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* TAB 2: Stock Movements History */}
        {currentTab === 'movements' && (
          movements.length === 0 ? (
            <div className="p-12 text-center text-[#65705F] space-y-2">
              <ArrowRightLeft className="w-9 h-9 mx-auto text-[#DDD8C9]" />
              <p className="text-sm font-semibold">{t('stock.noMovementsRecorded')}</p>
              <p className="text-xs">{t('stock.useMoveStockTip')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#283128]">
                <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                  <tr>
                    <th className="py-3 px-4">{t('stock.dateTimeTh')}</th>
                    <th className="py-3 px-4">{t('stock.fromGodownTh')}</th>
                    <th className="py-3 px-4">{t('stock.toGodownTh')}</th>
                    <th className="py-3 px-4">{t('stock.stockLotTh')}</th>
                    <th className="py-3 px-4 text-right">{t('stock.quantityMovedTh')}</th>
                    <th className="py-3 px-4">{t('stock.reasonReferenceTh')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]/60 text-xs">
                  {movements.map((m: StockMovementItem) => (
                    <tr key={m.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-[#65705F]">
                        {new Date(m.movementDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#283128]">{m.sourceLocation.name}</td>
                      <td className="py-3 px-4 font-bold text-[#3F6B3A]">{m.destinationLocation.name}</td>
                      <td className="py-3 px-4">
                        <span className="font-semibold">{m.variety}</span> • {m.quality || 'Standard'} ({m.status})
                      </td>
                      <td className="py-3 px-4 text-right font-black text-[#283128]">
                        {m.quantityKg.toLocaleString('en-IN')} kg
                        <div className="text-[10px] text-[#65705F] font-normal">≈ {m.equivalentBags} bags</div>
                      </td>
                      <td className="py-3 px-4 text-[#65705F]">
                        <div className="font-semibold text-[#283128]">{m.userName || 'System'}</div>
                        <div className="text-[11px]">{m.reason || '—'}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* TAB 3: Adjustments History (ADMIN) */}
        {currentTab === 'adjustments' && isAdmin && (
          adjustments.length === 0 ? (
            <div className="p-12 text-center text-[#65705F] space-y-2">
              <Sliders className="w-9 h-9 mx-auto text-[#DDD8C9]" />
              <p className="text-sm font-semibold">{t('stock.noAdjustmentsRecorded')}</p>
              <p className="text-xs">{t('stock.adminAdjustmentsNoteTip')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#283128]">
                <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                  <tr>
                    <th className="py-3 px-4">{t('stock.dateTimeTh')}</th>
                    <th className="py-3 px-4">{t('stock.typeTh')}</th>
                    <th className="py-3 px-4">{t('stock.stockLotTh')}</th>
                    <th className="py-3 px-4 text-right">{t('stock.adjustmentTh')}</th>
                    <th className="py-3 px-4">{t('stock.reasonAuditNoteTh')}</th>
                    <th className="py-3 px-4">{t('stock.adminUserTh')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]/60 text-xs">
                  {adjustments.map((a: StockAdjustmentItem) => (
                    <tr key={a.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-[#65705F]">
                        {new Date(a.adjustmentDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                          a.adjustmentType === 'DECREASE'
                            ? 'bg-[#FFF0F0] text-[#B94A4A] border border-[#FAD0D0]'
                            : 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                        }`}>
                          {a.adjustmentType}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold">{a.stock?.variety}</span> • {a.stock?.quality} in {a.stock?.storageLocation.name}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-[#283128]">
                        {a.adjustmentType === 'DECREASE' ? '-' : '+'}{a.quantityKg.toLocaleString('en-IN')} kg
                        <div className="text-[10px] text-[#65705F] font-normal">({a.equivalentBags} bags)</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-[#283128] max-w-xs truncate" title={a.reason}>
                        {a.reason}
                      </td>
                      <td className="py-3 px-4 text-[#65705F] font-semibold">{a.userName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* TAB 4: Market Prices History */}
        {currentTab === 'prices' && (
          <div className="space-y-4 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC]">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-5 h-5 text-[#966B24] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#283128]">{t('stock.marketPricesManagement')}</p>
                  <p className="text-[11px] text-[#65705F]">{t('stock.marketPricesSubtitle')}</p>
                </div>
              </div>
              <Link
                href="/stock/market-prices"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0"
              >
                <span>{t('stock.marketPricesManagement')} →</span>
              </Link>
            </div>

            {marketPrices.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <TrendingUp className="w-9 h-9 mx-auto text-[#DDD8C9]" />
                <p className="text-sm font-semibold">{t('stock.noMarketPricesRecorded')}</p>
                <p className="text-xs">{t('stock.adminMarketPriceNoteTip')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#DDD8C9] rounded-xl overflow-hidden">
                <table className="w-full text-left text-sm text-[#283128]">
                  <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-3 px-4">{t('stock.effectiveDateTh')}</th>
                      <th className="py-3 px-4">{t('stock.commodityTh')}</th>
                      <th className="py-3 px-4">{t('stock.variety')}</th>
                      <th className="py-3 px-4">{t('stock.qualityGrade')}</th>
                      <th className="py-3 px-4">{t('stock.sizeGradeTh')}</th>
                      <th className="py-3 px-4 text-right">{t('stock.minPriceBagTh')} – {t('stock.maxPriceBagTh')}</th>
                      <th className="py-3 px-4">{t('stock.updatedByTh')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60 text-xs">
                    {marketPrices.map((p: MarketPriceItem) => (
                      <tr key={p.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap text-[#65705F]">
                          {new Date(p.effectiveDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-4 font-bold">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] ${
                            p.stockState === 'RAW'
                              ? 'bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC]'
                              : p.stockState === 'HUSK'
                                ? 'bg-[#F2EDE4] text-[#8A5A32] border border-[#D6C7B2]'
                                : 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                          }`}>
                            {p.stockState === 'RAW' ? 'Raw Pods (43kg)' : p.stockState === 'HUSK' ? 'Husk (50kg)' : 'Processed (50kg)'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#283128]">{p.variety}</td>
                        <td className="py-3 px-4 text-[#283128]">{p.quality || '—'}</td>
                        <td className="py-3 px-4 text-[#283128]">{p.sizeGrade || '—'}</td>
                        <td className="py-3 px-4 text-right font-black text-[#283128]">
                          ₹{p.minPricePerBag.toLocaleString('en-IN')} – ₹{p.maxPricePerBag.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-[#65705F]">
                          <span className="font-semibold text-[#283128]">{p.userName || 'Admin'}</span>
                          {p.notes ? <span className="block text-[11px]">{p.notes}</span> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Traceability Overview */}
        {currentTab === 'traceability' && (
          !traceabilitySummary || traceabilitySummary.lots.length === 0 ? (
            <div className="p-12 text-center text-[#65705F] space-y-2">
              <GitMerge className="w-9 h-9 mx-auto text-[#DDD8C9]" />
              <p className="text-sm font-semibold">{t('stock.noMovementsRecorded')}</p>
              <p className="text-xs">{t('stock.traceabilitySubtitle')}</p>
            </div>
          ) : (
            <div className="space-y-6 p-4">
              {/* Health Metrics Header */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#FAF8F2] border border-[#DDD8C9] rounded-xl p-3.5">
                  <div className="text-[11px] font-semibold text-[#65705F] uppercase tracking-wider">
                    {t('stock.traceabilityHealth')}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xl font-extrabold text-[#283128]">
                      {traceabilitySummary.stats.totalLots}
                    </span>
                    <span className="text-xs text-[#65705F]">{t('stock.allLotsFilter')}</span>
                  </div>
                </div>

                <div className="bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl p-3.5">
                  <div className="text-[11px] font-semibold text-[#3F6B3A] uppercase tracking-wider">
                    {t('stock.fullyTraceable')}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xl font-extrabold text-[#3F6B3A]">
                      {traceabilitySummary.stats.fullyTraceableCount}
                    </span>
                    <span className="text-xs text-[#3F6B3A]/80">
                      ({traceabilitySummary.stats.totalLots > 0
                        ? Math.round((traceabilitySummary.stats.fullyTraceableCount / traceabilitySummary.stats.totalLots) * 100)
                        : 0}%)
                    </span>
                  </div>
                </div>

                <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-3.5">
                  <div className="text-[11px] font-semibold text-[#966B24] uppercase tracking-wider">
                    {t('stock.traceabilityGaps')}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xl font-extrabold text-[#966B24]">
                      {traceabilitySummary.stats.gapsCount}
                    </span>
                    <span className="text-xs text-[#966B24]/80">
                      {t('stock.unlinkedOrigin')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Lots Table */}
              <div className="overflow-x-auto border border-[#DDD8C9] rounded-xl">
                <table className="w-full text-left text-sm text-[#283128]">
                  <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-3 px-4">{t('stock.commodityTh')}</th>
                      <th className="py-3 px-4">{t('stock.variety')} / {t('stock.qualityGrade')}</th>
                      <th className="py-3 px-4">{t('stock.sourceOriginTh')}</th>
                      <th className="py-3 px-4">{t('stock.storageLocation')}</th>
                      <th className="py-3 px-4 text-right">{t('stock.quantityActualKg')}</th>
                      <th className="py-3 px-4 text-right">{t('stock.equivalentBags')}</th>
                      <th className="py-3 px-4">{t('stock.traceabilityHealth')}</th>
                      <th className="py-3 px-4 text-center">{t('stock.actionsTh')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60 text-xs">
                    {traceabilitySummary.lots.map((lot) => (
                      <tr key={lot.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                        <td className="py-3.5 px-4 font-bold">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              lot.status === 'RAW'
                                ? 'bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC]'
                                : lot.status === 'PROCESSED'
                                ? 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                                : 'bg-[#E0E7FF] text-[#3730A3] border border-[#C7D2FE]'
                            }`}
                          >
                            {lot.status === 'RAW'
                              ? t('stock.rawBadge')
                              : lot.status === 'PROCESSED'
                              ? t('stock.processedBadge')
                              : t('stock.huskBadge')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-[#283128]">{lot.variety}</div>
                          {(lot.quality || lot.sizeGrade) && (
                            <div className="text-xs text-[#65705F]">
                              {[lot.quality, lot.sizeGrade].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <div className="font-semibold text-[#283128]">{lot.originSupplierOrMill}</div>
                          <div className="text-[11px] text-[#65705F]">{lot.originReference}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#283128]">
                          {lot.storageLocationName}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-[#283128]">
                          {lot.quantityKg.toLocaleString('en-IN')} kg
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#65705F]">
                          <div>{lot.equivalentBags.toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-[#65705F]/80">
                            {lot.status === 'RAW' ? '43kg ref' : '50kg ref'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              lot.health === 'FULLY_TRACEABLE'
                                ? 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                                : 'bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC]'
                            }`}
                          >
                            {lot.health === 'FULLY_TRACEABLE'
                              ? t('stock.fullyTraceable')
                              : t('stock.traceabilityGaps')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <Link
                            href={`/stock/${lot.id}/traceability`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3F6B3A] hover:bg-[#345830] text-white text-xs font-bold transition-colors shadow-xs"
                          >
                            <GitMerge className="w-3 h-3" />
                            <span>{t('stock.traceStockAction')}</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  )
}
