import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { getAIProviderStatus } from '@/modules/ai/provider/factory'
import AssistantClientView from './assistant-client-view'

export const metadata = {
  title: 'AI Business Assistant | Groundnut SaaS',
  description: 'Instant, authoritative answers about inventory, receivables, payables, purchases, sales, and tasks.',
}

export default async function AssistantPage() {
  const session = await requireAuth()
  if (!session.tenantId && session.isPlatformAdmin) {
    redirect('/platform-admin')
  }
  const tenantCtx = await getTenantContext()
  const providerStatus = getAIProviderStatus()

  return (
    <AssistantClientView
      userName={tenantCtx.userName}
      userRole={tenantCtx.role}
      userEmail={tenantCtx.userEmail}
      userId={tenantCtx.userId}
      tenantId={tenantCtx.tenantId}
      isLiveProviderConfigured={providerStatus.configured}
      activeProviderType={providerStatus.providerType}
      activeProviderName={providerStatus.providerName}
    />
  )
}
