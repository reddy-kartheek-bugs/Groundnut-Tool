'use client'

import { useState, useTransition } from 'react'
import { Building2, CheckCircle2, Lock, User, Loader2, ArrowRight } from 'lucide-react'
import { acceptTenantInvitationAction } from '@/modules/tenants/actions'
import Link from 'next/link'

interface AcceptInvitationFormProps {
  token: string
  email: string
  tenantName: string
  role: string
}

export default function AcceptInvitationForm({
  token,
  email,
  tenantName,
  role,
}: AcceptInvitationFormProps) {
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (
      password.length < 8 ||
      password.length > 100 ||
      !/^(?=.*[A-Za-z])(?=.*\d)/.test(password)
    ) {
      setError('Password must be 8-100 characters with at least one letter and one number.')
      return
    }

    const fd = new FormData()
    fd.set('token', token)
    fd.set('name', name)
    fd.set('password', password)

    startTransition(async () => {
      const res = await acceptTenantInvitationAction(null, fd)
      if (res.success) {
        setIsSuccess(true)
      } else {
        setError(res.error || 'Failed to activate your account.')
      }
    })
  }

  if (isSuccess) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="w-14 h-14 bg-emerald-100 text-[#3F6B3A] rounded-full flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#283128]">Workspace Activated!</h2>
          <p className="text-xs text-[#65705F]">
            Your administrator account for <span className="font-semibold text-[#283128]">{tenantName}</span> is now active.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Workspace info pill */}
      <div className="p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#3F6B3A] text-white flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-bold text-[#283128]">{tenantName}</div>
          <div className="text-[11px] text-[#65705F]">
            Invited as: <span className="font-semibold text-[#3F6B3A]">{role}</span> ({email})
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#283128] mb-1">
          Your Full Name *
        </label>
        <div className="relative">
          <User className="w-4 h-4 absolute left-3 top-3 text-[#65705F]" />
          <input
            type="text"
            required
            placeholder="e.g. Ramesh Reddy"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-[#DDD8C9] rounded-xl focus:outline-hidden focus:border-[#3F6B3A] text-[#283128]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#283128] mb-1">
          Create Password *
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 absolute left-3 top-3 text-[#65705F]" />
          <input
            type="password"
            required
            minLength={8}
            maxLength={100}
            placeholder="Min 8 chars (letters + numbers)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-[#DDD8C9] rounded-xl focus:outline-hidden focus:border-[#3F6B3A] text-[#283128]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#283128] mb-1">
          Confirm Password *
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 absolute left-3 top-3 text-[#65705F]" />
          <input
            type="password"
            required
            placeholder="Re-type password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-[#DDD8C9] rounded-xl focus:outline-hidden focus:border-[#3F6B3A] text-[#283128]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending || !name || !password}
        className="w-full py-2.5 px-4 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Activating Account...</span>
          </>
        ) : (
          <span>Activate Account & Join Workspace</span>
        )}
      </button>
    </form>
  )
}
