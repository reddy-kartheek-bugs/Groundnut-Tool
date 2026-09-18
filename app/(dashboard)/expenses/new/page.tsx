import Link from 'next/link'
import { ArrowLeft, Receipt } from 'lucide-react'
import { NewExpenseForm } from './new-expense-form'
import { getProcurementTrips } from '@/modules/procurement/queries'

export const dynamic = 'force-dynamic'

interface NewExpensePageProps {
  searchParams: Promise<{
    tripId?: string
  }>
}

export default async function NewExpensePage({ searchParams }: NewExpensePageProps) {
  const params = await searchParams
  const trips = await getProcurementTrips()
  const tripsList = trips.map((t) => ({
    id: t.id,
    tripNumber: t.tripNumber,
    village: t.village,
  }))

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center gap-3 border-b border-[#DDD8C9] pb-4">
        <Link
          href="/expenses"
          className="p-2 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight flex items-center gap-2">
            <Receipt className="w-6 h-6 text-[#3F6B3A]" />
            <span>Record Business Expense</span>
          </h1>
          <p className="text-xs text-[#65705F] mt-0.5">
            Log monthly mill rent, transport logistics, fuel, or processing fees
          </p>
        </div>
      </div>

      <NewExpenseForm trips={tripsList} initialTripId={params.tripId} />
    </div>
  )
}
