'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { type Locale, defaultLocale, isValidLocale, LOCALE_COOKIE_NAME, LOCALE_STORAGE_KEY } from './config'
import { translate, messages, type Messages } from '@/messages'
import { setLocaleAction } from './actions'

export type TranslationFunction = ((key: string, params?: Record<string, string | number>) => string) & Messages

interface I18nContextType {
  locale: Locale
  setLocale: (newLocale: Locale) => void
  t: TranslationFunction
  isPending: boolean
  isTelugu: boolean
  messages: Messages
}

const I18nContext = createContext<I18nContextType | null>(null)

export function I18nProvider({
  initialLocale = defaultLocale,
  children,
}: {
  initialLocale?: Locale
  children: React.ReactNode
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  // On initial mount, sync with localStorage if available and different
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
      if (isValidLocale(stored) && stored !== initialLocale) {
        startTransition(() => {
          setLocaleState(stored)
        })
        // Also update cookie in background if out of sync
        setLocaleAction(stored)
      }
    } catch {
      // Ignore if localStorage unavailable
    }
  }, [initialLocale])

  const setLocale = useCallback(
    (newLocale: Locale) => {
      if (!isValidLocale(newLocale) || newLocale === locale) return

      // 1. Update React state immediately for instant client feedback
      setLocaleState(newLocale)

      // 2. Persist to localStorage for PWA / offline support
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, newLocale)
      } catch {
        // Ignore
      }

      // 3. Set cookie on client for immediate document access
      if (typeof document !== 'undefined') {
        document.cookie = `${LOCALE_COOKIE_NAME}=${newLocale}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`
      }

      // 4. Update server cookie & refresh Server Components via transition
      startTransition(async () => {
        await setLocaleAction(newLocale)
        router.refresh()
      })
    },
    [locale, router]
  )

  const currentMessages = messages[locale] || messages[defaultLocale]

  const t = useMemo(() => {
    const fn = (key: string, params?: Record<string, string | number>) => {
      return translate(locale, key, params)
    }
    return Object.assign(fn, currentMessages) as TranslationFunction
  }, [locale, currentMessages])

  const value: I18nContextType = {
    locale,
    setLocale,
    t,
    isPending,
    isTelugu: locale === 'te',
    messages: currentMessages,
  }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useTranslation() {
  const context = useContext(I18nContext)
  if (!context) {
    const fallbackMessages = messages[defaultLocale]
    const fn = (key: string, params?: Record<string, string | number>) => translate(defaultLocale, key, params)
    const fallbackT = Object.assign(fn, fallbackMessages) as TranslationFunction
    return {
      locale: defaultLocale,
      setLocale: () => {},
      t: fallbackT,
      isPending: false,
      isTelugu: false,
      messages: fallbackMessages,
    }
  }
  return context
}

export function useLocale() {
  const { locale } = useTranslation()
  return locale
}
