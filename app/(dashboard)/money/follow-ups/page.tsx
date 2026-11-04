import { Metadata } from 'next'
import { requireRole } from '@/lib/auth'
import {
  getCustomerFollowUps,
  getExpenseFollowUps,
  getPaymentFollowUpSummary,
  getSupplierFollowUps,
} from '@/modules/finance/follow-up-queries'
import { FollowUpsView } from './follow-ups-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Payment Follow-ups & Due Dates | FarmSaaS',
  description: 'Track customer promised payment dates, supplier payables, and due date reminders.',
}

interface FollowUpsPageProps {
  searchParams: Promise<{
    tab?: 'RECEIVE' | 'PAY' | 'EXPENSES'
    status?: string
    search?: string
  }>
}

export default async function FollowUpsPage({ searchParams }: FollowUpsPageProps) {
  await requireRole('ADMIN')

  const params = await searchParams
  const initialTab = params.tab || 'RECEIVE'
  const initialStatus = params.status || 'ALL'

  const [summary, customerFollowUps, supplierFollowUps, expenseFollowUps] =
    await Promise.all([
      getPaymentFollowUpSummary(),
      getCustomerFollowUps(),
      getSupplierFollowUps(),
      getExpenseFollowUps(),
    ])

  return (
    <FollowUpsView
      summary={summary}
      customerFollowUps={customerFollowUps}
      supplierFollowUps={supplierFollowUps}
      expenseFollowUps={expenseFollowUps}
      initialTab={initialTab}
      initialStatus={initialStatus}
    />
  )
}
