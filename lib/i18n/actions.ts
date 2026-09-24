'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { type Locale, isValidLocale, defaultLocale, LOCALE_COOKIE_NAME } from './config'

export async function setLocaleAction(newLocale: Locale) {
  const targetLocale = isValidLocale(newLocale) ? newLocale : defaultLocale
  const cookieStore = await cookies()
  
  // Set cookie with 1-year duration
  cookieStore.set(LOCALE_COOKIE_NAME, targetLocale, {
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })

  // Revalidate entire app to refresh server components
  revalidatePath('/', 'layout')
  
  return { success: true, locale: targetLocale }
}
