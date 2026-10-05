'use client'

import { useState } from 'react'
import { IndianRupee, X, CheckCircle2, AlertCircle, Receipt } from 'lucide-react'
import { recordExpensePaymentAction } from '@/modules/finance/actions'
import CustomSelect from '@/components/ui/custom-select'

interface RecordExpensePaymentModalProps {
  expenseId: string
  description: string
  category: string
  totalAmount: number
  amountPaid: number
  amountDue: number
  triggerText?: string
  triggerClassName?: string
}

export function RecordExpensePaymentModal({
  expenseId,
  description,
  category,
  totalAmount,
  amountPaid,
  amountDue,
  triggerText = 'Pay Expense',
  triggerClassName,
}: RecordExpensePaymentModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [amount, setAmount] = useState<string>(amountDue > 0 ? String(amountDue) : '')
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [reference, setReference] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('expenseId', expenseId)
    formData.append('amount', amount)
    formData.append('paymentMethod', paymentMethod)
    formData.append('paymentDate', paymentDate)
    if (reference.trim()) formData.append('reference', reference.trim())
    if (notes.trim()) formData.append('notes', notes.trim())

    try {
      const res = await recordExpensePaymentAction(null, formData)
      setLoading(false)

      if (res?.error) {
        setError(res.error)
      } else {
        setIsOpen(false)
      }
    } catch (err) {
      setLoading(false)
      setError(err instanceof Error ? err.message : 'Failed to record payment.')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setAmount(amountDue > 0 ? String(amountDue) : '')
          setError(null)
          setIsOpen(true)
        }}
        className={
          triggerClassName ||
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3F6B3A] text-white hover:bg-[#345830] text-xs font-bold transition-colors shadow-2xs cursor-pointer'
        }
      >
        <IndianRupee className="w-3.5 h-3.5" />
        <span>{triggerText}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#F7F4EA]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#C8943D] flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#283128] text-base">Record Expense Payment</h3>
                  <p className="text-xs text-[#65705F] truncate max-w-[240px]">{description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#DDD8C9]/40 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Outstanding Breakdown Card */}
              <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#65705F] block">
                    Category: {category.replace('_', ' ')}
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-base font-black text-[#B94A4A]">
                      Due: ₹{amountDue.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-[#65705F]">
                      (Paid: ₹{amountPaid.toLocaleString('en-IN')} / Total: ₹{totalAmount.toLocaleString('en-IN')})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAmount(String(amountDue))}
                  className="px-2.5 py-1 rounded bg-[#C8943D]/20 hover:bg-[#C8943D]/30 text-[#8A5A32] text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                >
                  Pay Full Due
                </button>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Payment Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={amountDue}
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter payment amount"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-base font-black text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Date & Method */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs font-semibold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Payment Method *
                  </label>
                  <CustomSelect
                    value={paymentMethod}
                    onChange={(val) => setPaymentMethod(val as 'CASH' | 'UPI' | 'BANK_TRANSFER')}
                    size="sm"
                    options={[
                      { value: 'CASH', label: 'Cash', badge: 'CASH', badgeColor: 'green' as const },
                      { value: 'UPI', label: 'UPI / GPay', badge: 'INSTANT', badgeColor: 'blue' as const },
                      { value: 'BANK_TRANSFER', label: 'Bank Transfer / NEFT', badge: 'BANK', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>
              </div>

              {/* Reference */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Transaction Ref / Cheque No. (Optional)
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. UPI Ref #49281, Cheque #0192"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Payment Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Handed to landlord, fuel station receipt"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] text-xs font-bold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{loading ? 'Recording...' : 'Confirm Payment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
