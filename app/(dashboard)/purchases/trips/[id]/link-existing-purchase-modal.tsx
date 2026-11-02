'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Link as LinkIcon, X, Loader2, Wheat } from 'lucide-react'
import { linkPurchaseToTripAction } from '@/modules/procurement/actions'
import type { UnlinkedPurchaseItem } from '@/modules/procurement/queries'
import { useTranslation } from '@/lib/i18n/context'

interface LinkExistingPurchaseModalProps {
  tripId: string
  tripNumber: string
  unlinkedPurchases: UnlinkedPurchaseItem[]
}

export function LinkExistingPurchaseModal({
  tripId,
  tripNumber,
  unlinkedPurchases,
}: LinkExistingPurchaseModalProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'

  const [isOpen, setIsOpen] = useState(false)
  const [selectedPurchaseId, setSelectedPurchaseId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleLink(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedPurchaseId) {
      setError(isTe ? 'దయచేసి జతచేయాల్సిన కొనుగోలును ఎంచుకోండి.' : 'Please select a purchase to link.')
      return
    }

    setLoading(true)
    setError(null)

    const res = await linkPurchaseToTripAction(selectedPurchaseId, tripId)
    setLoading(false)

    if (res.success) {
      setIsOpen(false)
      setSelectedPurchaseId('')
      router.refresh()
    } else {
      setError(res.error || (isTe ? 'కొనుగోలును జతచేయడంలో విఫలమైంది.' : 'Failed to link purchase to trip.'))
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-3 py-1.5 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#3F6B3A] border border-[#DDD8C9] hover:border-[#3F6B3A] rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <LinkIcon className="w-3.5 h-3.5" />
        <span>{t('procurement.linkExistingPurchase')}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <Wheat className="w-5 h-5 text-[#3F6B3A]" />
                <div>
                  <h3 className="font-bold text-[#283128] text-base">{t('procurement.linkExistingPurchase')}</h3>
                  <p className="text-[11px] text-[#65705F]">{t('procurement.attachUnassignedPurchaseTitle', { number: tripNumber })}</p>
                </div>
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

            {unlinkedPurchases.length === 0 ? (
              <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2 text-xs">
                <p className="font-bold text-[#283128]">{t('procurement.noUnassignedPurchasesTitle')}</p>
                <p className="text-[#65705F]">
                  {t('procurement.allPurchasesLinkedDesc')}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 bg-[#3F6B3A] text-white font-bold rounded-xl text-xs hover:bg-[#2F562C] cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLink} className="space-y-4 text-xs">
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px] block">
                    {t('procurement.selectPurchaseLabel')} ({unlinkedPurchases.length})
                  </label>
                  <div className="space-y-2">
                    {unlinkedPurchases.map((p) => {
                      const bags = Number(p.equivalentBags)
                      const total = Number(p.totalAmount)
                      const isSelected = selectedPurchaseId === p.id

                      return (
                        <label
                          key={p.id}
                          className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#EBF2E8] border-[#3F6B3A] text-[#283128] shadow-xs'
                              : 'bg-white border-[#DDD8C9] hover:bg-[#F7F4EA]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="purchaseId"
                              value={p.id}
                              checked={isSelected}
                              onChange={() => setSelectedPurchaseId(p.id)}
                              className="mt-0.5 text-[#3F6B3A] focus:ring-[#3F6B3A]"
                            />
                            <div>
                              <div className="font-mono font-bold text-[#C8943D] text-xs">
                                {p.purchaseNumber}
                              </div>
                              <div className="font-bold text-[#283128] text-xs mt-0.5">
                                {p.supplier.name}
                              </div>
                              <div className="text-[11px] text-[#65705F]">
                                {p.variety} • {bags} {t('common.bags')}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-[#283128] text-xs">
                              ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </div>
                            <div className="text-[10px] text-[#65705F]">
                              {new Date(p.purchaseDate).toLocaleDateString(dateLocale, {
                                day: 'numeric',
                                month: 'short',
                              })}
                            </div>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 border border-[#DDD8C9] rounded-xl text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !selectedPurchaseId}
                    className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{t('procurement.linkingBtn')}</span>
                      </>
                    ) : (
                      <>
                        <LinkIcon className="w-3.5 h-3.5" />
                        <span>{t('procurement.attachToTripBtn')}</span>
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
