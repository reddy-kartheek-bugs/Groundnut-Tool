import { Scale, Package, Layers } from 'lucide-react'
import { formatWeight } from '@/lib/utils'
import { ProcessingOutputReportData } from '@/modules/reporting/types'

type TranslationFn = (key: string, values?: Record<string, string | number>) => string

interface ProcessingOutputViewProps {
  data: ProcessingOutputReportData
  dateLocale?: string
  t?: TranslationFn
}

export function ProcessingOutputView({ data, dateLocale = 'en-IN', t }: ProcessingOutputViewProps) {
  const tr = (k: string, fallback: string) => (t ? t(k) : fallback)
  const { totals, outputs } = data

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.totalOutputLots', 'Total Output Lots')}
          </span>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.outputsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.cleanedKernelsKg', 'Cleaned Kernels (KG)')}
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatWeight(totals.totalKernelKg)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.huskByProductKg', 'Husk By-Product (KG)')}
          </span>
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#8A5A32]" />
            <span className="text-xl sm:text-2xl font-black text-[#8A5A32]">
              {formatWeight(totals.totalHuskKg)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {tr('reports.totalRefBags50kg', 'Total Ref Bags (50kg)')}
          </span>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C8943D]" />
            <span className="text-xl sm:text-2xl font-black text-[#C8943D]">{totals.totalBags}</span>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{tr('reports.processingOutputRegisterTitle', 'Processing Output & Grading Breakdown Register')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {tr('reports.processingOutputRegisterSubtitle', 'Multi-output milling results tracked across independent quality and size dimensions')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {outputs.length} {tr('reports.outputsBadge', 'Outputs')}
          </span>
        </div>

        {outputs.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{tr('reports.noProcessingOutputs', 'No processing outputs match the current criteria.')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{tr('reports.thOutputDate', 'Output Date')}</th>
                  <th className="p-3">{tr('reports.thMillingRun', 'Milling Run')}</th>
                  <th className="p-3">{tr('reports.thFacility', 'Facility')}</th>
                  <th className="p-3">{tr('reports.thOutputType', 'Type')}</th>
                  <th className="p-3">{tr('reports.thVariety', 'Variety')}</th>
                  <th className="p-3">{tr('reports.thQuality', 'Quality')}</th>
                  <th className="p-3">{tr('reports.sizeGrade', 'Size Grade')}</th>
                  <th className="p-3 text-right">{tr('reports.thActualKg', 'Actual Weight (KG)')}</th>
                  <th className="p-3 text-right">{tr('reports.refBags50kg', 'Ref Bags (50kg)')}</th>
                  <th className="p-3">{tr('reports.sourcePurchaseLineage', 'Source Purchase Lineage')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {outputs.map((out) => (
                  <tr key={out.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {new Date(out.outputDate).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-3 font-mono font-bold text-[#283128]">{out.processingNumber}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {out.millType}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          out.outputType === 'KERNEL'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                            : 'bg-[#F7F4EA] text-[#8A5A32] border-[#DDD8C9]'
                        }`}
                      >
                        {out.outputType}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-[#3F6B3A]">{out.variety}</td>
                    <td className="p-3 font-medium text-[#283128]">{out.quality || tr('reports.standard', 'Standard')}</td>
                    <td className="p-3 font-medium text-[#283128]">{out.sizeGrade || tr('reports.standard', 'Standard')}</td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatWeight(out.quantityKg)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#C8943D]">{out.equivalentBags}</td>
                    <td className="p-3 text-[#65705F]">
                      {out.sourcePurchaseNumber ? (
                        <div>
                          <span className="font-mono font-semibold text-[#283128]">{out.sourcePurchaseNumber}</span>
                          {out.sourceSupplierName && (
                            <span className="text-[10px] text-[#65705F] block">({out.sourceSupplierName})</span>
                          )}
                        </div>
                      ) : (
                        <span className="italic text-[#8A5A32]">{tr('reports.traceabilityUnavailable', 'Traceability unavailable')}</span>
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
