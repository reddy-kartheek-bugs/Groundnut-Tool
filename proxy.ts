import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'
import crypto from 'crypto'

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim()
  if (configured) return configured

  if (
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.VERCEL_ENV) ||
    Boolean(process.env.CI)
  ) {
    throw new Error(
      'FATAL SECURITY ERROR: JWT_SECRET environment variable must be set.'
    )
  }

  // Local dev/test only: derive per-environment key without storing a static fallback secret in source
  return crypto
    .createHmac('sha256', 'groundnut-local-dev-jwt-key')
    .update(process.env.DATABASE_URL || process.cwd())
    .digest('hex')
}

const key = new TextEncoder().encode(getJwtSecret())
const SESSION_COOKIE_NAME = 'groundnut_session'

// Public or token/bearer-authenticated routes that do not use session cookies in proxy
const publicRoutes = [
  '/login',
  '/reset-password',
  '/accept-invitation',
  '/api/cron/alerts',
  '/api/health',
  '/manifest.webmanifest',
  '/manifest.json',
  '/sw.js',
  '/offline.html',
  '/offline.js',
]

function buildCspHeader(nonce: string): string {
  const isDev = process.env.NODE_ENV === 'development'
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://generativelanguage.googleapis.com https://api.openai.com",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublicRoute = publicRoutes.includes(pathname) || pathname.startsWith('/p/')

  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value

  let isValidSession = false
  if (sessionCookie) {
    try {
      const { payload } = await jwtVerify(sessionCookie, key, {
        algorithms: ['HS256'],
      })
      if (payload && payload.expiresAt && typeof payload.expiresAt === 'number') {
        isValidSession = Date.now() < payload.expiresAt
      }
    } catch {
      isValidSession = false
    }
  }

  // 1. If trying to access protected route without valid session, redirect to /login
  if (!isValidSession && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  // 2. If trying to access /login with a valid session, redirect to dashboard root
  if (isValidSession && pathname === '/login') {
    const dashboardUrl = new URL('/', request.url)
    return NextResponse.redirect(dashboardUrl)
  }

  // 3. Apply per-request cryptographic nonce CSP to page navigations (eliminates 'unsafe-inline' in script-src)
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const cspHeader = buildCspHeader(nonce)
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', cspHeader)

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
  response.headers.set('Content-Security-Policy', cspHeader)
  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - sw.js, manifest.webmanifest, manifest.json, offline.html, offline.js (PWA files)
     */
    '/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|manifest.json|offline.html|offline.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
