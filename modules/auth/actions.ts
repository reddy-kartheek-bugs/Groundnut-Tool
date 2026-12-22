'use server'

import bcrypt from 'bcryptjs'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { loginSchema } from './rules'
import { getUserByEmail } from './queries'
import { createSession, destroySession } from '@/lib/auth'
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '@/lib/rate-limit'
import { recordAuditLog } from '@/modules/audit/service'
import { getSession } from '@/lib/auth'

// Precomputed constant bcrypt hash for timing attack mitigation (CWE-208)
const DUMMY_BCRYPT_HASH = '$2a$10$e8wD1o5mYx5G9y4bH3fQoeQz7aO7uM9c1aP1kE2gR3tY5uI7oP9sK'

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

  // 1. Enforce per-IP + email rate limiting (both in-memory and shared via DB AuditLog)
  const windowMs = 15 * 60 * 1000
  const windowStart = new Date(Date.now() - windowMs)
  const rateCheck = checkRateLimit(rateLimitKey)

  // Reset shared failure count at the most recent successful LOGIN within the 15-min window
  const lastSuccess = await db.auditLog.findFirst({
    where: {
      action: 'LOGIN',
      actorEmail: { equals: email, mode: 'insensitive' },
      createdAt: { gte: windowStart },
    },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })
  const cutoff =
    lastSuccess?.createdAt && lastSuccess.createdAt > windowStart
      ? lastSuccess.createdAt
      : windowStart

  const recentEmailFailures = await db.auditLog.findMany({
    where: {
      action: 'LOGIN_FAILED',
      actorEmail: { equals: email, mode: 'insensitive' },
      createdAt: { gte: cutoff },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { createdAt: true, metadata: true },
  })

  // Scope shared count by clientIp so attackers from other IPs cannot lock out a user globally
  const sameIpFailures = recentEmailFailures.filter((entry) => {
    const meta = entry.metadata as { clientIp?: unknown } | null
    return meta?.clientIp === clientIp
  })

  if (!rateCheck.allowed || sameIpFailures.length >= 5) {
    let retryAfterSec = rateCheck.retryAfterSec
    if (!retryAfterSec && sameIpFailures.length >= 5) {
      const oldestBlocking = sameIpFailures[4]
      retryAfterSec = Math.max(
        1,
        Math.ceil((oldestBlocking.createdAt.getTime() + windowMs - Date.now()) / 1000)
      )
    }
    return {
      error: `Too many failed login attempts. Please try again in ${retryAfterSec || 900} seconds.`,
    }
  }

  let userRole: 'ADMIN' | 'DATA_ENTRY' = 'ADMIN'

  try {
    const user = await getUserByEmail(email)

    if (!user) {
      // Execute dummy bcrypt comparison to neutralize response timing discrepancy (CWE-208)
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH)
      recordFailedAttempt(rateLimitKey)
      await recordAuditLog({
        actor: { name: email, email },
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        description: `Failed login attempt with non-existent email: ${email}`,
        metadata: { clientIp, reason: 'USER_NOT_FOUND' },
      })
      return {
        error: 'Invalid email address or password.',
      }
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash)

    if (!passwordsMatch) {
      recordFailedAttempt(rateLimitKey)
      await recordAuditLog({
        actor: { id: user.id, name: user.name, email: user.email, role: user.role },
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        entityId: user.id,
        description: `Failed login attempt (incorrect password) for ${email}`,
        metadata: { clientIp, reason: 'INVALID_PASSWORD' },
      })
      return {
        error: 'Invalid email address or password.',
      }
    }

    if (!user.isActive) {
      await recordAuditLog({
        actor: { id: user.id, name: user.name, email: user.email, role: user.role },
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        entityId: user.id,
        description: `Login rejected for deactivated account: ${user.email}`,
        metadata: { clientIp, reason: 'ACCOUNT_DEACTIVATED' },
      })
      return {
        error: 'Your account has been deactivated. Please contact an administrator.',
      }
    }

    // Reset rate limit on successful credentials
    resetRateLimit(rateLimitKey)

    userRole = user.role as 'ADMIN' | 'DATA_ENTRY'
    await createSession(user.id, user.email, user.name, userRole, user.tokenVersion)

    await recordAuditLog({
      actor: { id: user.id, name: user.name, email: user.email, role: userRole },
      action: 'LOGIN',
      entityType: 'AUTH',
      entityId: user.id,
      description: `User ${user.name} logged in successfully`,
      metadata: { clientIp },
    })
  } catch (error) {
    const err = error as { code?: string; message?: string }
    const isConnectionError =
      err?.code === 'P1001' ||
      err?.code === 'P2024' ||
      err?.message?.includes("Can't reach database server") ||
      err?.message?.includes('Timed out') ||
      err?.message?.includes('Closed')

    if (isConnectionError) {
      console.warn('[AUTH] Database connection timeout during login action.')
      return {
        error: 'Database is waking up. Please wait a few seconds and try again.',
      }
    }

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
  try {
    const session = await getSession()
    if (session) {
      // Server-side session revocation: atomically increment tokenVersion in DB to invalidate copied/replayed JWTs
      try {
        await db.user.update({
          where: { id: session.userId },
          data: { tokenVersion: { increment: 1 } },
        })
      } catch (tokenErr) {
        console.error('[AUTH] Failed to increment tokenVersion on logout:', tokenErr)
      }

      await recordAuditLog({
        actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
        action: 'LOGOUT',
        entityType: 'AUTH',
        entityId: session.userId,
        description: `User ${session.name} logged out (sessions revoked server-side)`,
      })
    }
  } catch {
    // Ignore error before redirect
  }
  await destroySession()
  redirect('/login')
}

