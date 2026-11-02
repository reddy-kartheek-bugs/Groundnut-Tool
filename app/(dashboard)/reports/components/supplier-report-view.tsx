import { Users, Scale, Package, DollarSign, AlertCircle, Phone, MapPin, FlaskConical } from 'lucide-react'
import { formatCurrency, formatWeight } from '@/lib/utils'
import { SupplierReportData } from '@/modules/reporting/types'

type TranslationFn = (key: string, values?: Record<string, string | number>) => string

interface SupplierReportViewProps {
  data: SupplierReportData
  dateLocale?: string
  t?: TranslationFn
}

export function SupplierReportView({ data, t }: SupplierReportViewProps) {
  const tr = (k: string, fallback: string) => (t ? t(k) : fallback)
  const { totals, suppliers } = data

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.suppliersSourced', 'Suppliers Sourced')}
          </span>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.suppliersCount}</span>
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
            {tr('reports.purchaseValue', 'Purchase Value')}
          </span>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#283128]" />
            <span className="text-lg sm:text-xl font-black text-[#283128]">
              {formatCurrency(totals.totalAmount)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.thSettledAmount', 'Total Paid')}
          </span>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              {formatCurrency(totals.amountPaid)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.outstandingDue', 'Outstanding Due')}
          </span>
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-5 h-5 ${totals.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`} />
            <span className={`text-lg sm:text-xl font-black ${totals.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
              {formatCurrency(totals.amountDue)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{tr('reports.supplierProcurementRegisterTitle', 'Supplier & Farmer Procurement Register')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {tr('reports.supplierProcurementRegisterSubtitle', 'Aggregated procurement volume, cracking yield intelligence, and payable balances per supplier')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {suppliers.length} {tr('reports.recordsBadge', 'Records')}
          </span>
        </div>

        {suppliers.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{tr('reports.noSupplierRecordsFound', 'No supplier procurement records match the current filters.')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{tr('reports.thSupplierName', 'Supplier Name')}</th>
                  <th className="p-3">{tr('reports.villageOrigin', 'Village / Origin')}</th>
                  <th className="p-3">{tr('reports.thChannel', 'Channel')}</th>
                  <th className="p-3 text-center">{tr('reports.thPurchasesCount', 'Purchases')}</th>
                  <th className="p-3 text-right">{tr('reports.thActualKg', 'Actual KG')}</th>
                  <th className="p-3 text-right">{tr('reports.refBags43kg', 'Ref Bags (43kg)')}</th>
                  <th className="p-3 text-right">{tr('reports.thIncurredAmount', 'Total Amount')}</th>
                  <th className="p-3 text-right">{tr('reports.thSettledAmount', 'Amount Paid')}</th>
                  <th className="p-3 text-right">{tr('reports.outstandingDue', 'Outstanding Due')}</th>
                  <th className="p-3 text-right">{tr('reports.avgRatePerBag43kg', 'Avg Rate/Bag (43kg)')}</th>
                  <th className="p-3 text-right">{tr('reports.sampleYield100g', '100g Sample Yield')}</th>
                  <th className="p-3 text-center">{tr('reports.testsConducted', 'Tests Conducted')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {suppliers.map((s) => (
                  <tr key={s.supplierId} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">
                      <div>{s.supplierName}</div>
                      {s.phone && (
                        <div className="text-[11px] text-[#65705F] flex items-center gap-1 mt-0.5 font-normal">
                          <Phone className="w-3 h-3 text-[#3F6B3A]" />
                          <span>{s.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-[#65705F]">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#C8943D]" />
                        <span>{s.village || tr('reports.unknownOrigin', 'Unknown / Not recorded')}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {s.contactType}
                      </span>
                    </td>
                    <td className="p-3 text-center font-bold text-[#283128]">{s.purchasesCount}</td>
                    <td className="p-3 text-right font-semibold text-[#283128] whitespace-nowrap">
                      {formatWeight(s.totalWeightKg)}
                    </td>
                    <td className="p-3 text-right text-[#65705F] font-bold">{s.totalReferenceBags}</td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatCurrency(s.totalAmount)}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#3F6B3A] whitespace-nowrap">
                      {formatCurrency(s.amountPaid)}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <span className={`font-bold ${s.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
                        {formatCurrency(s.amountDue)}
                      </span>
                    </td>
                    <td className="p-3 text-right text-[#65705F] whitespace-nowrap">
                      {s.averageRatePerBag > 0 ? formatCurrency(s.averageRatePerBag) : '—'}
                    </td>
                    <td className="p-3 text-right">
                      {s.averageKernelPercentage !== null ? (
                        <span className="font-bold text-[#3F6B3A] bg-[#EBF2E8] px-2 py-0.5 rounded text-[11px]">
                          {s.averageKernelPercentage.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[#65705F]">—</span>
                      )}
                    </td>
                    <td className="p-3 text-center text-[#65705F]">
                      {s.sampleTestedCount > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#3F6B3A]">
                          <FlaskConical className="w-3 h-3 text-[#3F6B3A]" />
                          {s.sampleTestedCount}
                        </span>
                      ) : (
                        <span>0</span>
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
