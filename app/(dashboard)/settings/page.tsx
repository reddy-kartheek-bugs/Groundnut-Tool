import { Settings, Scale } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getReferenceBagWeights } from '@/modules/settings/queries'
import { ReferenceWeightsForm } from './reference-weights-form'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  await requireAdmin()
  const { rawBagWeightKg, processedBagWeightKg } = await getReferenceBagWeights()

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

        <ReferenceWeightsForm
          initialRawWeight={rawBagWeightKg}
          initialProcessedWeight={processedBagWeightKg}
        />

        <p className="text-xs text-[#65705F] italic pt-2 border-t border-[#DDD8C9]/60">
          Note: Actual physical kilograms are always the authoritative source of truth. Equivalent bag settlement weights configure the bag division factors (<code className="text-[#3F6B3A] font-bold">weight ÷ reference kg</code>) for procurement and sales accounting.
        </p>
      </div>
    </div>
  )
}
