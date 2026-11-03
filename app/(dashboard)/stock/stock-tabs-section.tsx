'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import {
  Warehouse,
  Wheat,
  PackageCheck,
  Layers,
  ArrowUpRight,
  TrendingUp,
  ArrowRightLeft,
  Sliders,
  GitMerge,
  Tag,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import type {
  StockSummaryItem,
  StockMovementItem,
  StockAdjustmentItem,
  MarketPriceItem,
  ValuedStockItem,
} from '@/modules/inventory/queries'
import type { AllStockTraceabilitySummary } from '@/modules/inventory/traceability'

interface StockTabsSectionProps {
  stocks: StockSummaryItem[]
  movements: StockMovementItem[]
  adjustments: StockAdjustmentItem[]
  marketPrices: MarketPriceItem[]
  valuationItems: ValuedStockItem[]
  traceabilitySummary: AllStockTraceabilitySummary | null
  isAdmin: boolean
  initialTab?: string
  initialFilter?: string
}

export function StockTabsSection({
  stocks,
  movements,
  adjustments,
  marketPrices,
  valuationItems,
  traceabilitySummary,
  isAdmin,
  initialTab = 'inventory',
  initialFilter = 'ALL',
}: StockTabsSectionProps) {
  const { t } = useTranslation()
  const [currentTab, setCurrentTab] = useState(initialTab)
  const [filter, setFilter] = useState(initialFilter)
  const [selectedVariety, setSelectedVariety] = useState<string>('ALL')

  // Map valuations by stock ID for rapid lookup
  const valuationByStockId = useMemo(() => {
    return new Map(valuationItems.map((item) => [item.stockId, item]))
  }, [valuationItems])

  // Segregated breakdown by variety for currently filtered state
  const varietyBreakdown = useMemo(() => {
    const map: Record<string, { variety: string; totalKg: number; totalBags: number }> = {}
    for (const s of stocks) {
      if (filter === 'RAW' && s.status !== 'RAW') continue
      if (filter === 'PROCESSED' && s.status !== 'PROCESSED') continue
      if (filter === 'HUSK' && s.status !== 'HUSK') continue
      const v = s.variety.trim()
      if (!map[v]) {
        map[v] = { variety: v, totalKg: 0, totalBags: 0 }
      }
      map[v].totalKg += s.quantityKg
      map[v].totalBags += s.equivalentBags
    }
    return Object.values(map).sort((a, b) => b.totalKg - a.totalKg)
  }, [stocks, filter])

  // Sync tab change to URL without full page reload
  const handleTabChange = (tab: string) => {
    setCurrentTab(tab)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set('tab', tab)
      window.history.replaceState(null, '', url.toString())
    }
  }

  // Sync filter change to URL without full page reload
  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter)
    setSelectedVariety('ALL')
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (newFilter === 'ALL') {
        url.searchParams.delete('status')
      } else {
        url.searchParams.set('status', newFilter)
      }
      window.history.replaceState(null, '', url.toString())
    }
  }

  // Handle browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get('tab') || 'inventory'
      const statusParam = params.get('status') || 'ALL'
      setCurrentTab(tabParam)
      setFilter(statusParam)
      setSelectedVariety('ALL')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Filtered stocks for Tab 1 (Status + Variety)
  const filteredStocks = useMemo(() => {
    return stocks.filter((s: { status: string; variety: string }) => {
      if (filter === 'RAW' && s.status !== 'RAW') return false
      if (filter === 'PROCESSED' && s.status !== 'PROCESSED') return false
      if (filter === 'HUSK' && s.status !== 'HUSK') return false
      if (selectedVariety !== 'ALL' && s.variety.trim() !== selectedVariety) return false
      return true
    })
  }, [stocks, filter, selectedVariety])

  // Filtered traceability lots for Tab 5
  const filteredTraceabilityLots = useMemo(() => {
    if (!traceabilitySummary) return []
    return traceabilitySummary.lots.filter((lot) => {
      if (filter === 'RAW' && lot.status !== 'RAW') return false
      if (filter === 'PROCESSED' && lot.status !== 'PROCESSED') return false
      if (filter === 'HUSK' && lot.status !== 'HUSK') return false
      if (selectedVariety !== 'ALL' && lot.variety.trim() !== selectedVariety) return false
      return true
    })
  }, [traceabilitySummary, filter, selectedVariety])

  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
      {/* Main Section Navigation Tabs */}
      <div className="p-4 border-b border-[#DDD8C9] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAF8F2]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleTabChange('inventory')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'inventory'
                ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('stock.currentLotsTab')} ({stocks.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('movements')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'movements'
                ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#3F6B3A]" />
            {t('stock.movementLedgerTab')} ({movements.length})
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleTabChange('adjustments')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentTab === 'adjustments'
                  ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-[#C8943D]" />
              {t('stock.auditAdjustmentsTab')} ({adjustments.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => handleTabChange('traceability')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'traceability'
                ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            <GitMerge className="w-3.5 h-3.5 text-[#3F6B3A]" />
            {t('stock.traceabilityTab')}
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('prices')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentTab === 'prices'
                ? 'bg-white text-[#283128] border border-[#DDD8C9] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-[#966B24]" />
            {t('stock.marketPricesTab')} ({marketPrices.length})
          </button>
        </div>

        {(currentTab === 'inventory' || currentTab === 'traceability') && (
          <div className="flex items-center gap-1.5 bg-[#F7F4EA] p-1 rounded-xl border border-[#E0DBCB] text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleFilterChange('ALL')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'ALL'
                  ? 'bg-white text-[#283128] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('stock.allLotsFilter')}
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('RAW')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'RAW'
                  ? 'bg-white text-[#966B24] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('stock.rawPodsFilter')}
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('PROCESSED')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'PROCESSED'
                  ? 'bg-white text-[#3F6B3A] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('stock.processedFilter')}
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('HUSK')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'HUSK'
                  ? 'bg-white text-[#8A5A32] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('stock.huskFilter')}
            </button>
          </div>
        )}
      </div>

      {/* Segregated Stock by Variety Strip */}
      {(currentTab === 'inventory' || currentTab === 'traceability') && varietyBreakdown.length > 0 && (
        <div className="px-4 py-2.5 bg-[#FBF9F4] border-b border-[#DDD8C9] flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-[#65705F] uppercase text-[10px] tracking-wider flex items-center gap-1.5 mr-1">
            <Tag className="w-3.5 h-3.5 text-[#3F6B3A]" />
            {t('varieties.stockByVariety')}:
          </span>
          <button
            type="button"
            onClick={() => setSelectedVariety('ALL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              selectedVariety === 'ALL'
                ? 'bg-[#3F6B3A] text-white shadow-2xs'
                : 'bg-white text-[#283128] border border-[#DDD8C9] hover:bg-[#F7F4EA]'
            }`}
          >
            {t('varieties.allVarieties')}
          </button>
          {varietyBreakdown.map((item) => (
            <button
              key={item.variety}
              type="button"
              onClick={() => setSelectedVariety(selectedVariety === item.variety ? 'ALL' : item.variety)}
              className={`px-2.5 py-1 rounded-lg text-xs transition-all flex items-center gap-1.5 cursor-pointer ${
                selectedVariety === item.variety
                  ? 'bg-[#3F6B3A] text-white shadow-2xs font-bold'
                  : 'bg-white text-[#283128] border border-[#DDD8C9] hover:bg-[#F7F4EA]'
              }`}
            >
              <span className="font-bold">{item.variety}</span>
              <span className={selectedVariety === item.variety ? 'text-white/95 font-black' : 'text-[#3F6B3A] font-black'}>
                {item.totalKg.toLocaleString('en-IN')} kg
              </span>
              <span className={selectedVariety === item.variety ? 'text-white/70 text-[10px]' : 'text-[#65705F] text-[10px]'}>
                ({item.totalBags.toLocaleString('en-IN')} bgs)
              </span>
            </button>
          ))}
        </div>
      )}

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
                          {stock.referenceBagWeightKg ? `${stock.referenceBagWeightKg}kg ref` : (stock.status === 'RAW' ? '43kg ref' : '50kg ref')}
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
              href="/settings/market-prices"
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
        !traceabilitySummary || filteredTraceabilityLots.length === 0 ? (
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
                  {filteredTraceabilityLots.map((lot) => (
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
                          {lot.referenceBagWeightKg ? `${lot.referenceBagWeightKg}kg ref` : (lot.status === 'RAW' ? '43kg ref' : '50kg ref')}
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
  )
}
