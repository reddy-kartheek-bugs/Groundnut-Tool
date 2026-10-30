import { requireAuth } from '@/lib/auth'
import DashboardShell from '@/components/dashboard-shell'
import { db } from '@/lib/db'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  let unreadAlertCount = 0
  try {
    unreadAlertCount = await db.businessAlert.count({
      where: {
        userId: session.userId,
        isRead: false,
      },
    })
  } catch {
    // Graceful fallback if query fails
  }

  return (
    <DashboardShell
      userName={session.name || 'Owner'}
      userRole={session.role}
      isPlatformAdmin={session.isPlatformAdmin || false}
      tenantName={session.tenantName || 'FarmSaaS'}
      unreadAlertCount={unreadAlertCount}
    >
      {children}
    </DashboardShell>
  )
}
