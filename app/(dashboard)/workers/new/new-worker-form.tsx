'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  HardHat,
  User,
  Phone,
  IndianRupee,
  Loader2,
  AlertCircle,
  Calendar,
  Clock,
} from 'lucide-react'
import { createWorkerAction } from '@/modules/workforce/actions'

export function NewWorkerForm() {
  const router = useRouter()
  const [workerType, setWorkerType] = useState<'DAILY' | 'MONTHLY'>('DAILY')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [dailyWage, setDailyWage] = useState('')
  const [monthlySalary, setMonthlySalary] = useState('')
  const [notes, setNotes] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    if (!name.trim()) {
      setError('Please enter the worker name.')
      return
    }

    if (workerType === 'MONTHLY' && (!monthlySalary || parseFloat(monthlySalary) <= 0)) {
      setError('Please enter a valid monthly salary for monthly workers.')
      return
    }

    setLoading(true)

    const formData = new FormData()
    formData.append('name', name.trim())
    if (phone.trim()) formData.append('phone', phone.trim())
    formData.append('workerType', workerType)
    if (workerType === 'DAILY' && dailyWage) {
      formData.append('dailyWage', dailyWage)
    }
    if (workerType === 'MONTHLY' && monthlySalary) {
      formData.append('monthlySalary', monthlySalary)
    }
    if (notes.trim()) formData.append('notes', notes.trim())

    const res = await createWorkerAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
      if (res.fieldErrors) setFieldErrors(res.fieldErrors)
    } else if (res?.workerId) {
      router.push(`/workers/${res.workerId}`)
      router.refresh()
    } else {
      router.push('/workers')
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

      {/* Main Details Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <HardHat className="w-5 h-5 text-[#3F6B3A]" />
          Worker Profile & Classification
        </h2>

        {/* Worker Type Selector */}
        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
            Worker Type *
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setWorkerType('DAILY')}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                workerType === 'DAILY'
                  ? 'border-[#C8943D] bg-[#FAF4E6] text-[#283128] ring-2 ring-[#C8943D]/30'
                  : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  workerType === 'DAILY' ? 'bg-[#C8943D] text-white' : 'bg-[#F7F4EA] text-[#65705F]'
                }`}
              >
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-sm block">Daily-Wage Worker</span>
                <span className="text-[11px] text-[#65705F]">
                  Village trips, bag loading, mill processing & grading
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setWorkerType('MONTHLY')}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                workerType === 'MONTHLY'
                  ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#283128] ring-2 ring-[#3F6B3A]/30'
                  : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  workerType === 'MONTHLY' ? 'bg-[#3F6B3A] text-white' : 'bg-[#F7F4EA] text-[#65705F]'
                }`}
              >
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="font-extrabold text-sm block">Monthly-Salary Staff</span>
                <span className="text-[11px] text-[#65705F]">
                  Permanent warehouse managers, mill supervisors & staff
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Worker Name & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              Worker Full Name *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar, Srinivas..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
              <User className="w-4 h-4 text-[#65705F] absolute left-3.5 top-3 pointer-events-none" />
            </div>
            {fieldErrors.name && (
              <p className="text-xs text-[#B94A4A] mt-1">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              Phone Number (Optional)
            </label>
            <div className="relative">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
              <Phone className="w-4 h-4 text-[#65705F] absolute left-3.5 top-3 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Compensation Fields based on Type */}
        <div className="p-4 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-3">
          <span className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
            <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
            Compensation Rate
          </span>

          {workerType === 'DAILY' ? (
            <div>
              <label className="block text-xs font-medium text-[#65705F] mb-1">
                Standard Daily Wage Rate (₹ / day) (Optional default)
              </label>
              <div className="relative max-w-xs">
                <input
                  type="number"
                  step="10"
                  min="0"
                  value={dailyWage}
                  onChange={(e) => setDailyWage(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full pl-8 pr-4 py-2 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
                <span className="absolute left-3 top-2 text-sm text-[#65705F] font-bold">₹</span>
              </div>
              <p className="text-[11px] text-[#65705F] mt-1">
                Can also be logged dynamically with each individual wage payment or trip.
              </p>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[#65705F] mb-1">
                Fixed Monthly Salary (₹ / month) *
              </label>
              <div className="relative max-w-xs">
                <input
                  type="number"
                  step="100"
                  min="1"
                  required
                  value={monthlySalary}
                  onChange={(e) => setMonthlySalary(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full pl-8 pr-4 py-2 rounded-xl border border-[#DDD8C9] bg-white text-sm font-bold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
                <span className="absolute left-3 top-2 text-sm text-[#65705F] font-bold">₹</span>
              </div>
              <p className="text-[11px] text-[#65705F] mt-1">
                Fixed salary payable at the end of each calendar month.
              </p>
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
            Role Notes / Village Origin / Specialization
          </label>
          <div className="relative">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Skilled in kernel handpicking; usually joins village procurement trips with driver..."
              className="w-full p-3 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            />
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href="/workers"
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
              <span>Saving Worker...</span>
            </>
          ) : (
            <span>Save Worker</span>
          )}
        </button>
      </div>
    </form>
  )
}
