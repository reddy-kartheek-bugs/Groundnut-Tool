'use client'

import React from 'react'
import { Languages } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { type Locale, localeOptions } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

interface LanguageSwitcherProps {
  className?: string
  variant?: 'pill' | 'compact' | 'select'
  showIcon?: boolean
}

export default function LanguageSwitcher({
  className,
  variant = 'pill',
  showIcon = true,
}: LanguageSwitcherProps) {
  const { locale, setLocale, isPending } = useTranslation()

  if (variant === 'select') {
    return (
      <div className={cn('relative inline-flex items-center', className)}>
        {showIcon && <Languages className="w-4 h-4 text-[#65705F] absolute left-2.5 pointer-events-none" />}
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          disabled={isPending}
          className={cn(
            'bg-[#FFFDF7] border border-[#DDD8C9] text-[#283128] text-xs font-semibold rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] cursor-pointer appearance-none pr-8',
            showIcon ? 'pl-8' : 'pl-3',
            isPending && 'opacity-60 cursor-wait'
          )}
          aria-label="Select application language"
        >
          {localeOptions.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.nativeLabel} ({opt.label})
            </option>
          ))}
        </select>
        <span className="absolute right-2.5 pointer-events-none text-[10px] text-[#65705F]">▼</span>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 bg-[#F7F4EA] p-1 rounded-xl border border-[#DDD8C9] shadow-xs',
        isPending && 'opacity-70',
        className
      )}
      role="group"
      aria-label="Language selection"
    >
      {showIcon && (
        <span className="px-1.5 text-[#65705F]">
          <Languages className="w-3.5 h-3.5" />
        </span>
      )}
      {localeOptions.map((opt) => {
        const isActive = locale === opt.code
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            disabled={isPending}
            className={cn(
              'px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer select-none',
              isActive
                ? 'bg-[#3F6B3A] text-white shadow-xs'
                : 'text-[#65705F] hover:text-[#283128] hover:bg-[#FFFDF7]/60'
            )}
            title={`Switch to ${opt.label}`}
            aria-pressed={isActive}
          >
            {opt.nativeLabel}
          </button>
        )
      })}
    </div>
  )
}
