import { requireAuth } from '@/lib/auth'
import AppNav from '@/components/app-nav'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  return (
    <div className="min-h-screen bg-[#F7F4EA] text-[#283128] flex flex-col font-sans">
      <AppNav userName={session.name || 'Owner'} userRole={session.role} />

      {/* Main Content Area */}
      <div className="md:pl-64 flex-1 flex flex-col">
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full">
          {children}
        </main>
      </div>
    </div>
  )
}
