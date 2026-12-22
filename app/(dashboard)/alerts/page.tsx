import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { syncUserAlerts } from '@/modules/alerts/engine'
import { getUserAlerts, getAlertSummary } from '@/modules/alerts/queries'
import AlertsView from './alerts-view'

export const dynamic = 'force-dynamic'

export default async function AlertsPage() {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }

  // Ensure current alerts are synchronized before rendering
  try {
    await syncUserAlerts(session.userId, undefined, session.tenantId)
  } catch (err) {
    console.error('[Alerts Page] Synchronization error:', err)
  }

  const [{ alerts }, summary] = await Promise.all([
    getUserAlerts(session.userId, { limit: 100, tenantId: session.tenantId }),
    getAlertSummary(session.userId, session.tenantId),
  ])

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <AlertsView initialAlerts={alerts} summary={summary} />
    </div>
  )
}
