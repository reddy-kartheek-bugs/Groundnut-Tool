import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getContacts } from '@/modules/contacts/queries'
import { getPurchases } from '@/modules/procurement/queries'
import { getSales } from '@/modules/sales/queries'
import { getTranslations } from '@/lib/i18n/server'
import NewTaskForm from './new-task-form'

export const dynamic = 'force-dynamic'

interface NewTaskPageProps {
  searchParams: Promise<{
    due?: string
    type?: string
    contactId?: string
    purchaseId?: string
    saleId?: string
  }>
}

export default async function NewTaskPage({ searchParams }: NewTaskPageProps) {
  const { t } = await getTranslations()
  const params = await searchParams

  const [contacts, purchases, sales] = await Promise.all([
    getContacts(),
    getPurchases({ limit: 40 }),
    getSales(),
  ])

  const formattedPurchases = purchases.map((p) => ({
    id: p.id,
    purchaseNumber: p.purchaseNumber,
    supplierName: p.supplier.name,
    amountDue: Number(p.amountDue),
  }))

  const formattedSales = sales.map((s) => ({
    id: s.id,
    saleNumber: s.saleNumber,
    customerName: s.customer.name,
    amountDue: Number(s.amountDue),
  }))

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/tasks"
          className="p-2 rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#283128]">{t('tasks.newBusinessTask')}</h1>
          <p className="text-xs text-[#65705F] mt-0.5">
            {t('tasks.newTaskSubtitle')}
          </p>
        </div>
      </div>


      <NewTaskForm
        contacts={contacts}
        purchases={formattedPurchases}
        sales={formattedSales}
        initialDueDate={params.due}
        initialType={params.type}
        initialContactId={params.contactId}
        initialPurchaseId={params.purchaseId}
        initialSaleId={params.saleId}
      />
    </div>
  )
}
