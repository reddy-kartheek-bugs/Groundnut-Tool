'use client'

import { useState, useTransition } from 'react'
import { CheckCircle2, Lock, Loader2, ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react'
import { completePasswordResetAction } from '@/modules/auth/password-reset'
import Link from 'next/link'

interface ResetPasswordFormProps {
  token: string
  userName: string
  userEmail: string
}

export default function ResetPasswordForm({
  token,
  userName,
  userEmail,
}: ResetPasswordFormProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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

    startTransition(async () => {
      const res = await completePasswordResetAction(token, password)
      if (res.success) {
        setIsSuccess(true)
      } else {
        setError(res.error || 'Failed to update your password.')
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
          <h2 className="text-xl font-bold text-[#283128]">Password Reset Complete!</h2>
          <p className="text-xs text-[#65705F] max-w-sm mx-auto">
            Your new password has been set. All previous login sessions have been invalidated for security.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <span>Sign In to Your Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Target Account Pill */}
      <div className="p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#3F6B3A] text-white flex items-center justify-center shrink-0">
          <KeyRound className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#283128] truncate">{userName}</div>
          <div className="text-[11px] text-[#65705F] truncate">{userEmail}</div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* New Password */}
      <div>
        <label className="block text-xs font-semibold text-[#283128] mb-1">
          New Password *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#65705F]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            maxLength={100}
            placeholder="Min 8 chars (letters + numbers)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-xs pl-9 pr-10 py-2.5 bg-white border border-[#DDD8C9] rounded-xl focus:outline-hidden focus:border-[#3F6B3A] focus:ring-1 focus:ring-[#3F6B3A]"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#65705F] hover:text-[#283128] cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Confirm Password */}
      <div>
        <label className="block text-xs font-semibold text-[#283128] mb-1">
          Confirm New Password *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#65705F]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            maxLength={100}
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2.5 bg-white border border-[#DDD8C9] rounded-xl focus:outline-hidden focus:border-[#3F6B3A] focus:ring-1 focus:ring-[#3F6B3A]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full mt-2 py-2.5 px-4 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Updating Password...</span>
          </>
        ) : (
          <span>Set New Password</span>
        )}
      </button>
    </form>
  )
}

