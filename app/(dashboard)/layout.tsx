import { requireAuth } from '@/lib/auth'
import DashboardShell from '@/components/dashboard-shell'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  return (
    <DashboardShell userName={session.name || 'Owner'} userRole={session.role}>
      {children}
    </DashboardShell>
  )
}
