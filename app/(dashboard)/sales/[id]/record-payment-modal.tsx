'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, IndianRupee, Calendar, Loader2, AlertCircle, X } from 'lucide-react'
import { recordSalePaymentAction } from '@/modules/sales/actions'
import { useTranslation } from '@/lib/i18n/context'
import CustomSelect from '@/components/ui/custom-select'

interface RecordPaymentModalProps {
  saleId: string
  saleNumber: string
  customerName: string
  amountDue: number
}

export function RecordPaymentModal({
  saleId,
  saleNumber,
  customerName,
  amountDue,
}: RecordPaymentModalProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function openModal() {
    setAmount('')
    setError(null)
    setIsOpen(true)
  }

  function fillFullBalance() {
    setAmount(String(amountDue))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError(t('sales.invalidAmountError'))
      return
    }

    if (numAmount > amountDue) {
      setError(t('sales.exceedBalanceError', { amount: amountDue.toLocaleString('en-IN') }))
      return
    }

    setLoading(true)
    const formData = new FormData()
    formData.append('saleId', saleId)
    formData.append('amount', String(numAmount))
    formData.append('paymentDate', paymentDate)
    formData.append('paymentMethod', paymentMethod)
    formData.append('notes', notes)

    const res = await recordSalePaymentAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
    } else {
      setIsOpen(false)
      router.refresh()
    }
  }

  if (amountDue <= 0) {
    return null
  }

  return (
    <>
      <button
        onClick={openModal}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold shadow-xs hover:bg-[#345830] transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        {t('sales.recordPaymentBtn')}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#283128] flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
                  {t('sales.recordCustomerPayment')}
                </h3>
                <p className="text-xs text-[#65705F] mt-0.5">
                  {saleNumber} — {customerName}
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

            {/* Current Balance Banner */}
            <div className="p-3 bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#966B24] uppercase">
                  {t('sales.remainingBalanceDue')}
                </span>
                <div className="text-lg font-black text-[#283128]">
                  ₹{amountDue.toLocaleString('en-IN')}
                </div>
              </div>
              <button
                type="button"
                onClick={fillFullBalance}
                className="text-xs font-bold text-[#3F6B3A] hover:underline cursor-pointer"
              >
                {t('sales.payFullBalance')}
              </button>
            </div>

            {error && (
              <div className="p-3 bg-[#FDF2F2] border border-[#F4C7C7] rounded-xl text-xs text-[#B94A4A] font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  {t('sales.paymentAmountReceivedLabel')}
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max={amountDue}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`e.g. ${amountDue}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-base font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                    {t('sales.paymentDateLabel')}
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
                    {t('sales.paymentMethodLabel')}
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
                  {t('sales.paymentNotesOptional')}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('sales.paymentNotesPlaceholder')}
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
                    t('sales.recordPaymentBtn')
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
