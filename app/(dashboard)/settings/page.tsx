import { Settings, Scale } from 'lucide-react'

export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-[#3F6B3A]" />
          <span>System Settings</span>
        </h1>
        <p className="text-sm text-[#65705F] mt-1">Configure business defaults and system parameters</p>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
        <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9] flex items-center gap-2">
          <Scale className="w-4 h-4 text-[#3F6B3A]" />
          <span>Weight & Bag Settlement Parameters</span>
        </h2>

        <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label className="text-sm font-bold text-[#283128] block">Reference Bag Weight</label>
            <p className="text-xs text-[#65705F] mt-0.5 max-w-md">
              Used to derive equivalent bag count (<code className="text-[#3F6B3A] font-bold">total_weight_kg ÷ reference_bag_weight_kg</code>). Default is 43 kg.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="number"
              disabled
              defaultValue={43}
              className="w-20 px-3 py-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] text-center font-bold text-sm"
            />
            <span className="text-xs text-[#65705F] font-semibold">kg / bag</span>
          </div>
        </div>

        <p className="text-xs text-[#65705F] italic">
          {/* TODO: confirm with owner — see PRD.md Section 12 for configurable settings persistence. */}
          Note: Reference bag weight is currently fixed at 43 kg settlement standard. Future phases will support user overrides per season.
        </p>
      </div>
    </div>
  )
}
