import { getAvailableRawStock } from '@/modules/inventory/queries'
import { NewRunForm } from './new-run-form'

export const dynamic = 'force-dynamic'

export default async function NewProcessingRunPage() {
  const rawStocks = await getAvailableRawStock()

  return <NewRunForm rawStocks={rawStocks} />
}
