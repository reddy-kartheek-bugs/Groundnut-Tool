import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error(
    'FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production.'
  )
}

const JWT_SECRET = process.env.JWT_SECRET || 'groundnut-super-secret-jwt-key-for-session-cookies-2026'
const key = new TextEncoder().encode(JWT_SECRET)
const SESSION_COOKIE_NAME = 'groundnut_session'

// Public routes that do not require authentication
const publicRoutes = [
  '/login',
  '/api/health',
  '/manifest.webmanifest',
  '/manifest.json',
  '/sw.js',
  '/offline.html',
]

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

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - sw.js, manifest.webmanifest, manifest.json, offline.html (PWA files)
     */
    '/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|manifest.json|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
