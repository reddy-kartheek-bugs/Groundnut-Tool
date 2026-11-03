import { getContacts } from '@/modules/contacts/queries'
import { getStorageLocations } from '@/modules/inventory/queries'
import { getDistinctVarieties, getProcurementTrips } from '@/modules/procurement/queries'
import { getReferenceBagWeights } from '@/modules/settings/queries'
import { getVarieties } from '@/modules/varieties/queries'
import { getTranslations } from '@/lib/i18n/server'
import NewPurchaseForm from './new-purchase-form'
import { ShoppingBag, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

interface NewPurchasePageProps {
  searchParams: Promise<{
    type?: string
    tripId?: string
    village?: string
  }>
}

export default async function NewPurchasePage({ searchParams }: NewPurchasePageProps) {
  const { t } = await getTranslations()
  const params = await searchParams
  const initialStockState = params.type?.toUpperCase() === 'PROCESSED' ? 'PROCESSED' : 'RAW'
  const initialTripId = params.tripId || undefined
  const initialVillage = params.village || undefined

  const [contacts, storageLocations, distinctVarieties, refWeights, trips, varieties] = await Promise.all([
    getContacts({}),
    getStorageLocations(),
    getDistinctVarieties(),
    getReferenceBagWeights(),
    getProcurementTrips(),
    getVarieties({ activeOnly: true }),
  ])

  const locations = storageLocations.map((l) => ({ id: l.id, name: l.name }))
  const tripsList = trips.map((t) => ({
    id: t.id,
    tripNumber: t.tripNumber,
    village: t.village,
    tripDate: t.tripDate,
  }))

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/purchases?type=${initialStockState}`}
          className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shadow-xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#283128] tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#3F6B3A]" />
            <span>
              {initialStockState === 'PROCESSED'
                ? t.purchases.recordProcessedPurchaseTitle
                : t.purchases.recordRawPurchaseTitle}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F]">
            {initialStockState === 'PROCESSED'
              ? t.purchases.recordProcessedPurchaseSubtitle
              : t.purchases.recordRawPurchaseSubtitle}
          </p>
        </div>
      </div>

      {/* Form Component */}
      <NewPurchaseForm
        contacts={contacts}
        storageLocations={locations}
        existingVarieties={distinctVarieties}
        varietiesList={varieties}
        defaultRawWeight={refWeights.rawBagWeightKg}
        defaultProcessedWeight={refWeights.processedBagWeightKg}
        initialStockState={initialStockState}
        trips={tripsList}
        initialTripId={initialTripId}
        initialVillage={initialVillage}
      />
    </div>
  )
}
