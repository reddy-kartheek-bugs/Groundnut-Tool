import { notFound, redirect } from 'next/navigation'
import { getSaleById } from '@/modules/sales/queries'
import { getStorageLocations } from '@/modules/inventory/queries'
import { getTenantUpiSettings } from '@/modules/settings/queries'
import { requireAuth } from '@/lib/auth'
import { DigitalPatti } from './digital-patti'

export const dynamic = 'force-dynamic'

interface SaleDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function SaleDetailPage({ params }: SaleDetailPageProps) {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }
  const { id } = await params
  const [sale, locations, upiSettings] = await Promise.all([
    getSaleById(id),
    getStorageLocations(),
    getTenantUpiSettings(),
  ])

  if (!sale) {
    notFound()
  }

  return (
    <DigitalPatti
      sale={sale}
      isAdmin={session.tenantRole === 'ADMIN'}
      storageLocations={locations}
      upiSettings={upiSettings}
    />
  )
}
