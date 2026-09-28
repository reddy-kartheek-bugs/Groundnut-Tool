import Link from 'next/link'
import {
  Truck,
  Scale,
  IndianRupee,
  MapPin,
  ChevronRight,
  Receipt,
} from 'lucide-react'
import { ProcurementSubnav } from '@/components/procurement-subnav'
import { getProcurementTrips } from '@/modules/procurement/queries'
import { getTranslations } from '@/lib/i18n/server'
import { NewTripModal } from './new-trip-modal'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface TripsPageProps {
  searchParams: Promise<{
    village?: string
    fromDate?: string
    toDate?: string
  }>
}

const statusBadgeStyles: Record<string, string> = {
  PLANNED: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default async function ProcurementTripsPage({ searchParams }: TripsPageProps) {
  const [{ t, locale }, params] = await Promise.all([
    getTranslations(),
    searchParams,
  ])
  const village = params.village || ''
  const fromDate = params.fromDate || ''
  const toDate = params.toDate || ''

  const trips = await getProcurementTrips({
    village: village || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  })

  // Summary Metrics
  const totalTrips = trips.length
  const totalVolumeKg = trips.reduce((acc, t) => acc + t.totalWeightKg, 0)
  const totalEquivalentBags = trips.reduce((acc, t) => acc + t.totalEquivalentBags, 0)
  const totalProcurementSpend = trips.reduce((acc, t) => acc + t.totalPurchaseAmount, 0)
  const totalOperatingExpenses = trips.reduce((acc, t) => acc + t.totalOperatingExpenses, 0)
  const totalAllInCost = trips.reduce((acc, t) => acc + t.totalTripCost, 0)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight">
            {t('procurement.tripsPageTitle')}
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('procurement.tripsPageSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NewTripModal />
        </div>
      </div>

      {/* Sub Navigation */}
      <ProcurementSubnav active="trips" />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.tripsTitle')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            {totalTrips}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('procurement.totalCoordinatedRuns')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.volumeTransported')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            {totalVolumeKg.toLocaleString('en-IN')} <span className="text-xs font-normal">kg</span>
          </p>
          <p className="text-[11px] text-[#65705F]">≈ {totalEquivalentBags.toLocaleString('en-IN')} {t('purchases.equivalentBags').toLowerCase()}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5 text-[#C8943D]" />
            <span>{t('procurement.groundnutPurchasesCost')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            ₹{totalProcurementSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('procurement.rawPaidToFarmers')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5 text-[#8A5A32]" />
            <span>{t('procurement.tripOperatingExpenses')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#8A5A32] tracking-tight">
            ₹{totalOperatingExpenses.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('procurement.transportLabourFuel')} • {t('purchases.totalTh')}: ₹{totalAllInCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      {/* Trips List */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
            {t('procurement.allTripsCount')} ({trips.length})
          </h2>
          <span className="text-xs text-[#65705F]">
            {t('procurement.allTripsSub')}
          </span>
        </div>

        {trips.length === 0 ? (
          <div className="p-12 text-center bg-[#F7F4EA] space-y-3">
            <Truck className="w-10 h-10 text-[#65705F] mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#283128]">{t('procurement.noTripsTitle')}</p>
              <p className="text-xs text-[#65705F] max-w-md mx-auto">
                {t('procurement.noTripsDesc')}
              </p>
            </div>
            <div className="pt-2">
              <NewTripModal />
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('procurement.tripNumberDateTh')}</th>
                  <th className="py-3 px-4">{t('procurement.villageMandiTh')}</th>
                  <th className="py-3 px-4">{t('procurement.vehicleDriverTh')}</th>
                  <th className="py-3 px-4 text-center">{t('procurement.statusTh')}</th>
                  <th className="py-3 px-4 text-center">{t('procurement.purchasesTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.volumeTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.groundnutValueTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.tripLogisticsTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.allInCostTh')}</th>
                  <th className="py-3 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {trips.map((trip) => (
                  <tr key={trip.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-3 px-4 font-medium">
                      <Link
                        href={`/purchases/trips/${trip.id}`}
                        className="font-mono font-bold text-[#C8943D] hover:underline block text-sm"
                      >
                        {trip.tripNumber}
                      </Link>
                      <span className="text-[10px] text-[#65705F]">
                        {new Date(trip.tripDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-semibold text-[#283128]">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                        <span>{trip.village}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs text-[#65705F]">
                      {trip.vehicle || trip.driver ? (
                        <div>
                          {trip.vehicle && <span className="font-semibold text-[#283128] block">{trip.vehicle}</span>}
                          {trip.driver && <span className="text-[11px] text-[#65705F] block">{trip.driver}</span>}
                        </div>
                      ) : (
                        <span className="text-[#65705F]/50 italic">{t('procurement.notSpecified')}</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                          statusBadgeStyles[trip.status] || 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                        )}
                      >
                        {trip.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded font-bold text-xs text-[#283128]">
                        {trip.purchasesCount}
                      </span>
                      {trip.suppliersInvolved.length > 0 && (
                        <span className="block text-[10px] text-[#65705F]">
                          {trip.suppliersInvolved.length} {trip.suppliersInvolved.length === 1 ? t('procurement.farmerCount') : t('procurement.farmersCount')}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-medium">
                      <span className="font-bold text-[#283128]">
                        {trip.totalWeightKg.toLocaleString('en-IN')} kg
                      </span>
                      <span className="block text-[11px] text-[#65705F]">
                        ≈ {trip.totalEquivalentBags.toLocaleString('en-IN')} {t('purchases.equivalentBags').toLowerCase()}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-[#283128]">
                      ₹{trip.totalPurchaseAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-4 text-right font-medium text-[#8A5A32]">
                      ₹{trip.totalOperatingExpenses.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-4 text-right font-black text-[#3F6B3A]">
                      ₹{trip.totalTripCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <Link
                        href={`/purchases/trips/${trip.id}`}
                        className="px-2.5 py-1 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#3F6B3A] border border-[#DDD8C9] hover:border-[#C6DCC3] rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                      >
                        <span>{t('procurement.viewBtn')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
