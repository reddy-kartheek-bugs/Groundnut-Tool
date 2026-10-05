'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, X, Loader2, Receipt } from 'lucide-react'
import { createExpenseAction } from '@/modules/finance/actions'
import CustomSelect from '@/components/ui/custom-select'

interface AddTripExpenseModalProps {
  tripId: string
  tripNumber: string
}

export function AddTripExpenseModal({ tripId, tripNumber }: AddTripExpenseModalProps) {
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
        <span>Add Trip Expense</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#8A5A32]" />
                <div>
                  <h3 className="font-bold text-[#283128] text-base">Record Trip Operating Expense</h3>
                  <p className="text-[11px] text-[#65705F]">Linked to Trip {tripNumber}</p>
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
                    Expense Date *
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
                    Category *
                  </label>
                  <CustomSelect
                    name="category"
                    value={category}
                    onChange={setCategory}
                    size="sm"
                    options={[
                      { value: 'TRANSPORT', label: 'Transport / Freight', badge: 'TRANS', badgeColor: 'green' as const },
                      { value: 'LABOUR', label: 'Labour / Loading / Hamali', badge: 'HAMALI', badgeColor: 'gold' as const },
                      { value: 'FUEL', label: 'Fuel / Diesel', badge: 'FUEL', badgeColor: 'red' as const },
                      { value: 'OTHER', label: 'Driver Bhatta / Food / Toll', badge: 'MISC', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                  Description / Payee Name *
                </label>
                <input
                  type="text"
                  name="description"
                  required
                  placeholder="e.g., Lorry hire from Kadiri to godown, loading hamali 400 bags"
                  className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    Total Amount (₹) *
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
                    Amount Paid Now (₹)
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
                    Payment Mode
                  </label>
                  <CustomSelect
                    name="paymentMethod"
                    value={paymentMethod}
                    onChange={setPaymentMethod}
                    size="sm"
                    options={[
                      { value: 'CASH', label: 'Cash', badge: 'CASH', badgeColor: 'green' as const },
                      { value: 'UPI', label: 'UPI', badge: 'UPI', badgeColor: 'blue' as const },
                      { value: 'BANK_TRANSFER', label: 'Bank Transfer', badge: 'BANK', badgeColor: 'stone' as const },
                    ]}
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
                    Payment Ref / Txn ID
                  </label>
                  <input
                    type="text"
                    name="reference"
                    placeholder="Optional UPI / receipt no"
                    className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-xs focus:outline-none focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Expense</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
