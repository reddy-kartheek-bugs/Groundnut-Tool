import { createHash, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { syncAllAlerts } from '@/modules/alerts/engine'

function verifyBearerToken(provided: string | undefined, expected: string): boolean {
  if (!provided) return false
  const a = createHash('sha256').update(provided).digest()
  const b = createHash('sha256').update(expected).digest()
  return timingSafeEqual(a, b)
}

export async function GET(request: NextRequest) {
  // Enforce fail-closed CRON_SECRET authorization across all environments
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret) {
    console.error('[Cron Alerts API] FATAL: CRON_SECRET is not configured.')
    return NextResponse.json(
      { error: 'Server misconfiguration: CRON_SECRET must be set.' },
      { status: 500 }
    )
  }

  const authHeader = request.headers.get('authorization')
  const provided = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()

  if (!verifyBearerToken(provided, cronSecret)) {
    return NextResponse.json({ error: 'Unauthorized: Invalid or missing cron secret.' }, { status: 401 })
  }

  try {
    const result = await syncAllAlerts()
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    })
  } catch (error) {
    console.error('[Cron Alerts API] Synchronization failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Alert synchronization failed.',
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  return GET(request)
}
