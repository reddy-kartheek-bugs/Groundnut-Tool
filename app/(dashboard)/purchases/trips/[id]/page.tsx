import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  Truck,
  Scale,
  IndianRupee,
  MapPin,
  Calendar,
  Plus,
  Receipt,
  Wheat,
  ChevronRight,
  Info,
  AlertCircle,
  CheckCircle2,
  Users,
  FileText,
  Warehouse,
  ExternalLink,
  ShieldCheck,
  User,
  Layers,
} from 'lucide-react'
import { getProcurementTripCostAnalysis } from '@/modules/procurement/trip-cost-analysis'
import { getUnlinkedPurchases, getUnlinkedExpenses } from '@/modules/procurement/queries'
import { getTranslations } from '@/lib/i18n/server'
import { requireAuth } from '@/lib/auth'
import { TripStatusUpdater } from './trip-status-updater'
import { AddTripExpenseModal } from './add-trip-expense-modal'
import { LinkExistingPurchaseModal } from './link-existing-purchase-modal'
import { LinkExistingExpenseModal } from './link-existing-expense-modal'
import { UnlinkItemButton } from './unlink-item-button'
import { EditTripModal } from './edit-trip-modal'
import { SettleHamaliModal } from '@/components/settle-hamali-modal'
import { ViewPhysicalBagsModal } from '@/components/procurement/view-physical-bags-modal'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface TripDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function ProcurementTripDetailPage({ params }: TripDetailPageProps) {
  await requireAuth()
  const { id } = await params
  const [{ t, locale }, analysis, unlinkedPurchases, unlinkedExpenses] = await Promise.all([
    getTranslations(),
    getProcurementTripCostAnalysis(id),
    getUnlinkedPurchases(),
    getUnlinkedExpenses(),
  ])

  if (!analysis) {
    notFound()
  }

  const {
    trip,
    purchases,
    purchasesCount,
    suppliersCount,
    totalPurchasedKg,
    totalReferenceBags,
    totalPhysicalBags,
    tripAvgPhysicalBagWeightKg,
    totalPurchaseValue,
    costs,
    metrics,
    expenses,
    workers,
    payments,
    related,
    profitability,
  } = analysis

  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases/trips"
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
            title="Back to trips"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono font-black text-[#C8943D] text-2xl tracking-tight">
                {trip.tripNumber}
              </span>
              <TripStatusUpdater tripId={trip.id} currentStatus={trip.status} />
              <EditTripModal trip={trip} />
            </div>
            <p className="text-xs text-[#65705F] mt-1 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 font-semibold text-[#283128]">
                <MapPin className="w-3.5 h-3.5 text-[#3F6B3A]" />
                {trip.village}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(trip.tripDate).toLocaleDateString(dateLocale, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <LinkExistingExpenseModal
            tripId={trip.id}
            tripNumber={trip.tripNumber}
            unlinkedExpenses={unlinkedExpenses}
          />
          <AddTripExpenseModal tripId={trip.id} tripNumber={trip.tripNumber} />
          <Link
            href={`/purchases/new?tripId=${trip.id}&village=${encodeURIComponent(trip.village)}`}
            className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('procurement.addPurchaseToTrip')}</span>
          </Link>
        </div>
      </div>

      {/* SECTION 1: Trip Overview */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('procurement.sectionOverview')}
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#65705F]">
            ID: {trip.id}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#3F6B3A]" />
              {t('procurement.villageOrigin')}
            </span>
            <span className="font-bold text-[#283128] text-sm block">{trip.village}</span>
            <span className="text-[11px] text-[#65705F] block">Sourcing mandi / village run</span>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-[#3F6B3A]" />
              {t('procurement.transportVehicle')}
            </span>
            <span className="font-bold text-[#283128] text-sm block">
              {trip.vehicle || t('procurement.notSpecified')}
            </span>
            <div className="pt-0.5">
              {trip.fuelIncluded ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                  <CheckCircle2 className="w-3 h-3" />
                  {t('procurement.fuelIncludedBadge')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                  {t('procurement.fuelNotIncludedBadge')}
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-[#3F6B3A]" />
              {t('procurement.driverName')}
            </span>
            <span className="font-bold text-[#283128] text-sm block">
              {trip.driver || t('procurement.notSpecified')}
            </span>
            <div className="pt-0.5">
              {trip.driverIncluded ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                  <CheckCircle2 className="w-3 h-3" />
                  {t('procurement.driverIncludedBadge')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                  {t('procurement.driverNotIncludedBadge')}
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-[#C8943D]" />
              {t('procurement.purchasesTh')} & {t('procurement.activeFarmers')}
            </span>
            <span className="font-bold text-[#283128] text-sm block">
              {purchasesCount} {purchasesCount === 1 ? t('procurement.farmerCount') : t('procurement.farmersCount')}
            </span>
            <span className="text-[11px] text-[#65705F] block">
              {suppliersCount} unique {suppliersCount === 1 ? t('procurement.farmerCount') : t('procurement.farmersCount')}
            </span>
          </div>
        </div>

        {trip.notes && (
          <div className="p-3 rounded-xl bg-[#FAF4E6]/50 border border-[#E8D5AC]/60 text-xs">
            <span className="text-[10px] font-extrabold text-[#8A5A32] uppercase block">
              {t('procurement.tripRemarks')}
            </span>
            <p className="text-[#283128] mt-0.5">{trip.notes}</p>
          </div>
        )}
      </section>

      {/* SECTION 5: Unit Cost & Landed Analysis (Top Highlight) */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionCostAnalysis')}
              </h2>
              <p className="text-xs text-[#65705F]">
                Factual cost-per-KG and cost-per-reference-bag (43 KG) calculations. Actual KG is the source of truth.
              </p>
            </div>
          </div>
        </div>

        {/* Big Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
          <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#8A5A32] uppercase block">
              {t('procurement.physicalBags') || 'Physical Bags'}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#8A5A32] flex items-center gap-1">
              <Layers className="w-4 h-4 text-[#C8943D]" />
              <span>{totalPhysicalBags}</span>
              <span className="text-xs font-normal">bags</span>
            </p>
            <p className="text-[10px] text-[#8A5A32]">
              {totalPhysicalBags > 0
                ? `${tripAvgPhysicalBagWeightKg.toFixed(1)} kg avg/bag`
                : 'Direct total entries'}
            </p>
          </div>

          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.actualPurchasedKg')}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#283128]">
              {totalPurchasedKg.toLocaleString('en-IN')} <span className="text-xs font-normal">kg</span>
            </p>
            <p className="text-[10px] text-[#65705F]">Actual weighed pod weight</p>
          </div>

          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.rawReferenceBags')}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#283128]">
              {totalReferenceBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })}
            </p>
            <p className="text-[10px] text-[#65705F]">÷ 43 KG raw reference</p>
          </div>

          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#C8943D] uppercase block">
              {t('procurement.groundnutPurchasesCost')}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#283128]">
              ₹{totalPurchaseValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <p className="text-[10px] text-[#65705F]">Raw purchase price</p>
          </div>

          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#8A5A32] uppercase block">
              {t('procurement.tripOperatingExpenses')}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#8A5A32]">
              ₹{costs.totalTripCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <p className="text-[10px] text-[#65705F]">Transport, labour, fuel</p>
          </div>

          <div className="bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#3F6B3A] uppercase block">
              {t('procurement.costPerKg')}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              ₹{metrics.costPerKg.toFixed(2)} <span className="text-xs font-normal">/ kg</span>
            </p>
            <p className="text-[10px] text-[#3F6B3A]/80">Trip cost ÷ Actual KG</p>
          </div>

          <div className="bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl p-3 sm:p-4 space-y-1">
            <span className="text-[10px] font-extrabold text-[#3F6B3A] uppercase block">
              {t('procurement.costPerRefBag')}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              ₹{metrics.costPerReferenceBag.toFixed(2)} <span className="text-xs font-normal">/ bag</span>
            </p>
            <p className="text-[10px] text-[#3F6B3A]/80">Trip cost ÷ 43kg bags</p>
          </div>
        </div>

        {/* Purchase Price vs Procurement Trip Cost Explanatory Banner */}
        <div className="p-4 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-xs space-y-2">
          <div className="flex items-center justify-between font-bold text-[#8A5A32]">
            <span className="flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#C8943D]" />
              {t('procurement.purchasePriceVsTripCost')}
            </span>
            <span className="text-sm font-black text-[#3F6B3A]">
              {t('procurement.allInLandedOutlay')}: ₹{costs.allInLandedOutlay.toLocaleString('en-IN', { maximumFractionDigits: 0 })} (≈ ₹{metrics.effectiveLandedCostPerBag.toFixed(2)} / bag)
            </span>
          </div>
          <p className="text-[11px] text-[#65705F] leading-relaxed">
            {t('procurement.purchasePriceExplanation')}
          </p>
        </div>
      </section>

      {/* SECTION 2: Purchases */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Wheat className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionPurchases')} ({purchases.length})
              </h2>
              <p className="text-xs text-[#65705F]">
                Individual farmer weighments and procurement bills collected during this trip.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LinkExistingPurchaseModal
              tripId={trip.id}
              tripNumber={trip.tripNumber}
              unlinkedPurchases={unlinkedPurchases}
            />
            <Link
              href={`/purchases/new?tripId=${trip.id}&village=${encodeURIComponent(trip.village)}`}
              className="px-3 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('procurement.addPurchase')}</span>
            </Link>
          </div>
        </div>

        {purchases.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-3">
            <Wheat className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('procurement.noLinkedPurchases')}</p>
            <p className="text-xs text-[#65705F] max-w-md mx-auto">
              {t('procurement.linkPurchaseBillPrompt')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">{t('procurement.dateBillTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.farmerTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.villageOrigin')}</th>
                  <th className="py-2.5 px-3">{t('procurement.varietyQualityTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.quantityTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.rateBagTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.sample100gTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.totalTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.paymentTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-2.5 px-3 font-medium">
                      <Link
                        href={`/purchases/${p.id}`}
                        className="font-mono font-bold text-[#C8943D] hover:underline block"
                      >
                        {p.purchaseNumber}
                      </Link>
                      <span className="text-[10px] text-[#65705F]">
                        {new Date(p.purchaseDate).toLocaleDateString(dateLocale, {
                          day: 'numeric',
                          month: 'short',
                          year: '2-digit',
                        })}
                      </span>
                    </td>

                    <td className="py-2.5 px-3">
                      <Link
                        href={`/contacts/${p.supplierId}`}
                        className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline block"
                      >
                        {p.supplierName}
                      </Link>
                      {p.supplierPhone && (
                        <span className="text-[10px] text-[#65705F]">{p.supplierPhone}</span>
                      )}
                      {p.brokerName && (
                        <span className="text-[10px] text-[#8A5A32] block">Broker: {p.brokerName}</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-xs text-[#65705F]">
                      {p.village || 'Field Sourcing'}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold">{p.variety}</span>
                        <span
                          className={cn(
                            'px-1.5 py-0.2 rounded text-[9px] font-bold border uppercase',
                            p.stockState === 'PROCESSED'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                          )}
                        >
                          {p.stockState}
                        </span>
                      </div>
                      <span className="text-[10px] text-[#65705F]">
                        {p.quality || 'Standard'} {p.sizeGrade ? `• ${p.sizeGrade}` : ''}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right font-medium">
                      <span className="font-bold text-[#283128]">{p.totalWeightKg.toLocaleString('en-IN')} kg</span>
                      <span className="block text-[10px] text-[#65705F]">
                        ({Number(p.equivalentBags).toFixed(2)} ref bags)
                      </span>
                      {p.physicalBagsCount > 0 ? (
                        <div className="pt-0.5">
                          <ViewPhysicalBagsModal
                            purchaseNumber={p.purchaseNumber}
                            supplierName={p.supplierName}
                            village={p.village}
                            variety={p.variety}
                            stockState={p.stockState}
                            totalWeightKg={p.totalWeightKg}
                            equivalentBags={p.equivalentBags}
                            referenceBagWeightKg={p.referenceBagWeightKg}
                            bags={p.physicalBags}
                            triggerText={`${p.physicalBagsCount} physical bags`}
                          />
                        </div>
                      ) : (
                        <span className="text-[9px] text-[#65705F]/70 italic">Direct total</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-medium text-[#8A5A32]">
                      ₹{p.ratePerBag.toLocaleString('en-IN')}
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      {p.sampleTested && p.kernelPercentage !== null && p.kernelPercentage !== undefined ? (
                        <span className="font-bold text-[#3F6B3A] text-xs">
                          {Number(p.kernelPercentage).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#65705F]/70 italic">
                          {t('purchases.noSampleRecorded')}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                      ₹{p.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                          p.paymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                          p.paymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                          p.paymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200'
                        )}
                      >
                        {p.paymentStatus}
                      </span>
                      {p.amountDue > 0 && (
                        <span className="block text-[9px] text-rose-700 font-medium">
                          Due: ₹{p.amountDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <UnlinkItemButton
                          itemId={p.id}
                          itemType="PURCHASE"
                          itemLabel={p.purchaseNumber}
                        />
                        <Link
                          href={`/purchases/${p.id}`}
                          className="p-1 inline-flex text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded"
                          title="View Purchase Patti"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Supplier-Wise Physical Bag Summary */}
          {totalPhysicalBags > 0 && (
            <div className="pt-4 border-t border-[#DDD8C9] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#8A5A32]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8A5A32]">
                    Supplier-Wise Physical Bag Weighment Summary
                  </h3>
                </div>
                <span className="text-xs font-medium text-[#65705F]">
                  {totalPhysicalBags} total bags across {purchases.filter((p) => p.physicalBagsCount > 0).length} suppliers
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#DDD8C9] bg-[#FAF4E6]/40">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAF4E6] text-[#8A5A32] font-semibold border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-2 px-3">Supplier</th>
                      <th className="py-2 px-3 text-right">Physical Bags</th>
                      <th className="py-2 px-3 text-right">Actual KG</th>
                      <th className="py-2 px-3 text-right">Avg Bag Wt</th>
                      <th className="py-2 px-3 text-right">Std Ref Bags</th>
                      <th className="py-2 px-3 text-center">Weighment Sheet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60">
                    {purchases.map((p) => (
                      <tr key={`bag-summary-${p.id}`} className="hover:bg-[#FAF4E6]/80 transition-colors">
                        <td className="py-2 px-3">
                          <span className="font-bold text-[#283128]">{p.supplierName}</span>
                          {p.village && (
                            <span className="block text-[10px] text-[#65705F]">{p.village}</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-[#8A5A32]">
                          {p.physicalBagsCount > 0 ? `${p.physicalBagsCount} bags` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-medium text-[#283128]">
                          {p.totalWeightKg.toLocaleString('en-IN')} kg
                        </td>
                        <td className="py-2 px-3 text-right text-[#65705F]">
                          {p.physicalBagsCount > 0 ? `${p.avgPhysicalBagWeightKg.toFixed(2)} kg` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-medium text-[#283128]">
                          {Number(p.equivalentBags).toFixed(2)} bags
                          <span className="block text-[9px] text-[#65705F]">
                            ({p.referenceBagWeightKg}kg ref)
                          </span>
                        </td>
                        <td className="py-2 px-3 text-center">
                          {p.physicalBagsCount > 0 ? (
                            <ViewPhysicalBagsModal
                              purchaseNumber={p.purchaseNumber}
                              supplierName={p.supplierName}
                              village={p.village}
                              variety={p.variety}
                              stockState={p.stockState}
                              totalWeightKg={p.totalWeightKg}
                              equivalentBags={p.equivalentBags}
                              referenceBagWeightKg={p.referenceBagWeightKg}
                              bags={p.physicalBags}
                              triggerText="View Sheet"
                            />
                          ) : (
                            <span className="text-[10px] text-[#65705F]/60 italic">Direct Entry</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {/* Trip Total Footer */}
                    <tr className="bg-[#FAF4E6] font-bold text-[#283128] border-t border-[#DDD8C9]">
                      <td className="py-2 px-3">Trip Total</td>
                      <td className="py-2 px-3 text-right text-[#8A5A32]">{totalPhysicalBags} bags</td>
                      <td className="py-2 px-3 text-right">{totalPurchasedKg.toLocaleString('en-IN')} kg</td>
                      <td className="py-2 px-3 text-right text-[#65705F]">
                        {totalPhysicalBags > 0 ? `${tripAvgPhysicalBagWeightKg.toFixed(2)} kg` : '—'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {totalReferenceBags.toLocaleString('en-IN', { maximumFractionDigits: 2 })} bags
                      </td>
                      <td className="py-2 px-3"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>

      {/* SECTION 3: Trip Operating Costs */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#8A5A32]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionTripCosts')} ({expenses.length})
              </h2>
              <p className="text-xs text-[#65705F]">
                Itemized operating costs with verified categorization. Zero double-counting.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LinkExistingExpenseModal
              tripId={trip.id}
              tripNumber={trip.tripNumber}
              unlinkedExpenses={unlinkedExpenses}
            />
            <AddTripExpenseModal tripId={trip.id} tripNumber={trip.tripNumber} />
          </div>
        </div>

        {/* Cost Category Breakdown Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.vehicleRentalCost')}
            </span>
            <p className="text-base font-bold text-[#283128]">
              ₹{costs.vehicleRentalCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <span className="text-[10px] text-[#65705F] block">Freight hire</span>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.fuelCost')}
            </span>
            <p className="text-base font-bold text-[#283128]">
              ₹{costs.separateFuelCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <span className="text-[10px] text-[#65705F] block">
              {trip.fuelIncluded && costs.separateFuelCost === 0 ? (
                <span className="text-[#3F6B3A] font-semibold">{t('procurement.includedInVehicleRental')}</span>
              ) : costs.separateFuelCost > 0 ? (
                <span className="text-[#8A5A32] font-semibold">{t('procurement.separateChargeRecorded')}</span>
              ) : (
                t('procurement.noneRecorded')
              )}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.driverCost')}
            </span>
            <p className="text-base font-bold text-[#283128]">
              ₹{costs.separateDriverCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <span className="text-[10px] text-[#65705F] block">
              {trip.driverIncluded && costs.separateDriverCost === 0 ? (
                <span className="text-[#3F6B3A] font-semibold">{t('procurement.includedInVehicleRental')}</span>
              ) : costs.separateDriverCost > 0 ? (
                <span className="text-[#8A5A32] font-semibold">{t('procurement.separateChargeRecorded')}</span>
              ) : (
                t('procurement.noneRecorded')
              )}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.workerLabourCost')}
            </span>
            <p className="text-base font-bold text-[#283128]">
              ₹{costs.workerLabourCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <span className="text-[10px] text-[#65705F] block">Hamali wages</span>
          </div>

          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
              {t('procurement.otherTripCosts')}
            </span>
            <p className="text-base font-bold text-[#283128]">
              ₹{costs.otherExpensesCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
            <span className="text-[10px] text-[#65705F] block">Tolls, weighbridge, etc.</span>
          </div>
        </div>

        {/* Expenses List */}
        {expenses.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-3">
            <Receipt className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('procurement.noLinkedExpenses')}</p>
            <p className="text-xs text-[#65705F] max-w-md mx-auto">
              {t('procurement.linkExpensePrompt')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">{t('procurement.dateTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.categoryTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.descriptionTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.incurredTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.paidTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.dueTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.statusTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-[#283128]">
                      {new Date(exp.expenseDate).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]">
                        {exp.category}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 font-medium text-[#283128]">
                      <span>{exp.description}</span>
                      {exp.notes && (
                        <span className="text-[10px] text-[#65705F] block">{exp.notes}</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                      ₹{exp.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-2.5 px-3 text-right font-semibold text-[#3F6B3A]">
                      ₹{exp.amountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-2.5 px-3 text-right font-semibold text-[#C8943D]">
                      ₹{exp.amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                          exp.paymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                          exp.paymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                          exp.paymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200'
                        )}
                      >
                        {exp.paymentStatus}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <UnlinkItemButton
                          itemId={exp.id}
                          itemType="EXPENSE"
                          itemLabel={exp.description}
                        />
                        <Link
                          href="/money"
                          className="p-1 inline-flex text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded"
                          title="View in Money Ledger"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 4: Workers */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#DDD8C9] pb-3 gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionWorkers')} ({workers.length})
              </h2>
              <p className="text-xs text-[#65705F]">
                Hamali loading & unloading workers assigned to this field trip.
              </p>
            </div>
          </div>
          {payments.workerWagesDue > 0 && (
            <SettleHamaliModal
              tripId={trip.id}
              tripNumber={trip.tripNumber}
              amountDue={payments.workerWagesDue}
              mode="ALL"
              triggerIcon={true}
            />
          )}
        </div>

        {/* Worker Notice Banner */}
        <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#C8943D] shrink-0 mt-0.5" />
          <p className="text-[#65705F] text-[11px] leading-relaxed">
            {t('procurement.workerPaymentNotice')}
          </p>
        </div>

        {workers.length === 0 ? (
          <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-1">
            <p className="text-xs font-semibold text-[#65705F]">
              No individual worker labour expenses recorded for this trip yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">{t('procurement.workerName')}</th>
                  <th className="py-2.5 px-3">{t('procurement.workDate')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.wagesIncurred')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.wagesPaid')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.wagesDue')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.statusTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {workers.map((w) => (
                  <tr key={w.expenseId} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-[#283128]">
                      {w.workerId ? (
                        <Link href="/workers" className="hover:underline hover:text-[#3F6B3A]">
                          {w.workerName}
                        </Link>
                      ) : (
                        <span>{w.workerName}</span>
                      )}
                      {w.notes && <span className="block text-[10px] text-[#65705F] font-normal">{w.notes}</span>}
                    </td>

                    <td className="py-2.5 px-3 text-xs text-[#65705F]">
                      {new Date(w.workDate).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                      ₹{w.amountIncurred.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-2.5 px-3 text-right font-semibold text-[#3F6B3A]">
                      ₹{w.amountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-2.5 px-3 text-right font-semibold text-[#C8943D]">
                      ₹{w.amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                          w.paymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                          w.paymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                          w.paymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200'
                        )}
                      >
                        {w.paymentStatus}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      {w.amountDue > 0 ? (
                        <SettleHamaliModal
                          tripId={trip.id}
                          tripNumber={trip.tripNumber}
                          expenseId={w.expenseId}
                          workerName={w.workerName}
                          amountDue={w.amountDue}
                          mode="SINGLE"
                          triggerIcon={false}
                          triggerText={t('procurement.settleHamali') || 'Settle'}
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3F6B3A]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{t('procurement.settledBadge') || 'Settled'}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 6: Payment Status */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-[#C8943D]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionPaymentStatus')}
              </h2>
              <p className="text-xs text-[#65705F]">
                Audit of cost incurred vs cash settled. Trip cost remains total incurred regardless of payment status.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Sourcing / Purchases Payments */}
          <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#65705F] uppercase text-[10px]">
                Groundnut Purchases
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                  payments.purchasesPaymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                  payments.purchasesPaymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                  payments.purchasesPaymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200',
                  payments.purchasesPaymentStatus === 'N/A' && 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                )}
              >
                {payments.purchasesPaymentStatus}
              </span>
            </div>
            <div className="space-y-1 pt-1 border-t border-[#DDD8C9]/60">
              <div className="flex justify-between">
                <span className="text-[#65705F]">Incurred (Payable):</span>
                <span className="font-bold text-[#283128]">₹{payments.purchasesIncurred.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#65705F]">Paid so far:</span>
                <span className="font-bold text-[#3F6B3A]">₹{payments.purchasesPaid.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#65705F]">Balance Due:</span>
                <span className="font-bold text-rose-700">₹{payments.purchasesDue.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Trip Operating Expenses Payments */}
          <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#65705F] uppercase text-[10px]">
                Trip Operating Expenses
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                  payments.tripCostPaymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                  payments.tripCostPaymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                  payments.tripCostPaymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200',
                  payments.tripCostPaymentStatus === 'N/A' && 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                )}
              >
                {payments.tripCostPaymentStatus}
              </span>
            </div>
            <div className="space-y-1 pt-1 border-t border-[#DDD8C9]/60">
              <div className="flex justify-between">
                <span className="text-[#65705F]">Incurred (Trip Cost):</span>
                <span className="font-bold text-[#283128]">₹{payments.tripCostIncurred.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#65705F]">Paid so far:</span>
                <span className="font-bold text-[#3F6B3A]">₹{payments.tripCostPaid.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#65705F]">Outstanding Due:</span>
                <span className="font-bold text-rose-700">₹{payments.tripCostDue.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Worker Wages Payments */}
          <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#65705F] uppercase text-[10px]">
                Hamali Worker Wages
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                  payments.workerPaymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                  payments.workerPaymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                  payments.workerPaymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200',
                  payments.workerPaymentStatus === 'N/A' && 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                )}
              >
                {payments.workerPaymentStatus}
              </span>
            </div>
            <div className="space-y-1 pt-1 border-t border-[#DDD8C9]/60">
              <div className="flex justify-between">
                <span className="text-[#65705F]">Wages Incurred:</span>
                <span className="font-bold text-[#283128]">₹{payments.workerWagesIncurred.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#65705F]">Paid so far:</span>
                <span className="font-bold text-[#3F6B3A]">₹{payments.workerWagesPaid.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#65705F]">Wages Due:</span>
                <span className="font-bold text-rose-700">₹{payments.workerWagesDue.toLocaleString('en-IN')}</span>
              </div>
            </div>
            {payments.workerWagesDue > 0 && (
              <div className="pt-2 border-t border-[#DDD8C9]/60">
                <SettleHamaliModal
                  tripId={trip.id}
                  tripNumber={trip.tripNumber}
                  amountDue={payments.workerWagesDue}
                  mode="ALL"
                  triggerIcon={true}
                  triggerText={`${t('procurement.settleHamali') || 'Settle Hamali'} (₹${payments.workerWagesDue.toLocaleString('en-IN')})`}
                  triggerClassName="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#2F562C] text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 7: Traceable Source Records */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionRelatedRecords')}
              </h2>
              <p className="text-xs text-[#65705F]">
                Clickable traceability to original entity records in the SaaS ledger.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Farmers */}
          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-[#3F6B3A]" />
              Sourcing Farmers ({related.suppliers.length})
            </span>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {related.suppliers.map((s) => (
                <Link
                  key={s.id}
                  href={`/contacts/${s.id}`}
                  className="p-1.5 rounded bg-[#FFFDF7] border border-[#DDD8C9] flex items-center justify-between hover:bg-[#EBF2E8] transition-colors block"
                >
                  <span className="font-bold text-[#283128] truncate">{s.name}</span>
                  <ExternalLink className="w-3 h-3 text-[#65705F] shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          {/* Purchases */}
          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <Wheat className="w-3.5 h-3.5 text-[#C8943D]" />
              Purchase Bills ({purchases.length})
            </span>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {purchases.map((p) => (
                <Link
                  key={p.id}
                  href={`/purchases/${p.id}`}
                  className="p-1.5 rounded bg-[#FFFDF7] border border-[#DDD8C9] flex items-center justify-between hover:bg-[#EBF2E8] transition-colors block"
                >
                  <span className="font-mono font-bold text-[#C8943D]">{p.purchaseNumber}</span>
                  <span className="text-[10px] text-[#65705F]">{p.totalWeightKg}kg</span>
                  <ExternalLink className="w-3 h-3 text-[#65705F] shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          {/* Storage Locations */}
          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <Warehouse className="w-3.5 h-3.5 text-[#3F6B3A]" />
              Godown Lots ({related.storageLocations.length})
            </span>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {related.storageLocations.map((loc) => (
                <Link
                  key={loc.id}
                  href="/stock"
                  className="p-1.5 rounded bg-[#FFFDF7] border border-[#DDD8C9] flex items-center justify-between hover:bg-[#EBF2E8] transition-colors block"
                >
                  <span className="font-semibold text-[#283128] truncate">{loc.name}</span>
                  <ExternalLink className="w-3 h-3 text-[#65705F] shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          {/* Operating Expenses */}
          <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-2">
            <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
              <Receipt className="w-3.5 h-3.5 text-[#8A5A32]" />
              Expenses in Ledger ({expenses.length})
            </span>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {expenses.map((exp) => (
                <Link
                  key={exp.id}
                  href="/money"
                  className="p-1.5 rounded bg-[#FFFDF7] border border-[#DDD8C9] flex items-center justify-between hover:bg-[#EBF2E8] transition-colors block"
                >
                  <span className="font-semibold text-[#283128] truncate">{exp.category}</span>
                  <span className="font-bold text-[#8A5A32]">₹{exp.amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                  <ExternalLink className="w-3 h-3 text-[#65705F] shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: Purchase Profitability Impact */}
      <section className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.sectionProfitabilityImpact')}
              </h2>
              <p className="text-xs text-[#65705F]">
                Traceability into the Purchase-to-Sale Profit system without artificial allocation guesses.
              </p>
            </div>
          </div>
        </div>

        {profitability.allocationStatus === 'SOLE_PURCHASE_DIRECT' && (
          <div className="p-4 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] space-y-3">
            <div className="flex items-center justify-between font-bold text-[#3F6B3A]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
                Direct 100% Attribution (Sole Purchase)
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-[#3F6B3A] text-white">
                Reliably Traceable
              </span>
            </div>
            <p className="text-xs text-[#283128]">
              {t('procurement.solePurchaseDirectLink', { number: profitability.solePurchaseNumber || '' })} Total trip operating expenses: <strong>₹{costs.totalTripCost.toLocaleString('en-IN')}</strong>.
            </p>
            <div>
              <Link
                href={`/purchases/${profitability.solePurchaseId}/profitability`}
                className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span>{t('procurement.viewPurchaseProfitability')}</span>
                <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
              </Link>
            </div>
          </div>
        )}

        {profitability.allocationStatus === 'UNAVAILABLE' && (
          <div className="p-4 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] space-y-3">
            <div className="flex items-center justify-between font-bold text-[#8A5A32]">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#C8943D]" />
                {t('procurement.allocationUnavailableBadge')}
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-[#C8943D] text-white font-bold">
                Trip-Level Tracking Only
              </span>
            </div>
            <p className="text-xs text-[#283128] leading-relaxed">
              {t('procurement.allocationUnavailableNotice', { count: purchasesCount })}
            </p>
            <div className="p-3 bg-[#FFFDF7] rounded-lg border border-[#DDD8C9] text-xs space-y-1">
              <span className="font-extrabold text-[#65705F] uppercase text-[10px] block">
                Trip Sourcing Outlay
              </span>
              <p className="font-bold text-[#283128]">
                Total Trip Operating Expenses: ₹{costs.totalTripCost.toLocaleString('en-IN')} across {purchasesCount} farmer purchases ({totalPurchasedKg.toLocaleString('en-IN')} kg).
              </p>
            </div>
          </div>
        )}

        {profitability.allocationStatus === 'NO_PURCHASES' && (
          <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-1">
            <p className="text-xs font-semibold text-[#65705F]">
              {t('procurement.noPurchasesLinkedNotice')}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
