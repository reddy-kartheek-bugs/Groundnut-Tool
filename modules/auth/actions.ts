'use server'

import bcrypt from 'bcryptjs'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { loginSchema } from './rules'
import { getUserAuthByEmail } from './queries'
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
    const forwardedChain = headerStore.get('x-forwarded-for')
    const lastForwardedHop = forwardedChain
      ? forwardedChain
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean)
          .pop() || ''
      : ''
    clientIp =
      headerStore.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
      headerStore.get('x-real-ip')?.trim() ||
      lastForwardedHop ||
      '127.0.0.1'
  } catch {
    clientIp = '127.0.0.1'
  }
  const normalizedEmail = email.toLowerCase()
  const rateLimitKey = `${clientIp}:${normalizedEmail}`
  const ipRateLimitKey = `ip:${clientIp}`

  // 1. Enforce per-IP and per-IP+email rate limiting (in-memory + shared via DB AuditLog)
  const windowMs = 15 * 60 * 1000
  const windowStart = new Date(Date.now() - windowMs)
  const rateCheck = checkRateLimit(rateLimitKey)
  const ipRateCheck = checkRateLimit(ipRateLimitKey, { maxAttempts: 20 })

  // Reset shared per-account failure count at the most recent successful LOGIN within the 15-min window
  const lastSuccess = await db.auditLog.findFirst({
    where: {
      action: 'LOGIN',
      actorEmail: { equals: normalizedEmail, mode: 'insensitive' },
      createdAt: { gte: windowStart },
    },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })
  const cutoff =
    lastSuccess?.createdAt && lastSuccess.createdAt > windowStart
      ? lastSuccess.createdAt
      : windowStart

  const [sameIpEmailFailures, sameIpTotalFailures] = await Promise.all([
    db.auditLog.findMany({
      where: {
        action: 'LOGIN_FAILED',
        actorEmail: { equals: normalizedEmail, mode: 'insensitive' },
        createdAt: { gte: cutoff },
        metadata: { path: ['clientIp'], equals: clientIp },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { createdAt: true },
    }),
    db.auditLog.count({
      where: {
        action: 'LOGIN_FAILED',
        createdAt: { gte: windowStart },
        metadata: { path: ['clientIp'], equals: clientIp },
      },
    }),
  ])

  if (!rateCheck.allowed || !ipRateCheck.allowed || sameIpEmailFailures.length >= 5 || sameIpTotalFailures >= 20) {
    let retryAfterSec = rateCheck.retryAfterSec || ipRateCheck.retryAfterSec
    if (!retryAfterSec && sameIpEmailFailures.length >= 5) {
      const oldestBlocking = sameIpEmailFailures[4]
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
  let redirectTarget = '/'

  try {
    const user = await getUserAuthByEmail(normalizedEmail)

    if (!user) {
      // Execute dummy bcrypt comparison to neutralize response timing discrepancy (CWE-208)
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH)
      recordFailedAttempt(rateLimitKey)
      recordFailedAttempt(ipRateLimitKey)
      await recordAuditLog({
        tenantId: null,
        actor: { name: normalizedEmail, email: normalizedEmail },
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        description: `Failed login attempt for unrecognized account`,
        metadata: { clientIp, reason: 'USER_NOT_FOUND' },
      })
      return {
        error: 'Invalid email address or password.',
      }
    }

    const passwordsMatch = await bcrypt.compare(password, user.passwordHash)

    if (!passwordsMatch) {
      recordFailedAttempt(rateLimitKey)
      recordFailedAttempt(ipRateLimitKey)
      await recordAuditLog({
        tenantId: null,
        actor: { id: user.id, name: user.name, email: user.email, role: user.role },
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        entityId: user.id,
        description: `Failed login attempt (incorrect password) for ${user.email}`,
        metadata: { clientIp, reason: 'INVALID_PASSWORD' },
      })
      return {
        error: 'Invalid email address or password.',
      }
    }

    if (!user.isActive) {
      await recordAuditLog({
        tenantId: null,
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

    const activeMembership = user.memberships[0]
    if (!activeMembership && !user.isPlatformAdmin) {
      await recordAuditLog({
        tenantId: null,
        actor: { id: user.id, name: user.name, email: user.email, role: user.role },
        action: 'LOGIN_FAILED',
        entityType: 'AUTH',
        entityId: user.id,
        description: `Login rejected: no active business workspace membership for ${user.email}`,
        metadata: { clientIp, reason: 'NO_ACTIVE_WORKSPACE' },
      })
      return {
        error: 'Your business workspace is inactive or not assigned. Please contact support.',
      }
    }

    // Reset per-account rate limit on successful credentials
    resetRateLimit(rateLimitKey)

    if (activeMembership) {
      userRole = activeMembership.role as 'ADMIN' | 'DATA_ENTRY'
      await createSession(user.id, user.email, user.name, userRole, user.tokenVersion, {
        tenantId: activeMembership.tenantId,
        tenantName: activeMembership.tenant.name,
        tenantRole: userRole,
        isPlatformAdmin: user.isPlatformAdmin,
      })
      redirectTarget = userRole === 'DATA_ENTRY' ? '/purchases' : '/'

      await recordAuditLog({
        tenantId: activeMembership.tenantId,
        actor: { id: user.id, name: user.name, email: user.email, role: userRole },
        action: 'LOGIN',
        entityType: 'AUTH',
        entityId: user.id,
        description: `User ${user.name} logged in successfully`,
        metadata: { clientIp },
      })
    } else {
      // Pure platform admin without workspace membership -> /platform-admin only
      userRole = 'ADMIN'
      await createSession(user.id, user.email, user.name, 'ADMIN', user.tokenVersion, {
        isPlatformAdmin: true,
      })
      redirectTarget = '/platform-admin'

      await recordAuditLog({
        tenantId: null,
        actor: { id: user.id, name: user.name, email: user.email, role: 'ADMIN' },
        action: 'LOGIN',
        entityType: 'AUTH',
        entityId: user.id,
        description: `Platform Admin ${user.name} logged in successfully`,
        metadata: { clientIp, isPlatformAdmin: true },
      })
    }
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

  redirect(redirectTarget)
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
        tenantId: session.tenantId ?? null,
        actor: {
          id: session.userId,
          name: session.name,
          email: session.email,
          role: session.tenantRole ?? session.role,
        },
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

