import { Settings, Scale, Database, ShieldCheck } from 'lucide-react'

export default function SettingsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-amber-400" />
          <span>System Settings</span>
        </h1>
        <p className="text-sm text-slate-400 mt-1">Configure business defaults and system parameters</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider pb-3 border-b border-slate-800 flex items-center gap-2">
          <Scale className="w-4 h-4 text-amber-400" />
          <span>Weight & Bag Settlement Parameters</span>
        </h2>

        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <label className="text-sm font-bold text-slate-100 block">Reference Bag Weight</label>
            <p className="text-xs text-slate-400 mt-0.5 max-w-md">
              Used to derive equivalent bag count (<code className="text-amber-400">total_weight_kg ÷ reference_bag_weight_kg</code>). Default is 43 kg.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="number"
              disabled
              defaultValue={43}
              className="w-20 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 text-center font-bold text-sm"
            />
            <span className="text-xs text-slate-400 font-semibold">kg / bag</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 italic">
          // TODO: confirm with owner — see PRD.md Section 12 for configurable settings persistence.
        </p>
      </div>
    </div>
  )
}
