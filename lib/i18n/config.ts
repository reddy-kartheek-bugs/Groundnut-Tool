export type Locale = 'en' | 'te' | 'kn' | 'gu'

export const defaultLocale: Locale = 'en'
export const supportedLocales: Locale[] = ['en', 'te', 'kn', 'gu']

export const LOCALE_COOKIE_NAME = 'farmsaas_locale'
export const LOCALE_STORAGE_KEY = 'farmsaas_locale'

export interface LocaleOption {
  code: Locale
  label: string
  nativeLabel: string
}

export const localeOptions: LocaleOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી' },
]

export function isValidLocale(locale: unknown): locale is Locale {
  return typeof locale === 'string' && supportedLocales.includes(locale as Locale)
}
