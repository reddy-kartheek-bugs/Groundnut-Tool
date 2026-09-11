'use client'

import { useActionState } from 'react'
import { loginAction } from '@/modules/auth/actions'
import { Lock, Mail, Store } from 'lucide-react'

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null)

  return (
    <div className="min-h-screen bg-[#F7F4EA] text-[#283128] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Header / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#3F6B3A] text-white mb-3 shadow-xs">
            <Store className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight">Groundnut SaaS</h1>
          <p className="text-sm text-[#65705F] mt-1">Procurement, Stock & Credit Management</p>
        </div>

        {/* Global Error Banner */}
        {state?.error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
            <span className="font-semibold shrink-0">Error:</span>
            <span>{state.error}</span>
          </div>
        )}

        {/* Form */}
        <form action={formAction} className="space-y-5">
          {/* Email field */}
          <div>
            <label className="block text-xs font-bold text-[#65705F] uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <Mail className="w-5 h-5" />
              </div>
              <input
                type="email"
                name="email"
                required
                defaultValue="admin@groundnut.com"
                placeholder="owner@groundnut.com"
                className="w-full pl-11 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] focus:border-transparent text-sm transition-all"
              />
            </div>
            {state?.fieldErrors?.email && (
              <p className="mt-1.5 text-xs text-red-700 font-medium">{state.fieldErrors.email[0]}</p>
            )}
          </div>

          {/* Password field */}
          <div>
            <label className="block text-xs font-bold text-[#65705F] uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <Lock className="w-5 h-5" />
              </div>
              <input
                type="password"
                name="password"
                required
                defaultValue="admin123"
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] focus:border-transparent text-sm transition-all"
              />
            </div>
            {state?.fieldErrors?.password && (
              <p className="mt-1.5 text-xs text-red-700 font-medium">{state.fieldErrors.password[0]}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3.5 px-4 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl shadow-xs active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center text-sm cursor-pointer"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Logging in...
              </span>
            ) : (
              'Sign In to App'
            )}
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-[#65705F]">
          Single-tenant V1 · Groundnut Procurement Platform
        </div>
      </div>
    </div>
  )
}
