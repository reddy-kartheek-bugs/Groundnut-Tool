import { HardHat } from 'lucide-react'

export default function WorkersPage() {
  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#C8943D] flex items-center justify-center mx-auto">
        <HardHat className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-bold text-[#283128]">Workforce & Labor Expenses</h1>
      <p className="text-sm text-[#65705F]">
        Daily/monthly worker attendance, labor payments for handpicking & loading, and mill expenses activate in <span className="text-[#3F6B3A] font-bold">Phase 5</span>.
      </p>
      <div className="pt-4 border-t border-[#DDD8C9] text-xs text-[#65705F]">
        Build order sequence: Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 (Workforce)
      </div>
    </div>
  )
}
