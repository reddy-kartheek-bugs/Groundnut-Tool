'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Truck, Plus, X, Loader2 } from 'lucide-react'
import { createProcurementTripAction } from '@/modules/procurement/actions'
import { useTranslation } from '@/lib/i18n/context'

export function NewTripModal() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const res = await createProcurementTripAction(null, formData)
    setLoading(false)

    if (res.success && res.tripId) {
      setIsOpen(false)
      router.push(`/purchases/trips/${res.tripId}`)
      router.refresh()
    } else {
      setError(res.error || 'Failed to create procurement trip')
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>{t('procurement.newTrip')}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#3F6B3A]" />
                <h3 className="font-bold text-[#283128] text-base">{t('procurement.planProcurementTrip')}</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-[#65705F] hover:text-[#283128] rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                  {t('procurement.tripDate')} *
                </label>
                <input
                  type="date"
                  name="tripDate"
                  required
                  defaultValue={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                  {t('procurement.destinationVillageMandi')}
                </label>
                <input
                  type="text"
                  name="village"
                  required
                  placeholder={t('procurement.destinationVillagePlaceholder')}
                  className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.vehicleNoOptional')}
                  </label>
                  <input
                    type="text"
                    name="vehicle"
                    placeholder={t('procurement.vehiclePlaceholder')}
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.driverOptional')}
                  </label>
                  <input
                    type="text"
                    name="driver"
                    placeholder={t('procurement.driverPlaceholder')}
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-2">
                <span className="font-extrabold text-[#65705F] uppercase text-[10px] block">
                  {t('procurement.vehicleInclusionsTitle')}
                </span>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-[#283128]">
                  <input
                    type="checkbox"
                    name="fuelIncluded"
                    className="rounded border-[#DDD8C9] text-[#3F6B3A] focus:ring-[#3F6B3A] w-4 h-4"
                  />
                  <span>{t('procurement.vehicleIncludesFuel')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-[#283128]">
                  <input
                    type="checkbox"
                    name="driverIncluded"
                    className="rounded border-[#DDD8C9] text-[#3F6B3A] focus:ring-[#3F6B3A] w-4 h-4"
                  />
                  <span>{t('procurement.vehicleIncludesDriver')}</span>
                </label>
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                  {t('procurement.tripNotesLabel')}
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder={t('procurement.tripNotesPlanningPlaceholder')}
                  className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] text-xs font-bold rounded-xl transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('procurement.createTripBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
