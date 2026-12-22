import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Warehouse, Wheat, PackageCheck, Layers, MapPin, Tag, TrendingUp } from 'lucide-react'
import {
  getStockSummary,
  getStorageLocations,
  getStockMovements,
  getStockAdjustments,
  getMarketPrices,
  getInventoryValuation,
} from '@/modules/inventory/queries'
import { getAllStockTraceabilitySummary } from '@/modules/inventory/traceability'
import { requireAuth } from '@/lib/auth'
import { NewRoomModal } from './new-room-modal'
import { StockModals } from './stock-modals'
import { StockTabsSection } from './stock-tabs-section'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tab?: string }>
}) {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }
  const isAdmin = session.tenantRole === 'ADMIN'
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
    getAllStockTraceabilitySummary(),
  ])

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#DDD8C9]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Warehouse className="w-7 h-7 text-[#3F6B3A]" />
            <span>{t('stock.pageTitle')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-0.5">
            {t('stock.pageSubtitle')}
          </p>
        </div>

        {/* Clean Unified Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Primary Operations: Add Room, Move, Adjust */}
          <NewRoomModal />
          <StockModals stocks={summary.stocks} locations={locations} isAdmin={isAdmin} />

          {/* Workflow Shortcuts */}
          <div className="h-6 w-px bg-[#DDD8C9] hidden sm:block mx-1" />

          <Link
            href="/processing/new"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold text-xs transition-all shadow-2xs cursor-pointer"
            title="Start Milling / Processing Run"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{t('stock.processStock')}</span>
          </Link>

          <Link
            href="/sales/new"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#2F562C] font-bold text-xs transition-all shadow-2xs cursor-pointer"
            title="Create New Groundnut Sale"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{t('stock.sellStock')}</span>
          </Link>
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
              ≈ {summary.totalRawBags.toLocaleString('en-IN')} bags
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
                      href="/settings/market-prices"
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
                    href="/settings/market-prices"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#C8943D] hover:underline mt-2"
                  >
                    <span>Set Market Prices in Settings</span>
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
                    {loc.rawBags} bags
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
      <StockTabsSection
        stocks={summary.stocks}
        movements={movements}
        adjustments={adjustments}
        marketPrices={marketPrices}
        valuationItems={valuation.items}
        traceabilitySummary={traceabilitySummary}
        isAdmin={isAdmin}
        initialTab={currentTab}
        initialFilter={filter}
      />
    </div>
  )
}
