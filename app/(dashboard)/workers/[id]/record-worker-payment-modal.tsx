'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, IndianRupee, Calendar, Loader2, AlertCircle, X } from 'lucide-react'
import { recordWorkerPaymentAction } from '@/modules/workforce/actions'
import { useTranslation } from '@/lib/i18n/context'
import CustomSelect from '@/components/ui/custom-select'

interface RecordWorkerPaymentModalProps {
  workerId: string
  workerName: string
  workerType: 'DAILY' | 'MONTHLY'
  dailyWage: number | null
  monthlySalary: number | null
}

export function RecordWorkerPaymentModal({
  workerId,
  workerName,
  workerType,
  dailyWage,
  monthlySalary,
}: RecordWorkerPaymentModalProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const defaultAmount =
    workerType === 'DAILY' && dailyWage
      ? String(dailyWage)
      : workerType === 'MONTHLY' && monthlySalary
        ? String(monthlySalary)
        : ''

  const [amount, setAmount] = useState(defaultAmount)
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [paymentType, setPaymentType] = useState<'WAGE' | 'SALARY' | 'ADVANCE'>(
    workerType === 'DAILY' ? 'WAGE' : 'SALARY'
  )
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function openModal() {
    setAmount(defaultAmount)
    setError(null)
    setIsOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid payment amount greater than 0.')
      return
    }

    setLoading(true)
    const formData = new FormData()
    formData.append('workerId', workerId)
    formData.append('paymentDate', paymentDate)
    formData.append('amount', String(numAmount))
    formData.append('paymentType', paymentType)
    formData.append('paymentMethod', paymentMethod)
    if (notes.trim()) formData.append('notes', notes.trim())

    const res = await recordWorkerPaymentAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
    } else {
      setIsOpen(false)
      router.refresh()
    }
  }

  return (
    <>
      <button
        onClick={openModal}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold shadow-xs hover:bg-[#345830] transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        {t('workers.recordPayment')}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#283128] flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
                  {t('workers.recordPayment')}
                </h3>
                <p className="text-xs text-[#65705F] mt-0.5">
                  Worker: <span className="font-bold text-[#283128]">{workerName}</span> ({workerType === 'DAILY' ? t('workers.daily') : t('workers.monthly')})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#DDD8C9]/30 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-[#FDF2F2] border border-[#F4C7C7] rounded-xl text-xs text-[#B94A4A] font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  {t('workers.paymentAmount')} (₹) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-base font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                  <span className="absolute left-3 top-2.5 text-base font-bold text-[#65705F]">₹</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                    {t('workers.paymentTypeTh')} *
                  </label>
                  <CustomSelect
                    value={paymentType}
                    onChange={(val) =>
                      setPaymentType(val as 'WAGE' | 'SALARY' | 'ADVANCE')
                    }
                    size="sm"
                    options={[
                      { value: 'WAGE', label: t('workers.dailyWages'), badge: 'DAILY', badgeColor: 'green' as const },
                      { value: 'SALARY', label: t('workers.salaries'), badge: 'MONTHLY', badgeColor: 'blue' as const },
                      { value: 'ADVANCE', label: t('workers.advances'), badge: 'ADVANCE', badgeColor: 'gold' as const },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                    {t('workers.methodTh')} *
                  </label>
                  <CustomSelect
                    value={paymentMethod}
                    onChange={(val) =>
                      setPaymentMethod(val as 'CASH' | 'UPI' | 'BANK_TRANSFER')
                    }
                    size="sm"
                    options={[
                      { value: 'CASH', label: t('common.cash'), badge: 'CASH', badgeColor: 'green' as const },
                      { value: 'UPI', label: t('common.upi'), badge: 'INSTANT', badgeColor: 'blue' as const },
                      { value: 'BANK_TRANSFER', label: t('common.bankTransfer'), badge: 'BANK', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  {t('workers.paymentDate')} *
                </label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                  <Calendar className="w-3.5 h-3.5 text-[#65705F] absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  {t('workers.notes')} ({t('common.optional')})
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Paid for Bagalkot village trip, Advance for festival..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-xs focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA]"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold shadow-xs hover:bg-[#345830] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {t('common.saving')}
                    </>
                  ) : (
                    t('workers.recordPayment')
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

