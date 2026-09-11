import { CalendarCheck } from 'lucide-react'

export default function TasksPage() {
  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-[#EBF2E8] border border-[#C6DCC3] text-[#3F6B3A] flex items-center justify-center mx-auto">
        <CalendarCheck className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-bold text-[#283128]">Tasks & Payment Follow-ups</h1>
      <p className="text-sm text-[#65705F]">
        Automated task generation for unpaid sales/purchases, task calendar, and payment reminders activate in <span className="text-[#3F6B3A] font-bold">Phase 6</span>.
      </p>
      <div className="pt-4 border-t border-[#DDD8C9] text-xs text-[#65705F]">
        Build order sequence: Phase 1 → ... → Phase 6 (Tasks & Calendar)
      </div>
    </div>
  )
}
