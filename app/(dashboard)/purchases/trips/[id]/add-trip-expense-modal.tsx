'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, Loader2, Receipt } from 'lucide-react'
import { createExpenseAction } from '@/modules/finance/actions'
import CustomSelect from '@/components/ui/custom-select'
import { useTranslation } from '@/lib/i18n/context'

interface AddTripExpenseModalProps {
  tripId: string
  tripNumber: string
}

export function AddTripExpenseModal({ tripId, tripNumber }: AddTripExpenseModalProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'

  const [isOpen, setIsOpen] = useState(false)
  const [category, setCategory] = useState('TRANSPORT')
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    formData.append('procurementTripId', tripId)

    const res = await createExpenseAction(null, formData)
    setLoading(false)

    if (res.success) {
      setIsOpen(false)
      router.refresh()
    } else {
      setError(res.error || 'Failed to record trip expense')
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="px-3 py-1.5 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#8A5A32] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{t('procurement.addTripExpense')}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#8A5A32]" />
                <div>
                  <h3 className="font-bold text-[#283128] text-base">{t('procurement.recordTripOperatingExpense')}</h3>
                  <p className="text-[11px] text-[#65705F]">{t('procurement.linkedToTripNumber', { number: tripNumber })}</p>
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

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.expenseDateLabel')}
                  </label>
                  <input
                    type="date"
                    name="expenseDate"
                    required
                    defaultValue={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.categoryLabel')}
                  </label>
                  <CustomSelect
                    name="category"
                    value={category}
                    onChange={setCategory}
                    size="sm"
                    options={[
                      { value: 'TRANSPORT', label: isTe ? 'రవాణా / లారీ అద్దె' : 'Transport / Freight', badge: 'TRANS', badgeColor: 'green' as const },
                      { value: 'LABOUR', label: isTe ? 'హమాలీ / లోడింగ్ కూలి' : 'Labour / Loading / Hamali', badge: 'HAMALI', badgeColor: 'gold' as const },
                      { value: 'FUEL', label: isTe ? 'ఇంధనం / డీజిల్' : 'Fuel / Diesel', badge: 'FUEL', badgeColor: 'red' as const },
                      { value: 'OTHER', label: isTe ? 'డ్రైవర్ బత్తా / టోల్ / భోజనం' : 'Driver Bhatta / Food / Toll', badge: 'MISC', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                  {t('procurement.descriptionPayeeLabel')}
                </label>
                <input
                  type="text"
                  name="description"
                  required
                  placeholder={t('procurement.tripExpenseDescPlaceholder')}
                  className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.totalAmountLabel')}
                  </label>
                  <input
                    type="number"
                    name="amount"
                    step="0.01"
                    min="1"
                    required
                    placeholder="e.g., 4500"
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.amountPaidNowLabel')}
                  </label>
                  <input
                    type="number"
                    name="initialPayment"
                    step="0.01"
                    min="0"
                    defaultValue="0"
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.paymentModeLabel')}
                  </label>
                  <CustomSelect
                    name="paymentMethod"
                    value={paymentMethod}
                    onChange={setPaymentMethod}
                    size="sm"
                    options={[
                      { value: 'CASH', label: isTe ? 'నగదు (Cash)' : 'Cash', badge: 'CASH', badgeColor: 'green' as const },
                      { value: 'UPI', label: 'UPI', badge: 'UPI', badgeColor: 'blue' as const },
                      { value: 'BANK_TRANSFER', label: isTe ? 'బ్యాంక్ బదిలీ' : 'Bank Transfer', badge: 'BANK', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    {t('procurement.paymentRefLabel')}
                  </label>
                  <input
                    type="text"
                    name="reference"
                    placeholder={t('procurement.paymentRefPlaceholder')}
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('procurement.saveExpenseBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
