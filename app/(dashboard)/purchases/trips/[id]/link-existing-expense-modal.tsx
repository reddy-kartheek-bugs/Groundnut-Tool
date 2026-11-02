'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Link as LinkIcon, X, Loader2, Receipt } from 'lucide-react'
import { linkExpenseToTripAction } from '@/modules/procurement/actions'
import type { UnlinkedExpenseItem } from '@/modules/procurement/queries'
import { useTranslation } from '@/lib/i18n/context'

interface LinkExistingExpenseModalProps {
  tripId: string
  tripNumber: string
  unlinkedExpenses: UnlinkedExpenseItem[]
}

export function LinkExistingExpenseModal({
  tripId,
  tripNumber,
  unlinkedExpenses,
}: LinkExistingExpenseModalProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'

  const [isOpen, setIsOpen] = useState(false)
  const [selectedExpenseId, setSelectedExpenseId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleLink(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedExpenseId) {
      setError(isTe ? 'దయచేసి జతచేయాల్సిన ఖర్చును ఎంచుకోండి.' : 'Please select an operating expense to link.')
      return
    }

    setLoading(true)
    setError(null)

    const res = await linkExpenseToTripAction(selectedExpenseId, tripId)
    setLoading(false)

    if (res.success) {
      setIsOpen(false)
      setSelectedExpenseId('')
      router.refresh()
    } else {
      setError(res.error || (isTe ? 'ఖర్చును జతచేయడంలో విఫలమైంది.' : 'Failed to link expense to trip.'))
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-3 py-1.5 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#8A5A32] border border-[#DDD8C9] hover:border-[#8A5A32] rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <LinkIcon className="w-3.5 h-3.5" />
        <span>{t('procurement.linkExistingExpense')}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#8A5A32]" />
                <div>
                  <h3 className="font-bold text-[#283128] text-base">{t('procurement.linkExistingExpense')}</h3>
                  <p className="text-[11px] text-[#65705F]">{t('procurement.attachUnassignedExpenseTitle', { number: tripNumber })}</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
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

            {unlinkedExpenses.length === 0 ? (
              <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2 text-xs">
                <p className="font-bold text-[#283128]">{t('procurement.noUnassignedExpensesTitle')}</p>
                <p className="text-[#65705F]">
                  {t('procurement.allExpensesLinkedDesc')}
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
                    {t('procurement.selectExpenseLabel')} ({unlinkedExpenses.length})
                  </label>
                  <div className="space-y-2">
                    {unlinkedExpenses.map((exp) => {
                      const amt = Number(exp.amount)
                      const isSelected = selectedExpenseId === exp.id

                      return (
                        <label
                          key={exp.id}
                          className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#EBF2E8] border-[#3F6B3A] text-[#283128] shadow-xs'
                              : 'bg-white border-[#DDD8C9] hover:bg-[#F7F4EA]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="expenseId"
                              value={exp.id}
                              checked={isSelected}
                              onChange={() => setSelectedExpenseId(exp.id)}
                              className="mt-0.5 text-[#3F6B3A] focus:ring-[#3F6B3A]"
                            />
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]">
                                  {exp.category}
                                </span>
                                <span className="font-bold text-[#283128] text-xs">
                                  {exp.description}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#65705F] mt-0.5">
                                {isTe ? 'వ్యయం తేదీ: ' : 'Incurred on '}
                                {new Date(exp.expenseDate).toLocaleDateString(dateLocale, {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-[#8A5A32] text-xs">
                              ₹{amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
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
                    disabled={loading || !selectedExpenseId}
                    className="px-4 py-2 bg-[#8A5A32] hover:bg-[#6e4624] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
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
