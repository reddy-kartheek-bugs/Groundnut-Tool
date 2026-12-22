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
  if (session.tenantId) {
    try {
      unreadAlertCount = await db.businessAlert.count({
        where: {
          userId: session.userId,
          tenantId: session.tenantId,
          isRead: false,
        },
      })
    } catch {
      // Graceful fallback if query fails
    }
  }

  return (
    <DashboardShell
      userName={session.name || 'Owner'}
      userRole={session.tenantRole ?? session.role}
      isPlatformAdmin={session.isPlatformAdmin || false}
      hasTenant={Boolean(session.tenantId)}
      userId={session.userId}
      tenantId={session.tenantId || ''}
      tenantName={session.tenantName || (session.isPlatformAdmin ? 'Platform Admin' : 'FarmSaaS')}
      unreadAlertCount={unreadAlertCount}
    >
      {children}
    </DashboardShell>
  )
}
