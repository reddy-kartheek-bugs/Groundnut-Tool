import { MapPin, Truck, Users, Scale, Package, DollarSign } from 'lucide-react'
import { formatCurrency, formatWeight } from '@/lib/utils'
import { VillageProcurementReportData } from '@/modules/reporting/types'

type TranslationFn = (key: string, values?: Record<string, string | number>) => string

interface VillageReportViewProps {
  data: VillageProcurementReportData
  dateLocale?: string
  t?: TranslationFn
}

export function VillageReportView({ data, t }: VillageReportViewProps) {
  const tr = (k: string, fallback: string) => (t ? t(k) : fallback)
  const { totals, villages } = data

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.villagesSourced', 'Villages Sourced')}
          </span>
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.villagesCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.totalActualWeight', 'Total Actual Weight')}
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatWeight(totals.totalWeightKg)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.refBags43kg', 'Ref Bags (43kg)')}
          </span>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#C8943D]">{totals.totalReferenceBags}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.totalPurchaseValue', 'Total Purchase Value')}
          </span>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#283128]" />
            <span className="text-lg sm:text-xl font-black text-[#283128]">
              {formatCurrency(totals.totalPurchaseValue)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{tr('reports.villageProcurementRegisterTitle', 'Village Procurement Intelligence Register')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {tr('reports.villageProcurementRegisterSubtitle', 'Aggregated procurement volume, trip density, cracking yields, and operating costs across sourcing villages')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {villages.length} {tr('reports.villagesBadge', 'Villages')}
          </span>
        </div>

        {villages.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{tr('reports.noVillageRecordsFound', 'No village procurement records found for the selected period.')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{tr('reports.thVillageName', 'Village Name')}</th>
                  <th className="p-3 text-center">{tr('reports.thTripsCount', 'Trips')}</th>
                  <th className="p-3 text-center">{tr('reports.farmersSuppliers', 'Farmers / Suppliers')}</th>
                  <th className="p-3 text-center">{tr('reports.thPurchasesCount', 'Purchases')}</th>
                  <th className="p-3 text-right">{tr('reports.thActualKg', 'Actual KG')}</th>
                  <th className="p-3 text-right">{tr('reports.refBags43kg', 'Ref Bags (43kg)')}</th>
                  <th className="p-3 text-right">{tr('reports.totalPurchaseValue', 'Total Purchase Value')}</th>
                  <th className="p-3 text-right">{tr('reports.avgRatePerBag43kg', 'Avg Rate/Bag (43kg)')}</th>
                  <th className="p-3 text-right">{tr('reports.crackingYield', 'Cracking Yield')}</th>
                  <th className="p-3 text-right">{tr('reports.tripOperatingCost', 'Trip Operating Cost')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {villages.map((v) => (
                  <tr key={v.village} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-bold text-[#283128]">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#C8943D] shrink-0" />
                        <span>{v.village || tr('reports.unknownOrigin', 'Unknown / Not recorded')}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#65705F]">
                        <Truck className="w-3 h-3 text-[#3F6B3A]" />
                        {v.tripsCount}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#65705F]">
                        <Users className="w-3 h-3 text-[#3F6B3A]" />
                        {v.suppliersCount}
                      </span>
                    </td>
                    <td className="p-3 text-center font-bold text-[#283128]">{v.purchasesCount}</td>
                    <td className="p-3 text-right font-semibold text-[#283128] whitespace-nowrap">
                      {formatWeight(v.totalWeightKg)}
                    </td>
                    <td className="p-3 text-right text-[#65705F] font-bold">{v.totalReferenceBags}</td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatCurrency(v.totalPurchaseValue)}
                    </td>
                    <td className="p-3 text-right text-[#65705F] whitespace-nowrap">
                      {v.averageRatePerBag > 0 ? formatCurrency(v.averageRatePerBag) : '—'}
                    </td>
                    <td className="p-3 text-right">
                      {v.averageSampleKernelPercentage !== null ? (
                        <span className="font-bold text-[#3F6B3A] bg-[#EBF2E8] px-2 py-0.5 rounded text-[11px]">
                          {v.averageSampleKernelPercentage.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[#65705F]">—</span>
                      )}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#8A5A32] whitespace-nowrap">
                      {v.totalTripOperatingCost > 0 ? formatCurrency(v.totalTripOperatingCost) : '₹0'}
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
