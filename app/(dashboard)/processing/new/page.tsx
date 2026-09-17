import { getAvailableRawStock } from '@/modules/inventory/queries'
import { getContacts } from '@/modules/contacts/queries'
import { NewRunForm } from './new-run-form'

export const dynamic = 'force-dynamic'

export default async function NewProcessingRunPage() {
  const [rawStocks, contacts] = await Promise.all([
    getAvailableRawStock(),
    getContacts({}),
  ])

  return <NewRunForm rawStocks={rawStocks} contacts={contacts} />
}
