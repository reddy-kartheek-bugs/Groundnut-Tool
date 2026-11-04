import { NextRequest, NextResponse } from 'next/server'
import { syncAllAlerts } from '@/modules/alerts/engine'

export async function GET(request: NextRequest) {
  // Enforce fail-closed CRON_SECRET authorization
  const cronSecret = process.env.CRON_SECRET

  if (process.env.NODE_ENV === 'production' && !cronSecret) {
    console.error('[Cron Alerts API] FATAL: CRON_SECRET is not configured in production environment.')
    return NextResponse.json(
      { error: 'Server misconfiguration: CRON_SECRET must be set in production.' },
      { status: 500 }
    )
  }

  if (cronSecret) {
    const authHeader = request.headers.get('authorization')
    const querySecret = request.nextUrl.searchParams.get('secret')
    const provided = authHeader ? authHeader.replace(/^Bearer\s+/i, '') : querySecret

    if (!provided || provided !== cronSecret) {
      return NextResponse.json({ error: 'Unauthorized: Invalid or missing cron secret.' }, { status: 401 })
    }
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
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  return GET(request)
}
