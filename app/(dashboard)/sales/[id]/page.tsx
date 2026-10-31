import { notFound } from 'next/navigation'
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
  const { id } = await params
  const [sale, session, locations, upiSettings] = await Promise.all([
    getSaleById(id),
    requireAuth(),
    getStorageLocations(),
    getTenantUpiSettings(),
  ])

  if (!sale) {
    notFound()
  }

  return (
    <DigitalPatti
      sale={sale}
      isAdmin={session.role === 'ADMIN'}
      storageLocations={locations}
      upiSettings={upiSettings}
    />
  )
}
