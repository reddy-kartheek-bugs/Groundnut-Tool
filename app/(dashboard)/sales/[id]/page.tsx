import { notFound } from 'next/navigation'
import { getSaleById } from '@/modules/sales/queries'
import { DigitalPatti } from './digital-patti'

export const dynamic = 'force-dynamic'

interface SaleDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function SaleDetailPage({ params }: SaleDetailPageProps) {
  const { id } = await params
  const sale = await getSaleById(id)

  if (!sale) {
    notFound()
  }

  return <DigitalPatti sale={sale} />
}
