import { cookies } from 'next/headers'
import { type Locale, defaultLocale, isValidLocale, LOCALE_COOKIE_NAME } from './config'
import { translate, messages } from '@/messages'
import type { TranslationFunction } from './context'

export async function getLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies()
    const localeCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value
    if (isValidLocale(localeCookie)) {
      return localeCookie
    }
  } catch {
    // If called outside request context, safely return default
  }
  return defaultLocale
}

export async function getTranslations() {
  const locale = await getLocale()
  const currentMessages = messages[locale] || messages[defaultLocale]
  const fn = (key: string, params?: Record<string, string | number>) => translate(locale, key, params)
  const t = Object.assign(fn, currentMessages) as TranslationFunction

  return {
    t,
    locale,
    messages: currentMessages,
  }
}
