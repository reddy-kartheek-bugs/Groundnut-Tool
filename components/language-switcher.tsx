'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Languages, ChevronDown, Check } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { type Locale, localeOptions } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'
import CustomSelect from '@/components/ui/custom-select'

interface LanguageSwitcherProps {
  className?: string
  variant?: 'dropdown' | 'pill' | 'select'
  showIcon?: boolean
}

export default function LanguageSwitcher({
  className,
  variant = 'dropdown',
  showIcon = true,
}: LanguageSwitcherProps) {
  const { locale, setLocale, isPending } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Close dropdown on Escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const currentOption = localeOptions.find((opt) => opt.code === locale) || localeOptions[0]

  if (variant === 'select') {
    return (
      <div className={cn('relative inline-flex items-center min-w-[140px]', className)}>
        <CustomSelect
          value={locale}
          onChange={(val) => setLocale(val as Locale)}
          disabled={isPending}
          size="sm"
          options={localeOptions.map((opt) => ({
            value: opt.code,
            label: opt.nativeLabel,
            subtitle: `${opt.label}${opt.region ? ` • ${opt.region}` : ''}`,
          }))}
        />
      </div>
    )
  }

  if (variant === 'pill') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-1 bg-[#F7F4EA] p-1 rounded-xl border border-[#DDD8C9] shadow-2xs',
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
                  ? 'bg-[#3F6B3A] text-white shadow-2xs'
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

  // Default: Dropdown Section
  return (
    <div ref={containerRef} className={cn('relative inline-block text-left', className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={isPending}
        className={cn(
          'inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] text-[#283128] hover:bg-[#F7F4EA] hover:border-[#3F6B3A]/60 shadow-2xs transition-all cursor-pointer select-none',
          isOpen && 'border-[#3F6B3A] ring-2 ring-[#3F6B3A]/15 bg-[#F7F4EA]',
          isPending && 'opacity-70'
        )}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {showIcon && <Languages className="w-3.5 h-3.5 text-[#3F6B3A]" />}
        <span className="font-bold text-[#283128]">{currentOption.nativeLabel}</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[#65705F] transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Language selection"
          className="absolute right-0 top-full mt-1.5 z-50 w-56 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-md p-1.5 space-y-1 origin-top-right focus:outline-hidden"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase text-[#65705F] border-b border-[#DDD8C9]/60 flex items-center justify-between">
            <span>Language / ಭಾಷೆ / ભાષા</span>
            <Languages className="w-3 h-3 text-[#3F6B3A]" />
          </div>
          {localeOptions.map((opt) => {
            const isActive = locale === opt.code
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  setLocale(opt.code)
                  setIsOpen(false)
                }}
                disabled={isPending}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition-all cursor-pointer select-none',
                  isActive
                    ? 'bg-[#3F6B3A] text-white shadow-2xs'
                    : 'text-[#283128] hover:bg-[#F7F4EA]'
                )}
              >
                <div className="flex flex-col">
                  <span
                    className={cn(
                      'font-bold text-xs',
                      isActive ? 'text-white' : 'text-[#283128]'
                    )}
                  >
                    {opt.nativeLabel}
                  </span>
                  <span
                    className={cn(
                      'text-[10px]',
                      isActive ? 'text-white/80' : 'text-[#65705F]'
                    )}
                  >
                    {opt.label} {opt.region ? `• ${opt.region}` : ''}
                  </span>
                </div>
                {isActive && <Check className="w-4 h-4 text-white shrink-0 ml-2" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
