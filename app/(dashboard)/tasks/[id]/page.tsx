import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { getTaskById } from '@/modules/tasks/queries'
import { getContacts } from '@/modules/contacts/queries'
import { getPurchases } from '@/modules/procurement/queries'
import { getSales } from '@/modules/sales/queries'
import TaskDetailClient from './task-detail-client'

export const dynamic = 'force-dynamic'

interface TaskDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function TaskDetailPage({ params }: TaskDetailPageProps) {
  const { id } = await params

  const [task, contacts, purchases, sales] = await Promise.all([
    getTaskById(id),
    getContacts(),
    getPurchases({ limit: 40 }),
    getSales(),
  ])

  if (!task) {
    notFound()
  }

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
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Back Link */}
      <div className="flex items-center gap-3">
        <Link
          href="/tasks"
          className="p-2 rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            Task Overview
          </span>
        </div>
      </div>

      <TaskDetailClient
        task={task}
        contacts={contacts}
        purchases={formattedPurchases}
        sales={formattedSales}
      />
    </div>
  )
}
