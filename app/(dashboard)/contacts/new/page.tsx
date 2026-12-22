import { getTenantContext } from '@/lib/tenant'
import { NewContactForm } from './new-contact-form'

export const dynamic = 'force-dynamic'

export default async function NewContactPage() {
  await getTenantContext()
  return <NewContactForm />
}
