'use client'

import { useActionState } from 'react'
import { updateReferenceBagWeightsAction, SettingsActionState } from '@/modules/settings/actions'
import { CheckCircle2, AlertCircle, Save } from 'lucide-react'

export function ReferenceWeightsForm({
  initialRawWeight,
  initialProcessedWeight,
}: {
  initialRawWeight: number
  initialProcessedWeight: number
}) {
  const [state, formAction, isPending] = useActionState<SettingsActionState | null, FormData>(
    updateReferenceBagWeightsAction,
    null
  )

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state?.success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-700 font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Settlement reference bag weights updated successfully!</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Raw Reference Weight */}
        <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <label htmlFor="rawBagWeightKg" className="text-sm font-bold text-[#283128] block">
                Raw Pod Settlement Reference Bag
              </label>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC]">
                RAW / PROCUREMENT
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5 max-w-md">
              Settlement unit for purchases from farmers & raw pod inventory (<code className="text-[#3F6B3A] font-bold">weight ÷ reference kg</code>).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              id="rawBagWeightKg"
              name="rawBagWeightKg"
              type="number"
              step="0.01"
              min="1"
              defaultValue={initialRawWeight}
              className="w-24 px-3 py-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] text-center font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6B3A]"
              required
            />
            <span className="text-xs text-[#65705F] font-semibold">kg / bag</span>
          </div>
        </div>

        {/* Processed Reference Weight */}
        <div className="bg-[#EBF2E8]/40 p-4 rounded-xl border border-[#C6DCC3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <label htmlFor="processedBagWeightKg" className="text-sm font-bold text-[#283128] block">
                Processed Groundnut Reference Bag
              </label>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                PROCESSED / TRADING
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5 max-w-md">
              Standard unit for milling output grades, kernels in storage & customer sales (<code className="text-[#3F6B3A] font-bold">weight ÷ reference kg</code>).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              id="processedBagWeightKg"
              name="processedBagWeightKg"
              type="number"
              step="0.01"
              min="1"
              defaultValue={initialProcessedWeight}
              className="w-24 px-3 py-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] text-center font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6B3A]"
              required
            />
            <span className="text-xs text-[#65705F] font-semibold">kg / bag</span>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3F6B3A] text-white font-bold text-sm hover:bg-[#2F562C] transition-colors shadow-xs disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isPending ? 'Saving...' : 'Save Bag Weight Settings'}</span>
        </button>
      </div>
    </form>
  )
}
