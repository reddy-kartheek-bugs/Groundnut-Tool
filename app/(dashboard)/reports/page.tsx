import { BarChart3 } from 'lucide-react'

export default function ReportsPage() {
  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#C8943D] flex items-center justify-center mx-auto">
        <BarChart3 className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-bold text-[#283128]">Business Reports & Profit Aggregation</h1>
      <p className="text-sm text-[#65705F]">
        Purchases, sales, processing yield analysis, and financial profit summary reports activate in <span className="text-[#3F6B3A] font-bold">Phase 7</span>.
      </p>
      <div className="pt-4 border-t border-[#DDD8C9] text-xs text-[#65705F]">
        Build order sequence: Phase 1 → ... → Phase 7 (Reports)
      </div>
    </div>
  )
}
