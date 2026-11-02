'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Truck, ChevronRight, Link as LinkIcon, Unlink, Loader2, X, Plus } from 'lucide-react'
import { linkPurchaseToTripAction } from '@/modules/procurement/actions'
import { useTranslation } from '@/lib/i18n/context'

interface TripOption {
  id: string
  tripNumber: string
  village: string
  tripDate: Date | string
}

interface PurchaseTripCardProps {
  purchaseId: string
  purchaseNumber: string
  currentTrip: {
    id: string
    tripNumber: string
    village: string
    vehicle?: string | null
    driver?: string | null
  } | null
  availableTrips: TripOption[]
}

export function PurchaseTripCard({
  purchaseId,
  purchaseNumber,
  currentTrip,
  availableTrips,
}: PurchaseTripCardProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedTripId, setSelectedTripId] = useState(currentTrip?.id || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedTripId) {
      setError(isTe ? 'దయచేసి సేకరణ ట్రిప్పును ఎంచుకోండి.' : 'Please select a procurement trip.')
      return
    }

    setLoading(true)
    setError(null)

    const res = await linkPurchaseToTripAction(purchaseId, selectedTripId)
    setLoading(false)

    if (res.success) {
      setIsModalOpen(false)
      router.refresh()
    } else {
      setError(res.error || (isTe ? 'ట్రిప్పును జతచేయడంలో విఫలమైంది.' : 'Failed to update procurement trip link.'))
    }
  }

  async function handleUnlink() {
    const confirmMsg = t('purchases.detachFromTripConfirm', {
      number: purchaseNumber,
      trip: currentTrip?.tripNumber || '',
    })

    if (!confirm(confirmMsg)) {
      return
    }

    setLoading(true)
    const res = await linkPurchaseToTripAction(purchaseId, null)
    setLoading(false)

    if (res.success) {
      router.refresh()
    } else {
      alert(res.error || (isTe ? 'ట్రిప్పు నుండి వేరుచేయడం విఫలమైంది.' : 'Failed to detach purchase from trip.'))
    }
  }

  return (
    <>
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A] shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider block">
                {t('purchases.procurementTripLogistics')}
              </span>
              {currentTrip ? (
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono font-bold text-[#3F6B3A] text-sm sm:text-base">
                    {currentTrip.tripNumber}
                  </span>
                  <span className="text-xs text-[#283128] font-semibold">
                    • {t('procurement.villageOrigin')}: {currentTrip.village}
                  </span>
                  {(currentTrip.vehicle || currentTrip.driver) && (
                    <span className="hidden md:inline text-xs text-[#65705F]">
                      ({[currentTrip.vehicle, currentTrip.driver].filter(Boolean).join(' • ')})
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#65705F] mt-0.5 font-medium">
                  {t('purchases.notLinkedToAnyTrip')}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {currentTrip ? (
              <>
                <Link
                  href={`/purchases/trips/${currentTrip.id}`}
                  className="px-3 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1 shadow-xs"
                >
                  <span>{t('purchases.viewTripBtn')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="px-2.5 py-1.5 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  title={t('purchases.changeTripBtn')}
                >
                  {t('purchases.changeTripBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleUnlink}
                  disabled={loading}
                  className="p-1.5 text-[#65705F] hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded-xl transition-colors cursor-pointer"
                  title="Detach from trip"
                >
                  <Unlink className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="px-3 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>{t('purchases.assignToTripBtn')}</span>
                </button>
                <Link
                  href="/purchases/trips"
                  className="px-3 py-1.5 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#3F6B3A]" />
                  <span>{t('purchases.newTripBtn')}</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#3F6B3A]" />
                <div>
                  <h3 className="font-bold text-[#283128] text-base">
                    {currentTrip ? t('purchases.reassignTripTitle') : t('purchases.assignTripTitle')}
                  </h3>
                  <p className="text-[11px] text-[#65705F]">
                    {t('purchases.forPurchaseRef', { number: purchaseNumber })}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-[#65705F] hover:text-[#283128] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {error}
              </div>
            )}

            {availableTrips.length === 0 ? (
              <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2 text-xs">
                <p className="font-bold text-[#283128]">{t('purchases.noProcurementTripsAvailable')}</p>
                <p className="text-[#65705F]">
                  {t('purchases.createTripFirstDesc')}
                </p>
                <div className="pt-2">
                  <Link
                    href="/purchases/trips"
                    className="px-4 py-2 bg-[#3F6B3A] text-white font-bold rounded-xl text-xs hover:bg-[#2F562C] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('purchases.createNewTripBtn')}</span>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAssign} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('purchases.selectTripLabel')}
                  </label>
                  <select
                    value={selectedTripId}
                    onChange={(e) => setSelectedTripId(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  >
                    <option value="">{t('purchases.chooseTripPlaceholder')}</option>
                    {availableTrips.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.tripNumber} • {tr.village} (
                        {new Date(tr.tripDate).toLocaleDateString(isTe ? 'te-IN' : 'en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                        )
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDD8C9]">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !selectedTripId}
                    className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{t('purchases.linkToTripAction')}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
