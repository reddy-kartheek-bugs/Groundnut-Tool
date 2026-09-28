'use client'

import { useState } from 'react'
import { Calendar, X, AlertCircle, CheckCircle2, CalendarClock } from 'lucide-react'
import {
  updatePromisedDateAction,
  updateFollowUpDateAction,
} from '@/modules/finance/follow-up-actions'
import { useTranslation } from '@/lib/i18n/context'

interface UpdatePromisedDateModalProps {
  targetType: 'CONTACT' | 'SALE' | 'PURCHASE' | 'EXPENSE'
  targetId: string
  targetName: string
  amountDue?: number
  initialPromisedDate?: string | null
  initialFollowUpDate?: string | null
  triggerText?: string
  triggerClassName?: string
  onUpdated?: () => void
}

export function UpdatePromisedDateModal({
  targetType,
  targetId,
  targetName,
  amountDue,
  initialPromisedDate,
  initialFollowUpDate,
  triggerText,
  triggerClassName,
  onUpdated,
}: UpdatePromisedDateModalProps) {
  const { t } = useTranslation()
  const resolvedTriggerText = triggerText || t.money.updateDate

  const [isOpen, setIsOpen] = useState(false)
  const [promisedDate, setPromisedDate] = useState<string>(
    initialPromisedDate ? initialPromisedDate.split('T')[0] : ''
  )
  const [followUpDate, setFollowUpDate] = useState<string>(
    initialFollowUpDate ? initialFollowUpDate.split('T')[0] : ''
  )
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const typeLabel =
    targetType === 'CONTACT'
      ? t.money.customerSupplier
      : targetType === 'SALE'
      ? t.money.saleBill
      : targetType === 'PURCHASE'
      ? t.money.purchaseBill
      : t.money.expenseBill

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccessMessage(null)

    try {
      // 1. Update promised payment date
      const promisedRes = await updatePromisedDateAction({
        targetType,
        targetId,
        promisedPaymentDate: promisedDate.trim() ? promisedDate : null,
        notes: notes.trim() || null,
      })

      if (promisedRes.error) {
        setError(promisedRes.error)
        setLoading(false)
        return
      }

      // 2. If followUpDate was also provided, update it
      if (followUpDate !== (initialFollowUpDate ? initialFollowUpDate.split('T')[0] : '')) {
        const followUpRes = await updateFollowUpDateAction({
          targetType,
          targetId,
          nextFollowUpDate: followUpDate.trim() ? followUpDate : null,
          notes: notes.trim() || null,
        })
        if (followUpRes.error) {
          setError(followUpRes.error)
          setLoading(false)
          return
        }
      }

      setLoading(false)
      setSuccessMessage(t.money.promisedDatesUpdated)
      setTimeout(() => {
        setIsOpen(false)
        setSuccessMessage(null)
        if (onUpdated) onUpdated()
      }, 500)
    } catch (err) {
      setLoading(false)
      setError(err instanceof Error ? err.message : t.money.failedToUpdateDates)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPromisedDate(initialPromisedDate ? initialPromisedDate.split('T')[0] : '')
          setFollowUpDate(initialFollowUpDate ? initialFollowUpDate.split('T')[0] : '')
          setError(null)
          setSuccessMessage(null)
          setIsOpen(true)
        }}
        className={
          triggerClassName ||
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] hover:bg-[#F7F4EA] text-xs font-bold text-[#283128] transition-colors cursor-pointer'
        }
      >
        <Calendar className="w-3.5 h-3.5 text-[#C8943D]" />
        <span>{resolvedTriggerText}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#F7F4EA]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#C8943D] flex items-center justify-center">
                  <CalendarClock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#283128]">
                    {t.money.promisedPaymentDueDate}
                  </h3>
                  <p className="text-[11px] text-[#65705F]">
                    {typeLabel} · {targetName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              {amountDue !== undefined && amountDue > 0 && (
                <div className="p-3 bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl flex items-center justify-between">
                  <span className="text-[#8A5A32] font-semibold">{t.common.amountDue}:</span>
                  <span className="text-sm font-black text-[#8A5A32]">
                    ₹{amountDue.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {error && (
                <div className="p-3 bg-[#FDF2F2] border border-[#F5C2C2] rounded-xl flex items-start gap-2 text-[#B94A4A]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-[#EBF2E8] border border-[#C5D8C0] rounded-xl flex items-start gap-2 text-[#3F6B3A]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Promised Payment Due Date */}
              <div>
                <label className="block font-bold text-[#283128] mb-1">
                  {t.money.promisedPaymentDueDate}
                </label>
                <input
                  type="date"
                  value={promisedDate}
                  onChange={(e) => setPromisedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DDD8C9] rounded-xl bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
                <p className="text-[10px] text-[#65705F] mt-1">
                  {t.money.promisedPaymentDueDateDesc}
                </p>
              </div>

              {/* Business Follow-Up Date */}
              <div>
                <label className="block font-bold text-[#283128] mb-1">
                  {t.money.callFollowUpReminderDate}
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DDD8C9] rounded-xl bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
                <p className="text-[10px] text-[#65705F] mt-1">
                  {t.money.callFollowUpReminderDateDesc}
                </p>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-bold text-[#283128] mb-1">
                  {t.money.notesConversationSummary}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.money.notesConversationPlaceholder}
                  className="w-full px-3 py-2 border border-[#DDD8C9] rounded-xl bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] resize-none"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={loading}
                  className="px-4 py-2 border border-[#DDD8C9] rounded-xl bg-[#F7F4EA] hover:bg-[#EBE7D8] text-[#283128] font-bold transition-colors cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3F6B3A] text-white rounded-xl font-bold hover:bg-[#345830] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {loading ? t.money.savingDates : t.money.saveDates}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
