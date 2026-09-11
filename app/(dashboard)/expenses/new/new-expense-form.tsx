'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Receipt,
  Calendar,
  IndianRupee,
  Building2,
  Truck,
  Flame,
  Cog,
  Users,
  Layers,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { createExpenseAction } from '@/modules/finance/actions'
import { type ExpenseCategory } from '@/modules/finance/queries'

const categoryOptions: {
  value: ExpenseCategory
  label: string
  desc: string
  icon: React.ReactNode
}[] = [
  {
    value: 'MILL_RENT',
    label: 'Mill Rent',
    desc: 'Monthly lease for rented mill premises or warehouse storage rooms',
    icon: <Building2 className="w-5 h-5 text-[#8A5A32]" />,
  },
  {
    value: 'TRANSPORT',
    label: 'Transport & Freight',
    desc: 'Truck/vehicle hire for village collection or customer delivery',
    icon: <Truck className="w-5 h-5 text-[#3F6B3A]" />,
  },
  {
    value: 'FUEL',
    label: 'Fuel (Diesel / Petrol)',
    desc: 'Fuel expenses incurred on procurement trips and village visits',
    icon: <Flame className="w-5 h-5 text-[#C8943D]" />,
  },
  {
    value: 'PROCESSING',
    label: 'Processing / Milling',
    desc: 'Machinery maintenance, external mill charges, power bills',
    icon: <Cog className="w-5 h-5 text-[#65705F]" />,
  },
  {
    value: 'LABOUR',
    label: 'Casual / Misc Labour',
    desc: 'Loading, unloading, gunny bag stacking, tea/refreshments',
    icon: <Users className="w-5 h-5 text-[#3F6B3A]" />,
  },
  {
    value: 'OTHER',
    label: 'Other Operational',
    desc: 'Weighing scale repairs, stationary, twine, packaging supplies',
    icon: <Layers className="w-5 h-5 text-[#65705F]" />,
  },
]

export function NewExpenseForm() {
  const router = useRouter()

  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0])
  const [category, setCategory] = useState<ExpenseCategory>('MILL_RENT')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [notes, setNotes] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid expense amount greater than 0.')
      return
    }

    if (!description.trim()) {
      setError('Please enter a description for the expense.')
      return
    }

    setLoading(true)

    const formData = new FormData()
    formData.append('expenseDate', expenseDate)
    formData.append('category', category)
    formData.append('description', description.trim())
    formData.append('amount', String(numAmount))
    formData.append('paymentMethod', paymentMethod)
    if (notes.trim()) formData.append('notes', notes.trim())

    const res = await createExpenseAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
      if (res.fieldErrors) setFieldErrors(res.fieldErrors)
    } else {
      router.push('/expenses')
      router.refresh()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-[#FDF2F2] border border-[#F4C7C7] rounded-2xl flex items-center gap-3 text-sm text-[#B94A4A] font-semibold animate-in fade-in">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Category Grid */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <Receipt className="w-5 h-5 text-[#3F6B3A]" />
          Expense Category *
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categoryOptions.map((opt) => {
            const isSelected = category === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategory(opt.value)}
                className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#283128] ring-2 ring-[#3F6B3A]/30'
                    : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-white shadow-xs' : 'bg-[#F7F4EA]'
                  }`}
                >
                  {opt.icon}
                </div>
                <div>
                  <span className="font-extrabold text-sm block text-[#283128]">{opt.label}</span>
                  <span className="text-[11px] text-[#65705F] line-clamp-2 mt-0.5">{opt.desc}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Amount and Payment Details */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <IndianRupee className="w-5 h-5 text-[#3F6B3A]" />
          Amount & Payment Details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              Expense Amount (₹) *
            </label>
            <div className="relative">
              <input
                type="number"
                step="1"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 12000"
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-base font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
              <span className="absolute left-3 top-2.5 text-base font-bold text-[#65705F]">₹</span>
            </div>
            {fieldErrors.amount && (
              <p className="text-xs text-[#B94A4A] mt-1">{fieldErrors.amount[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              Payment Method *
            </label>
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as 'CASH' | 'UPI' | 'BANK_TRANSFER')
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI / GPay / PhonePe</option>
              <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              Expense Date *
            </label>
            <div className="relative">
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
              <Calendar className="w-4 h-4 text-[#65705F] absolute right-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              Short Description *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. October Mill rent for Shed 2, Diesel for AP-02 truck..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            />
            {fieldErrors.description && (
              <p className="text-xs text-[#B94A4A] mt-1">{fieldErrors.description[0]}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
            Additional Remarks / Bill Number (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Paid to Landlord Mr. Sharma, Petrol bunk receipt #4920..."
            className="w-full p-3 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
          />
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href="/expenses"
          className="px-5 py-2.5 rounded-xl border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#3F6B3A] hover:bg-[#345830] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Expense...</span>
            </>
          ) : (
            <span>Record Expense</span>
          )}
        </button>
      </div>
    </form>
  )
}
