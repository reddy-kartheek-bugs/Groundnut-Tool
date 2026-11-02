'use client'

import { useState, useTransition } from 'react'
import { recordPurchasePaymentAction, ActionState } from '@/modules/procurement/actions'
import {
  PlusCircle,
  X,
  IndianRupee,
  Calendar,
  CreditCard,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import CustomSelect from '@/components/ui/custom-select'
import { useTranslation } from '@/lib/i18n/context'

interface RecordPaymentModalProps {
  purchaseId: string
  purchaseNumber: string
  amountDue: number
  supplierName: string
}

export default function RecordPaymentModal({
  purchaseId,
  purchaseNumber,
  amountDue,
  supplierName,
}: RecordPaymentModalProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'

  const [isOpen, setIsOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [formState, setFormState] = useState<ActionState | null>(null)

  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [amount, setAmount] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [notes, setNotes] = useState('')

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await recordPurchasePaymentAction(null, formData)
      if (res?.error || res?.fieldErrors) {
        setFormState(res)
      } else if (res?.success) {
        setIsOpen(false)
        setAmount('')
        setNotes('')
        setFormState(null)
      }
    })
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        disabled={amountDue <= 0}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] disabled:opacity-40 text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 shrink-0 cursor-pointer"
      >
        <PlusCircle className="w-4 h-4" />
        <span>{t('purchases.recordSupplierPayment')}</span>
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#283128]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div>
            <h3 className="text-lg font-bold text-[#283128] flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-[#3F6B3A]" />
              <span>{t('purchases.recordSupplierPayment')}</span>
            </h3>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('purchases.refLabel')}: <span className="font-mono text-[#C8943D] font-bold">{purchaseNumber}</span> • {supplierName}
            </p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 text-[#65705F] hover:text-[#283128] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Due Highlight */}
        <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-3 flex items-center justify-between">
          <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider">
            {t('purchases.outstandingDueLabel')}
          </span>
          <span className="text-xl font-black text-[#C8943D]">
            ₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>

        {/* Error Banner */}
        {formState?.error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-700 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formState.error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="hidden" name="purchaseId" value={purchaseId} />

          {/* Payment Date */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#65705F]" />
              <span>{t('purchases.paymentDateLabel')}</span>
            </label>
            <input
              type="date"
              name="paymentDate"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] text-sm font-medium focus:ring-2 focus:ring-[#3F6B3A] focus:outline-none"
              required
            />
          </div>

          {/* Amount Paid */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center justify-between">
              <span>{t('purchases.paymentAmountLabel')}</span>
              <button
                type="button"
                onClick={() => setAmount(String(amountDue))}
                className="text-[10px] text-[#3F6B3A] hover:underline uppercase font-bold cursor-pointer"
              >
                {t('purchases.payFullDue')}
              </button>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-[#65705F] font-bold">₹</span>
              <input
                type="number"
                name="amount"
                step="0.01"
                min="0.01"
                max={amountDue}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Max ₹${amountDue}`}
                className="w-full pl-8 pr-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] font-bold text-sm focus:ring-2 focus:ring-[#3F6B3A] focus:outline-none"
                required
              />
            </div>
            {formState?.fieldErrors?.amount && (
              <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.amount[0]}</p>
            )}
          </div>

          {/* Payment Method */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#65705F]" />
              <span>{t('purchases.paymentMethodRequiredLabel')}</span>
            </label>
            <CustomSelect
              name="paymentMethod"
              value={paymentMethod}
              onChange={(val) => setPaymentMethod(val as 'CASH' | 'UPI' | 'BANK_TRANSFER')}
              options={[
                { value: 'CASH', label: isTe ? 'నగదు (Cash)' : 'Cash', badge: 'CASH', badgeColor: 'green' as const },
                { value: 'UPI', label: isTe ? 'UPI బదిలీ (Instant)' : 'UPI Transfer', badge: 'INSTANT', badgeColor: 'blue' as const },
                { value: 'BANK_TRANSFER', label: isTe ? 'బ్యాంక్ బదిలీ (NEFT/RTGS)' : 'Bank Transfer (NEFT/RTGS)', badge: 'BANK', badgeColor: 'stone' as const },
              ]}
            />
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#65705F]" />
              <span>{t('purchases.paymentNotesLabel')}</span>
            </label>
            <input
              type="text"
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('purchases.paymentNotesPlaceholder')}
              className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] text-sm font-medium focus:ring-2 focus:ring-[#3F6B3A] focus:outline-none placeholder-[#65705F]/60"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] border border-[#DDD8C9] font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={isPending || !amount || parseFloat(amount) <= 0}
              className="px-5 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t('purchases.savingBtn')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t('purchases.confirmPaymentBtn')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
