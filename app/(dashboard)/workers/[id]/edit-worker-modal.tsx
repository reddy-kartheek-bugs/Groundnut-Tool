'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Edit3,
  HardHat,
  User,
  Phone,
  IndianRupee,
  Calendar,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react'
import { updateWorkerAction } from '@/modules/workforce/actions'

interface EditWorkerModalProps {
  worker: {
    id: string
    name: string
    phone: string | null
    workerType: 'DAILY' | 'MONTHLY'
    dailyWage: number | null
    monthlySalary: number | null
    active: boolean
    notes: string | null
  }
  triggerVariant?: 'button' | 'link'
}

export function EditWorkerModal({ worker, triggerVariant = 'button' }: EditWorkerModalProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)

  const [name, setName] = useState(worker.name)
  const [phone, setPhone] = useState(worker.phone || '')
  const [workerType, setWorkerType] = useState<'DAILY' | 'MONTHLY'>(worker.workerType)
  const [dailyWage, setDailyWage] = useState(
    worker.workerType === 'DAILY' && worker.dailyWage ? String(worker.dailyWage) : ''
  )
  const [monthlySalary, setMonthlySalary] = useState(
    worker.workerType === 'MONTHLY' && worker.monthlySalary ? String(worker.monthlySalary) : ''
  )
  const [active, setActive] = useState(worker.active)
  const [notes, setNotes] = useState(worker.notes || '')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  function openModal() {
    setName(worker.name)
    setPhone(worker.phone || '')
    setWorkerType(worker.workerType)
    setDailyWage(
      worker.workerType === 'DAILY' && worker.dailyWage ? String(worker.dailyWage) : ''
    )
    setMonthlySalary(
      worker.workerType === 'MONTHLY' && worker.monthlySalary ? String(worker.monthlySalary) : ''
    )
    setActive(worker.active)
    setNotes(worker.notes || '')
    setError(null)
    setFieldErrors({})
    setIsOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    if (!name.trim()) {
      setError('Worker name is required.')
      return
    }

    if (workerType === 'DAILY' && dailyWage && parseFloat(dailyWage) <= 0) {
      setError('Daily wage must be greater than zero, or leave it blank.')
      return
    }

    if (workerType === 'MONTHLY' && monthlySalary && parseFloat(monthlySalary) <= 0) {
      setError('Monthly salary must be greater than zero, or leave it blank.')
      return
    }

    setLoading(true)

    const formData = new FormData()
    formData.append('id', worker.id)
    formData.append('name', name.trim())
    if (phone.trim()) formData.append('phone', phone.trim())
    formData.append('workerType', workerType)
    if (workerType === 'DAILY' && dailyWage.trim()) {
      formData.append('dailyWage', dailyWage.trim())
    }
    if (workerType === 'MONTHLY' && monthlySalary.trim()) {
      formData.append('monthlySalary', monthlySalary.trim())
    }
    formData.append('active', active ? 'true' : 'false')
    if (notes.trim()) formData.append('notes', notes.trim())

    const res = await updateWorkerAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
      if (res.fieldErrors) setFieldErrors(res.fieldErrors)
    } else {
      setIsOpen(false)
      router.refresh()
    }
  }

  return (
    <>
      {triggerVariant === 'button' ? (
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF7] hover:bg-[#F7F4EA] border border-[#DDD8C9] text-xs font-bold text-[#283128] shadow-xs transition-colors cursor-pointer"
        >
          <Edit3 className="w-4 h-4 text-[#3F6B3A]" />
          <span>Edit Worker & Pay</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6B3A] hover:underline cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Pay</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 my-8 text-left">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#EBF2E8] text-[#3F6B3A]">
                  <HardHat className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#283128]">Edit Worker Profile & Pay</h3>
                  <p className="text-xs text-[#65705F]">
                    Update compensation rates, role classification, and contact info
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-[#FDF2F2] border border-[#F4C7C7] rounded-xl flex items-center gap-2.5 text-xs text-[#B94A4A] font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Worker Classification */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
                  Worker Classification
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWorkerType('DAILY')}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      workerType === 'DAILY'
                        ? 'border-[#C8943D] bg-[#FAF4E6] text-[#283128] ring-2 ring-[#C8943D]/20'
                        : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
                    }`}
                  >
                    <Clock
                      className={`w-4 h-4 shrink-0 ${
                        workerType === 'DAILY' ? 'text-[#C8943D]' : 'text-[#65705F]'
                      }`}
                    />
                    <div>
                      <span className="font-bold text-xs block">Daily-Wage</span>
                      <span className="text-[10px] text-[#65705F]">Paid per day/trip</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkerType('MONTHLY')}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      workerType === 'MONTHLY'
                        ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#283128] ring-2 ring-[#3F6B3A]/20'
                        : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
                    }`}
                  >
                    <Calendar
                      className={`w-4 h-4 shrink-0 ${
                        workerType === 'MONTHLY' ? 'text-[#3F6B3A]' : 'text-[#65705F]'
                      }`}
                    />
                    <div>
                      <span className="font-bold text-xs block">Monthly Staff</span>
                      <span className="text-[10px] text-[#65705F]">Fixed salary</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Compensation Rate Card */}
              <div className="p-4 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
                    Worker Compensation Rate
                  </span>
                  {(workerType === 'DAILY' ? dailyWage : monthlySalary) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (workerType === 'DAILY') setDailyWage('')
                        else setMonthlySalary('')
                      }}
                      className="text-[11px] font-semibold text-[#B94A4A] hover:underline"
                    >
                      Clear Rate (Variable)
                    </button>
                  )}
                </div>

                {workerType === 'DAILY' ? (
                  <div>
                    <label className="block text-xs font-medium text-[#65705F] mb-1">
                      Standard Daily Wage Rate (₹ / day) (Optional)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="10"
                        min="0"
                        value={dailyWage}
                        onChange={(e) => setDailyWage(e.target.value)}
                        placeholder="e.g. 500 (leave blank if variable per trip/task)"
                        className="w-full pl-8 pr-4 py-2 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                      />
                      <span className="absolute left-3 top-2 text-sm text-[#65705F] font-bold">₹</span>
                    </div>
                    <p className="text-[11px] text-[#65705F] mt-1">
                      Optional default: will auto-fill when recording payments, but can be adjusted anytime.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#65705F] mb-1">
                      Fixed Monthly Salary (₹ / month) (Optional)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="100"
                        min="0"
                        value={monthlySalary}
                        onChange={(e) => setMonthlySalary(e.target.value)}
                        placeholder="e.g. 15000 (optional)"
                        className="w-full pl-8 pr-4 py-2 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                      />
                      <span className="absolute left-3 top-2 text-sm text-[#65705F] font-bold">₹</span>
                    </div>
                    <p className="text-[11px] text-[#65705F] mt-1">
                      Monthly compensation agreed with worker. Can be updated when salaries change.
                    </p>
                  </div>
                )}
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Worker Full Name *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Worker name..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs font-semibold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <User className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-[11px] text-[#B94A4A] mt-0.5">{fieldErrors.name[0]}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Phone Number (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <Phone className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Status Toggle */}
              <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-[#DDD8C9]">
                <div>
                  <span className="text-xs font-bold text-[#283128] block">Worker Employment Status</span>
                  <span className="text-[11px] text-[#65705F]">
                    {active ? 'Worker is actively employed' : 'Worker is inactive / on leave'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(!active)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                      : 'bg-[#F4EFE6] text-[#65705F] border border-[#DDD8C9]'
                  }`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 ${active ? 'text-[#3F6B3A]' : 'opacity-30'}`} />
                  <span>{active ? 'Active' : 'Inactive'}</span>
                </button>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Role Notes / Village Origin / Specialization
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Handpicking specialist, warehouse loading..."
                  className="w-full p-2.5 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Modal Actions */}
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
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#345830] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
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
