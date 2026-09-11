import { Tag } from 'lucide-react'

export default function SalesPage() {
  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-[#EBF2E8] border border-[#C6DCC3] text-[#3F6B3A] flex items-center justify-center mx-auto">
        <Tag className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-bold text-[#283128]">B2B Sales & Orders</h1>
      <p className="text-sm text-[#65705F]">
        Graded kernel sales, customer credit billing, installment payments, and digital pattis will be activated in <span className="text-[#3F6B3A] font-bold">Phase 4</span>.
      </p>
      <div className="pt-4 border-t border-[#DDD8C9] text-xs text-[#65705F]">
        Build order sequence: Phase 1 → Phase 2 → Phase 3 → Phase 4 (Sales)
      </div>
    </div>
  )
}
