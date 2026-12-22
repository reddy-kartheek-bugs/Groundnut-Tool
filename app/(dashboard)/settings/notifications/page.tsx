import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import {
  getUserNotificationPreferences,
  getUserPushSubscriptions,
} from '@/modules/alerts/queries'
import NotificationSettingsView from './notifications-settings-view'

export const dynamic = 'force-dynamic'

export default async function NotificationSettingsPage() {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }

  const [preferences, subscriptions] = await Promise.all([
    getUserNotificationPreferences(session.userId),
    getUserPushSubscriptions(session.userId),
  ])

  return (
    <div className="max-w-4xl mx-auto">
      <NotificationSettingsView
        initialPreferences={preferences}
        activeDeviceCount={subscriptions.length}
        userRole={session.tenantRole ?? session.role}
      />
    </div>
  )
}
