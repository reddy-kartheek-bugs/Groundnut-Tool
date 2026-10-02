import Link from 'next/link'
import {
  Truck,
  Scale,
  IndianRupee,
  MapPin,
  ChevronRight,
  Receipt,
  ChevronLeft,
  AlertCircle,
} from 'lucide-react'
import { ProcurementSubnav } from '@/components/procurement-subnav'
import { getProcurementTripsList } from '@/modules/procurement/trip-cost-analysis'
import { getTranslations } from '@/lib/i18n/server'
import { requireAuth } from '@/lib/auth'
import { NewTripModal } from './new-trip-modal'
import { TripFilters } from './trip-filters'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface TripsPageProps {
  searchParams: Promise<{
    village?: string
    vehicle?: string
    driver?: string
    fromDate?: string
    toDate?: string
    minCost?: string
    maxCost?: string
    page?: string
  }>
}

const statusBadgeStyles: Record<string, string> = {
  PLANNED: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default async function ProcurementTripsPage({ searchParams }: TripsPageProps) {
  await requireAuth()
  const [{ t, locale }, params] = await Promise.all([
    getTranslations(),
    searchParams,
  ])

  const village = params.village || ''
  const vehicle = params.vehicle || ''
  const driver = params.driver || ''
  const fromDate = params.fromDate || ''
  const toDate = params.toDate || ''
  const minCost = params.minCost ? Number(params.minCost) : undefined
  const maxCost = params.maxCost ? Number(params.maxCost) : undefined
  const currentPage = params.page ? parseInt(params.page, 10) : 1

  const {
    trips,
    totalCount,
    page,
    totalPages,
    summary,
  } = await getProcurementTripsList({
    village: village || undefined,
    vehicle: vehicle || undefined,
    driver: driver || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    minCost,
    maxCost,
    page: currentPage,
    limit: 15,
  })

  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'

  // Helper for pagination links
  function buildPageUrl(targetPage: number) {
    const q = new URLSearchParams()
    if (village) q.set('village', village)
    if (vehicle) q.set('vehicle', vehicle)
    if (driver) q.set('driver', driver)
    if (fromDate) q.set('fromDate', fromDate)
    if (toDate) q.set('toDate', toDate)
    if (params.minCost) q.set('minCost', params.minCost)
    if (params.maxCost) q.set('maxCost', params.maxCost)
    q.set('page', targetPage.toString())
    return `/purchases/trips?${q.toString()}`
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight">
            {t('procurement.costAnalysisTitle')}
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('procurement.costAnalysisSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NewTripModal />
        </div>
      </div>

      {/* Sub Navigation */}
      <ProcurementSubnav active="trips" />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.tripsTitle')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            {summary.totalTrips}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {summary.totalPurchasesCount} {t('procurement.purchasesTh').toLowerCase()}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.volumeTransported')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            {summary.totalVolumeKg.toLocaleString('en-IN')} <span className="text-xs font-normal">kg</span>
          </p>
          <p className="text-[11px] text-[#65705F]">
            ≈ {summary.totalReferenceBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} bags (43kg)
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5 text-[#C8943D]" />
            <span>{t('procurement.groundnutPurchasesCost')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            ₹{summary.totalPurchaseValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">Raw groundnut spend</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5 text-[#8A5A32]" />
            <span>{t('procurement.tripOperatingExpenses')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#8A5A32] tracking-tight">
            ₹{summary.totalTripCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">Transport, labour, fuel</p>
        </div>

        <div className="bg-[#EBF2E8] border border-[#C6DCC3] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#3F6B3A] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.costPerKg')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            ₹{summary.overallCostPerKg.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#3F6B3A]/80">Avg trip cost / kg</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-rose-700" />
            <span>Outstanding Due</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-rose-700 tracking-tight">
            ₹{summary.totalOutstandingDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">Unsettled trip payables</p>
        </div>
      </div>

      {/* Filter Panel */}
      <TripFilters
        initialVillage={village}
        initialVehicle={vehicle}
        initialDriver={driver}
        initialFromDate={fromDate}
        initialToDate={toDate}
        initialMinCost={params.minCost}
        initialMaxCost={params.maxCost}
      />

      {/* Trips Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
              {t('procurement.allTripsCount')} ({totalCount})
            </h2>
            <p className="text-xs text-[#65705F]">
              Showing page {page} of {totalPages}
            </p>
          </div>
          <span className="text-xs text-[#65705F]">
            {t('procurement.showingTripsCount', { count: trips.length, total: totalCount })}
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
                  <th className="py-3 px-3 text-center">{t('procurement.statusTh')}</th>
                  <th className="py-3 px-3 text-center">{t('procurement.purchasesTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.volumeTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.groundnutValueTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.tripOperatingExpenses')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.costPerKg')}</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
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
                        {new Date(trip.tripDate).toLocaleDateString(dateLocale, {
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
                          {trip.vehicle && (
                            <span className="font-semibold text-[#283128] block">
                              {trip.vehicle}
                              {trip.fuelIncluded && (
                                <span className="ml-1 text-[9px] text-[#3F6B3A] font-bold" title="Fuel included">
                                  [Fuel inc.]
                                </span>
                              )}
                            </span>
                          )}
                          {trip.driver && (
                            <span className="text-[11px] text-[#65705F] block">
                              {trip.driver}
                              {trip.driverIncluded && (
                                <span className="ml-1 text-[9px] text-[#3F6B3A] font-bold" title="Driver included">
                                  [Driver inc.]
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#65705F]/50 italic">{t('procurement.notSpecified')}</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                          statusBadgeStyles[trip.status] || 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                        )}
                      >
                        {trip.status}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded font-bold text-xs text-[#283128]">
                        {trip.purchasesCount}
                      </span>
                      {trip.suppliersCount > 0 && (
                        <span className="block text-[10px] text-[#65705F]">
                          {trip.suppliersCount} {trip.suppliersCount === 1 ? t('procurement.farmerCount') : t('procurement.farmersCount')}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-medium">
                      <span className="font-bold text-[#283128]">
                        {trip.totalWeightKg.toLocaleString('en-IN')} kg
                      </span>
                      <span className="block text-[11px] text-[#65705F]">
                        ≈ {trip.totalReferenceBags.toFixed(1)} {t('purchases.equivalentBags').toLowerCase()}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-[#283128]">
                      ₹{trip.totalPurchaseValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-[#8A5A32]">
                      ₹{trip.tripCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-4 text-right font-black text-[#3F6B3A]">
                      ₹{trip.costPerKg.toFixed(2)}
                      <span className="block text-[10px] text-[#65705F] font-normal">
                        ≈ ₹{trip.costPerReferenceBag.toFixed(1)}/bag
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      {trip.outstandingDue > 0 ? (
                        <span className="font-bold text-rose-700">
                          ₹{trip.outstandingDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                      ) : trip.tripCost > 0 ? (
                        <span className="text-[10px] font-bold text-[#3F6B3A] bg-[#EBF2E8] px-1.5 py-0.5 rounded border border-[#C6DCC3]">
                          Settled
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#65705F]">₹0</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <Link
                        href={`/purchases/trips/${trip.id}`}
                        className="px-2.5 py-1 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#3F6B3A] border border-[#DDD8C9] hover:border-[#C6DCC3] rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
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

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#DDD8C9] flex items-center justify-between text-xs bg-[#FFFDF7]">
            <Link
              href={buildPageUrl(Math.max(1, page - 1))}
              className={cn(
                'px-3 py-1.5 rounded-lg border border-[#DDD8C9] font-bold inline-flex items-center gap-1 transition-colors',
                page <= 1
                  ? 'opacity-40 pointer-events-none bg-[#F7F4EA] text-[#65705F]'
                  : 'bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128]'
              )}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{t('procurement.paginationPrev')}</span>
            </Link>

            <span className="text-[#65705F] font-medium">
              {t('procurement.paginationPage', { page, totalPages })}
            </span>

            <Link
              href={buildPageUrl(Math.min(totalPages, page + 1))}
              className={cn(
                'px-3 py-1.5 rounded-lg border border-[#DDD8C9] font-bold inline-flex items-center gap-1 transition-colors',
                page >= totalPages
                  ? 'opacity-40 pointer-events-none bg-[#F7F4EA] text-[#65705F]'
                  : 'bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128]'
              )}
            >
              <span>{t('procurement.paginationNext')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
