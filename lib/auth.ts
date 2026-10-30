import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error(
    'FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production.'
  )
}

const JWT_SECRET = process.env.JWT_SECRET || 'groundnut-super-secret-jwt-key-for-session-cookies-2026'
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
  tokenVersion: number = 1
) {
  const expiresAt = Date.now() + SESSION_DURATION_MS
  const sessionToken = await encrypt({ userId, email, name, role, tokenVersion, expiresAt })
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
          where: { status: 'ACTIVE' },
          include: {
            tenant: true,
          },
          take: 1,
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

    // Keep session attributes current with database source of truth
    session.role = user.role as 'ADMIN' | 'DATA_ENTRY'
    session.name = user.name
    session.email = user.email
    session.isPlatformAdmin = user.isPlatformAdmin
    if (user.memberships && user.memberships.length > 0) {
      session.tenantId = user.memberships[0].tenantId
      session.tenantName = user.memberships[0].tenant.name
      session.tenantRole = user.memberships[0].role as 'ADMIN' | 'DATA_ENTRY'
    }
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string }
    const isConnectionError =
      err?.code === 'P1001' ||
      err?.code === 'P2024' ||
      err?.message?.includes("Can't reach database server") ||
      err?.message?.includes('Timed out') ||
      err?.message?.includes('Closed')

    if (isConnectionError) {
      console.warn(
        '[AUTH] Database temporarily waking up or unreachable; proceeding with cryptographically verified token claims.'
      )
      return session
    }

    console.error('Session validation error:', error)
    // If user record invalid or session revoked, fallback safely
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
  if (session.role !== 'ADMIN') {
    redirect('/purchases')
  }
  return session
}

export async function assertAdmin(): Promise<SessionPayload> {
  const session = await getSession()
  if (!session || session.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin access required.')
  }
  return session
}

export async function requireRole(expectedRole: 'ADMIN' | 'DATA_ENTRY'): Promise<SessionPayload> {
  const session = await requireAuth()
  if (session.role !== expectedRole && session.role !== 'ADMIN') {
    redirect('/purchases')
  }
  return session
}
