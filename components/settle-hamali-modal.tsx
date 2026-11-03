'use client'

import { useState } from 'react'
import {
  Users,
  X,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Smartphone,
  Building,
  Loader2,
} from 'lucide-react'
import { settleTripHamaliAction } from '@/modules/procurement/actions'
import { useTranslation } from '@/lib/i18n/context'
import { cn } from '@/lib/utils'

interface SettleHamaliModalProps {
  tripId: string
  tripNumber?: string
  expenseId?: string // If provided, settles this specific expense. If omitted or 'ALL', settles all pending trip hamali
  workerName?: string
  amountDue: number
  mode?: 'SINGLE' | 'ALL'
  triggerText?: string
  triggerClassName?: string
  triggerIcon?: boolean
  disabled?: boolean
}

export function SettleHamaliModal({
  tripId,
  tripNumber,
  expenseId,
  workerName,
  amountDue,
  mode = 'SINGLE',
  triggerText,
  triggerClassName,
  triggerIcon = true,
  disabled = false,
}: SettleHamaliModalProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [amount, setAmount] = useState<string>(amountDue > 0 ? String(amountDue) : '')
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [reference, setReference] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const isAll = mode === 'ALL' || !expenseId || expenseId === 'ALL'
  const defaultTrigger = isAll
    ? `${t('procurement.settleAllHamali') || 'Settle All Hamali'} (₹${amountDue.toLocaleString('en-IN')})`
    : t('procurement.settleHamali') || 'Settle Hamali'

  const title = isAll
    ? t('procurement.settleAllHamaliModalTitle') || 'Settle All Trip Hamali Wages'
    : `${t('procurement.settleHamaliModalTitle') || 'Settle Hamali Loading Wages'}${workerName ? ` - ${workerName}` : ''}`

  function handleOpen() {
    if (disabled || amountDue <= 0) return
    setAmount(String(amountDue))
    setPaymentDate(new Date().toISOString().split('T')[0])
    setPaymentMethod('CASH')
    setReference('')
    setNotes(
      isAll
        ? `Trip #${tripNumber || tripId.slice(-4)} full hamali crew settlement`
        : `Trip #${tripNumber || tripId.slice(-4)} hamali wage for ${workerName || 'worker'}`
    )
    setError(null)
    setSuccess(false)
    setIsOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setLoading(false)
      setError('Please enter a valid settlement amount greater than ₹0')
      return
    }

    if (parsedAmount > amountDue) {
      setLoading(false)
      setError(`Payment cannot exceed outstanding balance of ₹${amountDue.toLocaleString('en-IN')}`)
      return
    }

    const formData = new FormData()
    formData.append('tripId', tripId)
    if (!isAll && expenseId) {
      formData.append('expenseId', expenseId)
    } else {
      formData.append('expenseId', 'ALL')
    }
    formData.append('amount', String(parsedAmount))
    formData.append('paymentMethod', paymentMethod)
    formData.append('paymentDate', paymentDate)
    if (reference.trim()) formData.append('reference', reference.trim())
    if (notes.trim()) formData.append('notes', notes.trim())

    try {
      const res = await settleTripHamaliAction(null, formData)
      setLoading(false)

      if (res?.error) {
        setError(res.error)
      } else {
        setSuccess(true)
        setTimeout(() => {
          setIsOpen(false)
          setSuccess(false)
        }, 800)
      }
    } catch (err) {
      setLoading(false)
      setError(err instanceof Error ? err.message : 'Failed to record settlement.')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled || amountDue <= 0}
        className={
          triggerClassName ||
          (isAll
            ? 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#2F562C] text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
            : 'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EBF2E8] hover:bg-[#DCEAD7] text-[#3F6B3A] border border-[#C6DCC3] text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed')
        }
      >
        {triggerIcon && <Users className="w-3.5 h-3.5" />}
        <span>{triggerText || defaultTrigger}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#F7F4EA]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-[#3F6B3A] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#283128] text-base leading-snug">{title}</h3>
                  <p className="text-xs text-[#65705F]">
                    {isAll
                      ? (t('procurement.settleCrewDescription') || 'Record cash or UPI payment directly to loading workers for Trip #{number}').replace('{number}', tripNumber || tripId.slice(-4))
                      : (t('procurement.settleWorkerDescription') || 'Record wage payment for {workerName}').replace('{workerName}', workerName || 'Worker')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1.5 rounded-lg hover:bg-[#DDD8C9]/30 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-xs text-[#3F6B3A] flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#3F6B3A]" />
                  <span>{t('procurement.hamaliSettledSuccess') || 'Hamali wages settled successfully!'}</span>
                </div>
              )}

              {/* Outstanding Due Highlight */}
              <div className="p-3 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-[#8A5A32] uppercase tracking-wider block">
                    {isAll ? 'Total Pending Hamali Due' : 'Balance Due to Worker'}
                  </span>
                  <span className="text-xs text-[#65705F]">
                    {tripNumber ? `Trip #${tripNumber}` : 'Procurement Trip'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-black text-[#8A5A32]">
                    ₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Settlement Amount */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#283128]">
                  {t('procurement.amountToSettle') || 'Amount to Settle (₹) *'}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#65705F]">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={amountDue}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    disabled={loading || success}
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              {/* Payment Method - Tactile Field Buttons */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#283128]">
                  {t('procurement.paymentMethodLabel') || 'Payment Method'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH')}
                    disabled={loading || success}
                    className={cn(
                      'py-2 px-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer',
                      paymentMethod === 'CASH'
                        ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-2xs'
                        : 'bg-white text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                    )}
                  >
                    <Banknote className="w-4 h-4" />
                    <span>{t('procurement.cashMethod') || 'Cash (Field)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    disabled={loading || success}
                    className={cn(
                      'py-2 px-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer',
                      paymentMethod === 'UPI'
                        ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-2xs'
                        : 'bg-white text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                    )}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>{t('procurement.upiMethod') || 'UPI'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('BANK_TRANSFER')}
                    disabled={loading || success}
                    className={cn(
                      'py-2 px-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer',
                      paymentMethod === 'BANK_TRANSFER'
                        ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-2xs'
                        : 'bg-white text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                    )}
                  >
                    <Building className="w-4 h-4" />
                    <span>{t('procurement.bankTransferMethod') || 'Bank'}</span>
                  </button>
                </div>
              </div>

              {/* Payment Date & Reference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#283128]">
                    {t('procurement.paymentDateLabel') || 'Payment Date *'}
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    disabled={loading || success}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs font-medium text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#283128]">
                    {t('procurement.paymentRefLabel') || 'Payment Ref / Txn ID'}
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder={paymentMethod === 'UPI' ? 'UPI UTR / Ref' : 'Receipt / Ref'}
                    disabled={loading || success}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-[#283128]">
                  {t('purchases.notes') || 'Notes (Optional)'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Paid in full at weighbridge"
                  disabled={loading || success}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={loading || success}
                  className="px-4 py-2 rounded-xl border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
                >
                  {t('common.cancel') || 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={loading || success || !amount || parseFloat(amount) <= 0}
                  className="px-5 py-2 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#2F562C] text-xs font-bold transition-all shadow-2xs hover:shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{t('procurement.settlingBtn') || 'Settling...'}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {t('procurement.confirmSettlementBtn') || 'Confirm Settlement'} (₹
                        {amount ? Number(amount).toLocaleString('en-IN') : '0'})
                      </span>
                    </>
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

