import { Cog, Scale, Package, Layers } from 'lucide-react'
import { formatWeight } from '@/lib/utils'
import { ProcessingOutputReportData } from '@/modules/reporting/types'

interface ProcessingOutputViewProps {
  data: ProcessingOutputReportData
  dateLocale: string
}

export function ProcessingOutputView({ data }: ProcessingOutputViewProps) {
  const { totals, outputs } = data

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Total Output Lots
          </span>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.outputsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            Cleaned Kernels (KG)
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
            Husk By-Product (KG)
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
            Total Ref Bags (50kg)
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
            <h2 className="text-base font-bold text-[#283128]">Processing Output &amp; Grading Breakdown Register</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Multi-output milling results tracked across independent quality and size dimensions
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {outputs.length} Outputs
          </span>
        </div>

        {outputs.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">No processing outputs match the current criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">Output Date</th>
                  <th className="p-3">Milling Run</th>
                  <th className="p-3">Facility</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Variety</th>
                  <th className="p-3">Quality</th>
                  <th className="p-3">Size Grade</th>
                  <th className="p-3 text-right">Actual Weight (KG)</th>
                  <th className="p-3 text-right">Ref Bags (50kg)</th>
                  <th className="p-3">Source Purchase Lineage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {outputs.map((out) => (
                  <tr key={out.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {new Date(out.outputDate).toLocaleDateString('en-IN', {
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
                    <td className="p-3 font-medium text-[#283128]">{out.quality || 'Standard'}</td>
                    <td className="p-3 font-medium text-[#283128]">{out.sizeGrade || 'Standard'}</td>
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
                        <span className="italic text-[#8A5A32]">Traceability unavailable</span>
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
