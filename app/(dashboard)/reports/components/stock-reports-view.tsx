import {
  Warehouse,
  Scale,
  Package,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  Info,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import { formatCurrency, formatWeight } from '@/lib/utils'
import {
  RawStockReportData,
  ProcessedStockReportData,
  StockMovementReportData,
  UnsoldStockValuationReportData,
} from '@/modules/reporting/types'
import { AllStockTraceabilitySummary } from '@/modules/inventory/traceability'

// 1. RAW STOCK VIEW
export function RawStockView({ data }: { data: RawStockReportData }) {
  const { totals, lots } = data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Raw Pod Lots
          </span>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.lotsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Actual Pod Weight
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatWeight(totals.totalKg)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Ref Bags (43kg)
          </span>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#C8943D]">{totals.totalBags}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Min Est. Valuation
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              {totals.totalMinValuation > 0 ? formatCurrency(totals.totalMinValuation) : '—'}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Max Est. Valuation
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#C8943D]" />
            <span className="text-lg sm:text-xl font-black text-[#C8943D]">
              {totals.totalMaxValuation > 0 ? formatCurrency(totals.totalMaxValuation) : '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">Raw Groundnut Pod Inventory (43kg Ref Bag Basis)</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Unprocessed groundnuts in storage with source farmer traceability and active market pricing
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {lots.length} Lots
          </span>
        </div>

        {lots.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">No raw groundnut stock lots match the selected filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">Godown / Location</th>
                  <th className="p-3">Variety</th>
                  <th className="p-3">Quality</th>
                  <th className="p-3 text-right">Actual KG</th>
                  <th className="p-3 text-right">Ref Bags (43kg)</th>
                  <th className="p-3">Source Purchase</th>
                  <th className="p-3">Supplier &amp; Village</th>
                  <th className="p-3">Processing Status</th>
                  <th className="p-3 text-right">Market Price Range</th>
                  <th className="p-3 text-right">Estimated Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {lots.map((lot) => (
                  <tr key={lot.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">{lot.storageLocationName}</td>
                    <td className="p-3 font-semibold text-[#3F6B3A]">{lot.variety}</td>
                    <td className="p-3 text-[#65705F]">{lot.quality || 'Standard'}</td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatWeight(lot.quantityKg)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#C8943D]">{lot.equivalentBags}</td>
                    <td className="p-3 font-mono text-[11px] text-[#65705F]">
                      {lot.sourcePurchaseNumber || 'Traceability unavailable'}
                    </td>
                    <td className="p-3 text-[#65705F]">
                      {lot.supplierName ? (
                        <div>
                          <span className="font-semibold text-[#283128]">{lot.supplierName}</span>
                          {lot.village && <span className="text-[11px] text-[#8A5A32] block">({lot.village})</span>}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {lot.processingStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right text-[#65705F]">
                      {lot.marketPriceRange ? (
                        <span>
                          ₹{lot.marketPriceRange.min} - ₹{lot.marketPriceRange.max} / bag
                        </span>
                      ) : (
                        <span className="italic text-[11px] text-[#8A5A32]">Market price unavailable</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-bold text-[#3F6B3A] whitespace-nowrap">
                      {lot.estimatedValuation ? (
                        <span>
                          {formatCurrency(lot.estimatedValuation.min)} - {formatCurrency(lot.estimatedValuation.max)}
                        </span>
                      ) : (
                        <span className="text-[#65705F] font-normal">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// 2. PROCESSED STOCK VIEW
export function ProcessedStockView({ data }: { data: ProcessedStockReportData }) {
  const { totals, lots } = data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Processed Lots
          </span>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.lotsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Actual Kernel Weight
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatWeight(totals.totalKg)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Ref Bags (50kg)
          </span>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#C8943D]">{totals.totalBags}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Min Est. Valuation
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              {totals.totalMinValuation > 0 ? formatCurrency(totals.totalMinValuation) : '—'}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Max Est. Valuation
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#C8943D]" />
            <span className="text-lg sm:text-xl font-black text-[#C8943D]">
              {totals.totalMaxValuation > 0 ? formatCurrency(totals.totalMaxValuation) : '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">Processed Groundnut Kernel Inventory (50kg Ref Bag Basis)</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Cleaned, graded kernels with milling run lineage, independent quality/size dimensions, and market valuation
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {lots.length} Lots
          </span>
        </div>

        {lots.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">No processed groundnut stock lots match the current filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">Godown / Location</th>
                  <th className="p-3">Variety</th>
                  <th className="p-3">Quality</th>
                  <th className="p-3">Size Grade</th>
                  <th className="p-3 text-right">Actual KG</th>
                  <th className="p-3 text-right">Ref Bags (50kg)</th>
                  <th className="p-3">Processing Run</th>
                  <th className="p-3">Original Purchase</th>
                  <th className="p-3 text-right">Market Price Range</th>
                  <th className="p-3 text-right">Estimated Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {lots.map((lot) => (
                  <tr key={lot.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">{lot.storageLocationName}</td>
                    <td className="p-3 font-semibold text-[#3F6B3A]">{lot.variety}</td>
                    <td className="p-3 text-[#65705F] font-medium">{lot.quality || 'Standard'}</td>
                    <td className="p-3 text-[#65705F] font-medium">{lot.sizeGrade || 'Standard'}</td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatWeight(lot.quantityKg)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#C8943D]">{lot.equivalentBags}</td>
                    <td className="p-3 font-mono text-[11px] text-[#65705F]">
                      {lot.sourceProcessingRunNumber ? (
                        <span className="font-bold text-[#283128]">{lot.sourceProcessingRunNumber}</span>
                      ) : (
                        'Direct Processed'
                      )}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[#65705F]">
                      {lot.originalPurchaseNumber ? (
                        <div>
                          <span className="text-[#283128]">{lot.originalPurchaseNumber}</span>
                          {lot.originalSupplierName && (
                            <span className="text-[10px] text-[#65705F] block">({lot.originalSupplierName})</span>
                          )}
                        </div>
                      ) : (
                        'Traceability unavailable'
                      )}
                    </td>
                    <td className="p-3 text-right text-[#65705F]">
                      {lot.marketPriceRange ? (
                        <span>
                          ₹{lot.marketPriceRange.min} - ₹{lot.marketPriceRange.max} / bag
                        </span>
                      ) : (
                        <span className="italic text-[11px] text-[#8A5A32]">Market price unavailable</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-bold text-[#3F6B3A] whitespace-nowrap">
                      {lot.estimatedValuation ? (
                        <span>
                          {formatCurrency(lot.estimatedValuation.min)} - {formatCurrency(lot.estimatedValuation.max)}
                        </span>
                      ) : (
                        <span className="text-[#65705F] font-normal">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// 3. STOCK MOVEMENT VIEW
export function StockMovementView({ data }: { data: StockMovementReportData }) {
  const { totals, movements } = data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Total Movements
          </span>
          <div className="flex items-center gap-2">
            <ArrowRight className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.movementsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Total Weight Moved
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatWeight(totals.totalKgMoved)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Equivalent Bags Moved
          </span>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#C8943D]">{totals.totalBagsMoved}</span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">Stock Movement Audit Ledger</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Chronological immutable ledger of godown transfers, procurement intakes, milling runs, and sales dispatches
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {movements.length} Entries
          </span>
        </div>

        {movements.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">No stock movement records found for the selected period.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">Date</th>
                  <th className="p-3">State</th>
                  <th className="p-3">Variety &amp; Grade</th>
                  <th className="p-3 text-right">Quantity (KG)</th>
                  <th className="p-3 text-right">Eq. Bags</th>
                  <th className="p-3">From Location</th>
                  <th className="p-3">To Location</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Reason / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {new Date(m.movementDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-3 font-semibold text-[#283128]">{m.status}</td>
                    <td className="p-3 text-[#65705F]">
                      <span className="font-semibold text-[#3F6B3A]">{m.variety}</span>
                      {(m.quality || m.sizeGrade) && (
                        <span className="block text-[11px] text-[#65705F]">
                          {[m.quality, m.sizeGrade].filter(Boolean).join(' / ')}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatWeight(m.quantityKg)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#C8943D]">{m.equivalentBags}</td>
                    <td className="p-3 text-[#65705F]">{m.sourceLocationName || 'External Intake'}</td>
                    <td className="p-3 text-[#65705F]">{m.destinationLocationName || 'External Dispatch'}</td>
                    <td className="p-3 text-[#65705F]">{m.userName || '—'}</td>
                    <td className="p-3 text-[#65705F] max-w-xs truncate">{m.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// 4. STOCK TRACEABILITY VIEW
export function StockTraceabilityView({ data }: { data: AllStockTraceabilitySummary }) {
  const { stats, lots } = data
  const compliancePercentage = stats.totalLots > 0 ? Math.round((stats.fullyTraceableCount / stats.totalLots) * 100) : 100

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Lots Audited
          </span>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{stats.totalLots}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Fully Traceable Lots
          </span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#3F6B3A]">{stats.fullyTraceableCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Untraceable / Traceability Gaps
          </span>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-[#8A5A32]" />
            <span className="text-xl sm:text-2xl font-black text-[#8A5A32]">{stats.gapsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Traceability Compliance
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#C8943D]">{compliancePercentage}%</span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">End-to-End Stock Traceability Audit Register</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Audits lineage from source purchase/milling through storage lots and movements
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {lots.length} Lots
          </span>
        </div>

        {lots.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">No stock lot traceability records found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">Stock ID &amp; Location</th>
                  <th className="p-3">State &amp; Variety</th>
                  <th className="p-3 text-right">Actual Weight</th>
                  <th className="p-3">Origin Type</th>
                  <th className="p-3">Origin Reference</th>
                  <th className="p-3">Supplier / Mill Party</th>
                  <th className="p-3">Health Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {lots.map((lot) => (
                  <tr key={lot.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">
                      <div>{lot.storageLocationName}</div>
                      <span className="font-mono text-[10px] text-[#65705F]">{lot.id}</span>
                    </td>
                    <td className="p-3">
                      <span className="font-bold text-[#3F6B3A]">{lot.variety}</span>
                      <span className="block text-[11px] text-[#65705F]">
                        {lot.status} {lot.quality && `• ${lot.quality}`} {lot.sizeGrade && `• ${lot.sizeGrade}`}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      <div>{formatWeight(lot.quantityKg)}</div>
                      <span className="text-[11px] text-[#C8943D] font-medium">{lot.equivalentBags} bags</span>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {lot.originType}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[#283128]">
                      {lot.originReference || 'N/A'}
                    </td>
                    <td className="p-3 text-[11px] text-[#65705F]">
                      {lot.originSupplierOrMill || '—'}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          lot.health === 'FULLY_TRACEABLE'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C2DEC0]'
                            : lot.health === 'PARTIALLY_TRACEABLE'
                            ? 'bg-[#FFF8E7] text-[#C8943D] border border-[#F3DFB0]'
                            : 'bg-[#FDF2F2] text-[#B94A4A] border border-[#F5C2C2]'
                        }`}
                      >
                        {lot.healthLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// 5. UNSOLD STOCK VALUATION VIEW
export function UnsoldStockValuationView({ data }: { data: UnsoldStockValuationReportData }) {
  const { totals, items } = data

  return (
    <div className="space-y-6">
      {/* Explicit Market Valuation Notice */}
      <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-2xl p-4 sm:p-5 text-[#8A5A32] flex items-start gap-3 shadow-xs">
        <Info className="w-5 h-5 text-[#C8943D] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm space-y-1">
          <p className="font-bold text-[#283128]">
            Estimated Market Value Disclaimer (Not Realized Cash Profit)
          </p>
          <p className="text-[#65705F] leading-relaxed">
            Per confirmed business rules, unsold stock is valued using current admin-entered market price ranges for the specific groundnut variety, quality, and size grade. <strong>This estimated valuation is strictly not recognized as realized revenue or realized profit</strong> until the stock is actually processed, invoiced, and sold.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Total Lots
          </span>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.totalLotsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Priced Lots
          </span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#3F6B3A]">{totals.valuedLotsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Unpriced Lots
          </span>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-[#8A5A32]" />
            <span className="text-xl sm:text-2xl font-black text-[#8A5A32]">{totals.unvaluedLotsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Total Actual Weight
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatWeight(totals.totalKg)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Min Est. Valuation
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              {totals.totalMinValuation > 0 ? formatCurrency(totals.totalMinValuation) : '—'}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Max Est. Valuation
          </span>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#C8943D]" />
            <span className="text-lg sm:text-xl font-black text-[#C8943D]">
              {totals.totalMaxValuation > 0 ? formatCurrency(totals.totalMaxValuation) : '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">Unsold Stock Market Valuation Register</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Market price based valuation for all active unsold lots across raw pods, processed kernels, and husk
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {items.length} Lots
          </span>
        </div>

        {items.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">No unsold stock lots currently in godown.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">Godown / Location</th>
                  <th className="p-3">State</th>
                  <th className="p-3">Variety</th>
                  <th className="p-3">Quality &amp; Size</th>
                  <th className="p-3 text-right">Actual KG</th>
                  <th className="p-3 text-right">Ref Bags</th>
                  <th className="p-3 text-right">Market Price Range</th>
                  <th className="p-3 text-right">Min Est. Value</th>
                  <th className="p-3 text-right">Max Est. Value</th>
                  <th className="p-3 text-center">Price Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {items.map((item) => (
                  <tr key={item.stockId} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">{item.storageLocationName}</td>
                    <td className="p-3 font-semibold text-[#65705F]">{item.status}</td>
                    <td className="p-3 font-bold text-[#3F6B3A]">{item.variety}</td>
                    <td className="p-3 text-[#65705F]">
                      {[item.quality, item.sizeGrade].filter(Boolean).join(' / ') || 'Standard'}
                    </td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatWeight(item.quantityKg)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#C8943D]">{item.equivalentBags}</td>
                    <td className="p-3 text-right text-[#65705F]">
                      {item.minPricePerBag !== null && item.maxPricePerBag !== null ? (
                        <span>
                          ₹{item.minPricePerBag} - ₹{item.maxPricePerBag} / bag
                        </span>
                      ) : (
                        <span className="italic text-[11px] text-[#8A5A32]">Market price unavailable</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#3F6B3A] whitespace-nowrap">
                      {item.minValuation !== null ? formatCurrency(item.minValuation) : '—'}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#C8943D] whitespace-nowrap">
                      {item.maxValuation !== null ? formatCurrency(item.maxValuation) : '—'}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          item.priceStatus === 'PRICED'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                            : 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                        }`}
                      >
                        {item.priceStatus === 'PRICED' ? 'Active Price' : 'Unpriced'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
