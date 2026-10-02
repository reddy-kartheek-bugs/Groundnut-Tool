import { requireAuth } from '@/lib/auth'
import {
  getUserNotificationPreferences,
  getUserPushSubscriptions,
} from '@/modules/alerts/queries'
import NotificationSettingsView from './notifications-settings-view'

export const dynamic = 'force-dynamic'

export default async function NotificationSettingsPage() {
  const session = await requireAuth()

  const [preferences, subscriptions] = await Promise.all([
    getUserNotificationPreferences(session.userId),
    getUserPushSubscriptions(session.userId),
  ])

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <NotificationSettingsView
        initialPreferences={preferences}
        activeDeviceCount={subscriptions.length}
        userRole={session.role}
      />
    </div>
  )
}
