import { notFound } from 'next/navigation'
import { getProcessingRunById } from '@/modules/processing/queries'
import { getStorageLocations } from '@/modules/inventory/queries'
import { OutputGradingView } from './output-grading-view'

export const dynamic = 'force-dynamic'

export default async function ProcessingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const run = await getProcessingRunById(id)

  if (!run) {
    notFound()
  }

  const storageLocations = await getStorageLocations()
  const locations = storageLocations.map((l) => ({ id: l.id, name: l.name }))

  return <OutputGradingView run={run} locations={locations} />
}
