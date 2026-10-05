import { requireAuth } from '@/lib/auth'
import { getAIProviderStatus } from '@/modules/ai/provider/factory'
import AssistantClientView from './assistant-client-view'

export const metadata = {
  title: 'AI Business Assistant | Groundnut SaaS',
  description: 'Instant, authoritative answers about inventory, receivables, payables, purchases, sales, and tasks.',
}

export default async function AssistantPage() {
  const session = await requireAuth()
  const providerStatus = getAIProviderStatus()

  return (
    <AssistantClientView
      userName={session.name}
      userRole={session.role}
      userEmail={session.email}
      isLiveProviderConfigured={providerStatus.configured}
      activeProviderType={providerStatus.providerType}
      activeProviderName={providerStatus.providerName}
    />
  )
}
