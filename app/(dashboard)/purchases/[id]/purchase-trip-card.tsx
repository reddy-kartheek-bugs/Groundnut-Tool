'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Truck, ChevronRight, Link as LinkIcon, Unlink, Loader2, X, Plus } from 'lucide-react'
import { linkPurchaseToTripAction } from '@/modules/procurement/actions'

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
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedTripId, setSelectedTripId] = useState(currentTrip?.id || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedTripId) {
      setError('Please select a procurement trip.')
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
      setError(res.error || 'Failed to update procurement trip link.')
    }
  }

  async function handleUnlink() {
    if (!confirm(`Are you sure you want to detach this purchase (${purchaseNumber}) from ${currentTrip?.tripNumber}?`)) {
      return
    }

    setLoading(true)
    const res = await linkPurchaseToTripAction(purchaseId, null)
    setLoading(false)

    if (res.success) {
      router.refresh()
    } else {
      alert(res.error || 'Failed to detach purchase from trip.')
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
                Procurement Trip Logistics
              </span>
              {currentTrip ? (
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono font-bold text-[#3F6B3A] text-sm sm:text-base">
                    {currentTrip.tripNumber}
                  </span>
                  <span className="text-xs text-[#283128] font-semibold">
                    • Village: {currentTrip.village}
                  </span>
                  {(currentTrip.vehicle || currentTrip.driver) && (
                    <span className="hidden md:inline text-xs text-[#65705F]">
                      ({[currentTrip.vehicle, currentTrip.driver].filter(Boolean).join(' • ')})
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#65705F] mt-0.5 font-medium">
                  Not linked to any multi-farmer procurement trip.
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
                  <span>View Trip</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="px-2.5 py-1.5 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  title="Change Trip"
                >
                  Change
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
                  <span>Assign to Trip</span>
                </button>
                <Link
                  href="/purchases/trips/new"
                  className="px-3 py-1.5 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#3F6B3A]" />
                  <span>New Trip</span>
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
                    {currentTrip ? 'Reassign Procurement Trip' : 'Assign to Procurement Trip'}
                  </h3>
                  <p className="text-[11px] text-[#65705F]">For Purchase {purchaseNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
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

            {availableTrips.length === 0 ? (
              <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2 text-xs">
                <p className="font-bold text-[#283128]">No procurement trips available</p>
                <p className="text-[#65705F]">
                  Create a procurement trip first to link this purchase.
                </p>
                <div className="pt-2">
                  <Link
                    href="/purchases/trips/new"
                    className="px-4 py-2 bg-[#3F6B3A] text-white font-bold rounded-xl text-xs hover:bg-[#2F562C] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Trip</span>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAssign} className="space-y-4 text-xs">
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px] block">
                    Choose Procurement Trip
                  </label>
                  <div className="space-y-2">
                    {availableTrips.map((t) => {
                      const isSelected = selectedTripId === t.id

                      return (
                        <label
                          key={t.id}
                          className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#EBF2E8] border-[#3F6B3A] text-[#283128] shadow-xs'
                              : 'bg-white border-[#DDD8C9] hover:bg-[#F7F4EA]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="tripId"
                              value={t.id}
                              checked={isSelected}
                              onChange={() => setSelectedTripId(t.id)}
                              className="mt-0.5 text-[#3F6B3A] focus:ring-[#3F6B3A]"
                            />
                            <div>
                              <div className="font-mono font-bold text-[#3F6B3A] text-xs">
                                {t.tripNumber}
                              </div>
                              <div className="font-bold text-[#283128] text-xs mt-0.5">
                                Village: {t.village}
                              </div>
                            </div>
                          </div>
                          <div className="text-right text-[10px] text-[#65705F]">
                            {new Date(t.tripDate).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-[#DDD8C9] rounded-xl text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !selectedTripId}
                    className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <LinkIcon className="w-3.5 h-3.5" />
                        <span>Link to Trip</span>
                      </>
                    )}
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
