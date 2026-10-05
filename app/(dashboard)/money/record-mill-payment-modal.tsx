'use client'

import { useState } from 'react'
import { IndianRupee, X, CheckCircle2, AlertCircle, Building2 } from 'lucide-react'
import { recordMillPaymentAction } from '@/modules/finance/actions'
import CustomSelect from '@/components/ui/custom-select'

interface RecordMillPaymentModalProps {
  millName: string
  amountDue: number
  processingId?: string
  contactId?: string
  triggerText?: string
  triggerClassName?: string
}

export function RecordMillPaymentModal({
  millName,
  amountDue,
  processingId,
  contactId,
  triggerText = 'Record Payment',
  triggerClassName,
}: RecordMillPaymentModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [amount, setAmount] = useState<string>(amountDue > 0 ? String(amountDue) : '')
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('millName', millName)
    formData.append('amount', amount)
    formData.append('paymentMethod', paymentMethod)
    formData.append('paymentDate', paymentDate)
    formData.append('notes', notes)
    if (processingId) {
      formData.append('processingId', processingId)
    }
    if (contactId) {
      formData.append('contactId', contactId)
    }

    try {
      const res = await recordMillPaymentAction(null, formData)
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
                <div className="w-8 h-8 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#8A5A32] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#283128] text-base">Pay External Mill</h3>
                  <p className="text-xs text-[#65705F]">{millName}</p>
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

              {/* Outstanding Info Banner */}
              <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8A5A32] block">
                    Outstanding Payable
                  </span>
                  <span className="text-base font-black text-[#8A5A32]">
                    ₹{amountDue.toLocaleString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAmount(String(amountDue))}
                  className="px-2 py-1 rounded bg-[#8A5A32]/10 hover:bg-[#8A5A32]/20 text-[#8A5A32] text-[11px] font-bold transition-colors cursor-pointer"
                >
                  Pay Full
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
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-base font-black text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Payment Date & Method */}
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
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Method *
                  </label>
                  <CustomSelect
                    value={paymentMethod}
                    onChange={(val) => setPaymentMethod(val as 'CASH' | 'UPI' | 'BANK_TRANSFER')}
                    size="sm"
                    options={[
                      { value: 'CASH', label: 'Cash', badge: 'CASH', badgeColor: 'green' as const },
                      { value: 'UPI', label: 'UPI', badge: 'INSTANT', badgeColor: 'blue' as const },
                      { value: 'BANK_TRANSFER', label: 'Bank Transfer', badge: 'BANK', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Notes / Reference (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Paid by RTGS, Chq no, or Cash voucher"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD8C9] bg-white hover:bg-[#F7F4EA] text-xs font-bold text-[#65705F] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !amount || Number(amount) <= 0}
                  className="px-4 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#345830] text-white text-xs font-bold transition-colors shadow-2xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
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
