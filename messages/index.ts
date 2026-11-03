import { en, type Messages } from './en'
import { te } from './te'
import { kn } from './kn'
import { gu } from './gu'
import { type Locale, defaultLocale } from '@/lib/i18n/config'

export const messages: Record<Locale, Messages> = {
  en,
  te,
  kn,
  gu,
}

export type { Messages }

/**
 * Resolves a nested translation key (e.g. 'common.save' or 'navigation.dashboard')
 * with automatic fallback to English and parameter interpolation (e.g. { count: 5 }).
 */
export function translate(
  locale: Locale = defaultLocale,
  key: string,
  params?: Record<string, string | number>
): string {
  const parts = key.split('.')
  const currentLocale = messages[locale] ? locale : defaultLocale

  // Attempt to resolve key in current locale
  let result: unknown = messages[currentLocale]
  for (const part of parts) {
    if (result && typeof result === 'object' && part in (result as Record<string, unknown>)) {
      result = (result as Record<string, unknown>)[part]
    } else {
      result = undefined
      break
    }
  }

  // Fallback to English if not found or empty
  if (result === undefined || result === '') {
    let fallbackResult: unknown = messages[defaultLocale]
    for (const part of parts) {
      if (fallbackResult && typeof fallbackResult === 'object' && part in (fallbackResult as Record<string, unknown>)) {
        fallbackResult = (fallbackResult as Record<string, unknown>)[part]
      } else {
        fallbackResult = undefined
        break
      }
    }
    result = fallbackResult
  }

  // If still not found, return humanized last part of key rather than raw key
  if (result === undefined || typeof result !== 'string') {
    const lastPart = parts[parts.length - 1] || key
    return lastPart
  }

  // Param interpolation: replace {paramName} with value
  if (params) {
    return result.replace(/\{(\w+)\}/g, (_, paramName) => {
      return paramName in params ? String(params[paramName]) : `{${paramName}}`
    })
  }

  return result
}
