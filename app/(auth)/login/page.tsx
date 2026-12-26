'use client'

import { useActionState, useState } from 'react'
import { loginAction } from '@/modules/auth/actions'
import { KeyRound, Lock, Mail, Store } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import LanguageSwitcher from '@/components/language-switcher'

const SHOW_DEMO_CREDENTIALS = process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS !== 'false'
const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL || 'admin@groundnut.com'
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD || 'admin123'

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { t } = useTranslation()

  const handleFillDemo = () => {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
  }

  return (
    <div className="min-h-screen bg-[#F7F4EA] text-[#283128] flex flex-col justify-center items-center px-4 py-8 relative">
      {/* Top Language Switcher */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <LanguageSwitcher variant="dropdown" showIcon={true} />
      </div>

      <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 sm:p-8 shadow-xs">
        {/* Header / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#3F6B3A] text-white mb-3 shadow-xs">
            <Store className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight">{t.common.appName}</h1>
          <p className="text-sm text-[#65705F] mt-1">{t.common.groundnutPlatformSubtitle}</p>
        </div>

        {/* Global Error Banner */}
        {state?.error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
            <span className="font-semibold shrink-0">{t.common.loginErrorPrefix}</span>
            <span>{state.error}</span>
          </div>
        )}

        {/* Form */}
        <form action={formAction} className="space-y-5">
          {/* Email field */}
          <div>
            <label className="block text-xs font-bold text-[#65705F] uppercase tracking-wider mb-2">
              {t.common.emailAddress}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <Mail className="w-5 h-5" />
              </div>
              <input
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="name@business.com"
                className="w-full pl-11 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A] focus:border-transparent text-sm transition-all"
              />
            </div>
            {state?.fieldErrors?.email && (
              <p className="mt-1.5 text-xs text-red-700 font-medium">{state.fieldErrors.email[0]}</p>
            )}
          </div>

          {/* Password field */}
          <div>
            <label className="block text-xs font-bold text-[#65705F] uppercase tracking-wider mb-2">
              {t.common.password}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <Lock className="w-5 h-5" />
              </div>
              <input
                type="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A] focus:border-transparent text-sm transition-all"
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
                {t.common.loggingIn}
              </span>
            ) : (
              t.common.signInToApp
            )}
          </button>
        </form>

        {/* Temporary Demo Credentials Card */}
        {SHOW_DEMO_CREDENTIALS && (
          <div className="mt-6 p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-3">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 p-1.5 rounded-lg bg-[#C8943D]/15 text-[#8A5A32] shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#283128] uppercase tracking-wider">
                  {t.common.demoAccessTitle}
                </p>
                <p className="text-xs text-[#65705F] mt-0.5 leading-relaxed">
                  {t.common.demoAccessSubtitle}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-lg p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#65705F]">{t.common.demoEmailLabel}</span>
                <code className="font-mono font-semibold text-[#283128] select-all">{DEMO_EMAIL}</code>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#65705F]">{t.common.demoPasswordLabel}</span>
                <code className="font-mono font-semibold text-[#283128] select-all">{DEMO_PASSWORD}</code>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFillDemo}
              className="w-full py-2.5 px-3 bg-[#FFFDF7] hover:bg-[#DDD8C9]/40 border border-[#DDD8C9] text-[#3F6B3A] font-semibold rounded-lg text-xs transition-colors cursor-pointer"
            >
              {t.common.fillDemoCredentials}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
