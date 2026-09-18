'use server'

import bcrypt from 'bcryptjs'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { loginSchema } from './rules'
import { getUserByEmail } from './queries'
import { createSession, destroySession } from '@/lib/auth'
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '@/lib/rate-limit'

export type AuthState = {
  error?: string
  fieldErrors?: {
    email?: string[]
    password?: string[]
  }
  success?: boolean
}

export async function loginAction(prevState: AuthState | null, formData: FormData): Promise<AuthState> {
  const rawData = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const validated = loginSchema.safeParse(rawData)

  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const { email, password } = validated.data

  let clientIp = '127.0.0.1'
  try {
    const headerStore = await headers()
    clientIp =
      headerStore.get('x-forwarded-for')?.split(',')[0].trim() ||
      headerStore.get('x-real-ip') ||
      '127.0.0.1'
  } catch {
    clientIp = '127.0.0.1'
  }
  const rateLimitKey = `${clientIp}:${email.toLowerCase()}`

  // 1. Enforce rate limiting against repeated brute force attempts
  const rateCheck = checkRateLimit(rateLimitKey)
  if (!rateCheck.allowed) {
    return {
      error: `Too many failed login attempts. Please try again in ${rateCheck.retryAfterSec || 900} seconds.`,
    }
  }

  let userRole: 'ADMIN' | 'DATA_ENTRY' = 'ADMIN'

  try {
    const user = await getUserByEmail(email)

    if (!user) {
      recordFailedAttempt(rateLimitKey)
      return {
        error: 'Invalid email address or password.',
      }
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash)

    if (!passwordsMatch) {
      recordFailedAttempt(rateLimitKey)
      return {
        error: 'Invalid email address or password.',
      }
    }

    if (!user.isActive) {
      return {
        error: 'Your account has been deactivated. Please contact an administrator.',
      }
    }

    // Reset rate limit on successful credentials
    resetRateLimit(rateLimitKey)

    userRole = user.role as 'ADMIN' | 'DATA_ENTRY'
    await createSession(user.id, user.email, user.name, userRole, user.tokenVersion)
  } catch (error) {
    console.error('Login action error:', error)
    return {
      error: 'An unexpected error occurred during login. Please try again.',
    }
  }

  // Redirect role appropriately: ADMIN to Dashboard, DATA_ENTRY to Purchases
  if (userRole === 'DATA_ENTRY') {
    redirect('/purchases')
  } else {
    redirect('/')
  }
}

export async function logoutAction() {
  await destroySession()
  redirect('/login')
}
