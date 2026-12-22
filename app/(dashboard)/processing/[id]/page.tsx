import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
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
  const context = await getTenantContext()
  const run = await getProcessingRunById(id)

  if (!run) {
    notFound()
  }

  let millPaid = 0
  if (run.millType === 'EXTERNAL_MILL' && run.externalMillName) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const expenseDelegate = (db as any).expense
    const expenses = await expenseDelegate.findMany({
      where: {
        tenantId: context.tenantId,
        category: 'PROCESSING',
        OR: [
          { notes: { contains: run.id } },
          { notes: { contains: run.processingNumber } },
          { description: { contains: run.processingNumber } },
          { description: { contains: run.externalMillName } },
        ],
      },
      select: { amount: true },
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    millPaid = expenses.reduce((acc: number, e: any) => acc + Number(e.amount), 0)
  }

  const storageLocations = await getStorageLocations()
  const locations = storageLocations.map((l) => ({ id: l.id, name: l.name }))

  return <OutputGradingView run={run} locations={locations} millPaid={millPaid} />
}
