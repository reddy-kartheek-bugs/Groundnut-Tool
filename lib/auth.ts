import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'

import { createHmac as _authDevHmac } from 'crypto'

const isStrictSecretEnv =
  process.env.NODE_ENV === 'production' ||
  Boolean(process.env.VERCEL_ENV) ||
  Boolean(process.env.CI)

if (isStrictSecretEnv && !process.env.JWT_SECRET) {
  throw new Error(
    'FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production.'
  )
}

const JWT_SECRET =
  process.env.JWT_SECRET?.trim() ||
  _authDevHmac('sha256', 'groundnut-local-dev-jwt-key')
    .update(process.env.DATABASE_URL || process.cwd())
    .digest('hex')
const key = new TextEncoder().encode(JWT_SECRET)

const SESSION_COOKIE_NAME = 'groundnut_session'
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export interface SessionPayload {
  userId: string
  email: string
  name: string
  role: 'ADMIN' | 'DATA_ENTRY'
  tokenVersion: number
  expiresAt: number
  isPlatformAdmin?: boolean
  tenantId?: string
  tenantName?: string
  tenantRole?: 'ADMIN' | 'DATA_ENTRY'
}

export async function encrypt(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(key)
}

export async function decrypt(sessionToken: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(sessionToken, key, {
      algorithms: ['HS256'],
    })
    return payload as unknown as SessionPayload
  } catch {
    return null
  }
}

export async function createSession(
  userId: string,
  email: string,
  name: string,
  role: 'ADMIN' | 'DATA_ENTRY' = 'ADMIN',
  tokenVersion: number = 1,
  tenantContext?: {
    tenantId?: string
    tenantName?: string
    tenantRole?: 'ADMIN' | 'DATA_ENTRY'
    isPlatformAdmin?: boolean
  }
) {
  const expiresAt = Date.now() + SESSION_DURATION_MS
  const effectiveRole = tenantContext?.tenantRole ?? role
  const sessionToken = await encrypt({
    userId,
    email,
    name,
    role: effectiveRole,
    tokenVersion,
    expiresAt,
    ...(tenantContext?.tenantId ? { tenantId: tenantContext.tenantId } : {}),
    ...(tenantContext?.tenantName ? { tenantName: tenantContext.tenantName } : {}),
    ...(tenantContext?.tenantRole ? { tenantRole: tenantContext.tenantRole } : {}),
    ...(tenantContext?.isPlatformAdmin !== undefined
      ? { isPlatformAdmin: tenantContext.isPlatformAdmin }
      : {}),
  })
  try {
    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      expires: new Date(expiresAt),
    })
  } catch {
    // Gracefully handle execution outside Next.js request context (e.g. tests/scripts)
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (process.env.NODE_ENV === 'test' && (globalThis as any).__TEST_SESSION__) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (globalThis as any).__TEST_SESSION__
  }
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value

  if (!sessionCookie) return null

  const session = await decrypt(sessionCookie)
  if (!session) return null

  if (Date.now() > session.expiresAt) {
    await destroySession()
    return null
  }

  // Server-side Session Invalidation check against DB tokenVersion
  try {
    const user = (await db.user.findUnique({
      where: { id: session.userId },
      select: {
        tokenVersion: true,
        role: true,
        name: true,
        email: true,
        isActive: true,
        isPlatformAdmin: true,
        memberships: {
          where: {
            status: 'ACTIVE',
            tenant: { status: 'ACTIVE' },
          },
          include: {
            tenant: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      } as unknown as Record<string, boolean>,
    })) as {
      tokenVersion: number
      role: 'ADMIN' | 'DATA_ENTRY'
      name: string
      email: string
      isActive: boolean
      isPlatformAdmin: boolean
      memberships: Array<{
        tenantId: string
        role: string
        tenant: { name: string; slug: string; status: string }
      }>
    } | null

    if (!user || !user.isActive || user.tokenVersion !== (session.tokenVersion ?? 1)) {
      await destroySession()
      return null
    }

    const activeMemberships = user.memberships ?? []
    const matchedMembership = session.tenantId
      ? activeMemberships.find((m) => m.tenantId === session.tenantId)
      : activeMemberships[0]

    // Fail closed if a non-platform-admin lacks an active membership in an active workspace
    if (!matchedMembership && !user.isPlatformAdmin) {
      await destroySession()
      return null
    }

    // Keep session attributes current with database source of truth
    session.name = user.name
    session.email = user.email
    session.isPlatformAdmin = user.isPlatformAdmin
    if (matchedMembership) {
      session.tenantId = matchedMembership.tenantId
      session.tenantName = matchedMembership.tenant.name
      session.tenantRole = matchedMembership.role as 'ADMIN' | 'DATA_ENTRY'
      session.role = matchedMembership.role as 'ADMIN' | 'DATA_ENTRY'
    } else {
      // Pure platform admin without workspace membership
      delete session.tenantId
      delete session.tenantName
      delete session.tenantRole
      session.role = 'ADMIN'
    }
  } catch (error: unknown) {
    console.error('[AUTH] Session validation database error (failing closed for security):', error)
    // Fail-closed: Never trust unverified JWT claims when the database source of truth is unreachable
    return null
  }

  return session
}

export async function destroySession() {
  try {
    const cookieStore = await cookies()
    cookieStore.delete(SESSION_COOKIE_NAME)
    cookieStore.set(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })
  } catch {
    // Gracefully handle execution outside Next.js request context (e.g. tests/scripts)
  }
}

export async function requireAuth(): Promise<SessionPayload> {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }
  return session
}

export async function requireAdmin(): Promise<SessionPayload> {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }
  const effectiveRole = session.tenantRole
  if (!session.tenantId || effectiveRole !== 'ADMIN') {
    redirect('/purchases')
  }
  return session
}

export async function assertAdmin(): Promise<SessionPayload> {
  const session = await getSession()
  const effectiveRole = session?.tenantRole
  if (!session || !session.tenantId || effectiveRole !== 'ADMIN') {
    throw new Error('Unauthorized: Admin access required.')
  }
  return session
}

export async function requireRole(expectedRole: 'ADMIN' | 'DATA_ENTRY'): Promise<SessionPayload> {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }
  const effectiveRole = session.tenantRole
  if (!session.tenantId || !effectiveRole || (effectiveRole !== expectedRole && effectiveRole !== 'ADMIN')) {
    redirect('/purchases')
  }
  return session
}
