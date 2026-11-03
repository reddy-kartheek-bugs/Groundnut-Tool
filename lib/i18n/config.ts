export type Locale = 'en' | 'te' | 'kn' | 'gu'

export const defaultLocale: Locale = 'en'
export const supportedLocales: Locale[] = ['en', 'te', 'kn', 'gu']

export const LOCALE_COOKIE_NAME = 'farmsaas_locale'
export const LOCALE_STORAGE_KEY = 'farmsaas_locale'

export interface LocaleOption {
  code: Locale
  label: string
  nativeLabel: string
  region?: string
}

export const localeOptions: LocaleOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', region: 'Universal' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', region: 'ఆంధ్రప్రదేశ్ & తెలంగాణ' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', region: 'ಕರ್ನಾಟಕ' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', region: 'ગુજરાત' },
]

export function isValidLocale(locale: unknown): locale is Locale {
  return typeof locale === 'string' && supportedLocales.includes(locale as Locale)
}
