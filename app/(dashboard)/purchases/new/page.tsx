import { getContacts } from '@/modules/contacts/queries'
import { getStorageLocations } from '@/modules/inventory/queries'
import NewPurchaseForm from './new-purchase-form'
import { ShoppingBag, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function NewPurchasePage() {
  const contacts = await getContacts({})
  const storageLocations = await getStorageLocations()
  const locations = storageLocations.map((l) => ({ id: l.id, name: l.name }))

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/purchases"
          className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shadow-xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#283128] tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#3F6B3A]" />
            <span>Record Groundnut Purchase</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F]">
            Enter weighment details. Bags and total amount are calculated automatically.
          </p>
        </div>
      </div>

      {/* Form Component */}
      <NewPurchaseForm contacts={contacts} storageLocations={locations} />
    </div>
  )
}
