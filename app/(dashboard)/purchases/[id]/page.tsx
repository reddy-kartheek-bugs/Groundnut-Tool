import { notFound } from 'next/navigation'
import Link from 'next/link'
import { db } from '@/lib/db'
import { getTranslations } from '@/lib/i18n/server'
import { getPurchaseById, getProcurementTrips } from '@/modules/procurement/queries'
import RecordPaymentModal from './record-payment-modal'
import { PurchaseTripCard } from './purchase-trip-card'
import { SharePurchasePattiButton } from '@/components/purchases/share-purchase-patti-button'
import {
  ArrowLeft,
  ShoppingBag,
  User,
  Scale,
  Phone,
  MapPin,
  Clock,
  CreditCard,
  Building,
  Warehouse,
  Factory,
  Receipt,
  Wheat,
  Layers,
  TrendingUp,
  GitMerge,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const statusBadgeStyles: Record<string, string> = {
  UNPAID: 'bg-rose-50 text-rose-700 border-rose-200',
  PARTIAL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  PAID: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
}

interface PurchaseDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function PurchaseDetailPage({ params }: PurchaseDetailPageProps) {
  const { id } = await params
  const [{ t, locale }, purchase, allTrips] = await Promise.all([
    getTranslations(),
    getPurchaseById(id),
    getProcurementTrips(),
  ])

  if (!purchase) {
    notFound()
  }

  const tenant = purchase.tenantId
    ? await db.tenant.findUnique({
        where: { id: purchase.tenantId },
        select: { name: true },
      })
    : null

  const totalAmount = Number(purchase.totalAmount)
  const amountPaid = Number(purchase.amountPaid)
  const amountDue = Number(purchase.amountDue)
  const weightKg = Number(purchase.totalWeightKg)
  const refBagKg = Number(purchase.referenceBagWeightKg)
  const equivalentBags = Number(purchase.equivalentBags)
  const ratePerBag = Number(purchase.ratePerBag)

  const physicalBags = purchase.physicalBags || []
  const hasPhysicalBags = physicalBags.length > 0
  const physicalBagsCount = physicalBags.length
  const physicalTotalKg = physicalBags.reduce((sum, b) => sum + Number(b.weightKg), 0)
  const avgPhysicalBagWeight = physicalBagsCount > 0 ? physicalTotalKg / physicalBagsCount : 0

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Bar with Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/purchases?type=${purchase.stockState}`}
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-[#C8943D] text-xl">
                {purchase.purchaseNumber}
              </span>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase',
                  statusBadgeStyles[purchase.paymentStatus]
                )}
              >
                {purchase.paymentStatus}
              </span>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase flex items-center gap-1.5',
                  purchase.stockState === 'PROCESSED'
                    ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                    : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                )}
              >
                {purchase.stockState === 'PROCESSED' ? (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    <span>{t('purchases.processedKernels50Ref')}</span>
                  </>
                ) : (
                  <>
                    <Wheat className="w-3.5 h-3.5" />
                    <span>{t('purchases.rawPods43Ref')}</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('purchases.recordedOn')}{' '}
              {new Date(purchase.purchaseDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        {/* Record Payment CTA & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <SharePurchasePattiButton
            data={{
              businessName: tenant?.name,
              purchaseNumber: purchase.purchaseNumber,
              date: new Date(purchase.purchaseDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
              supplierName: purchase.supplier.name,
              supplierPhone: purchase.supplier.phone,
              variety: purchase.variety,
              quality: purchase.quality,
              stockState: purchase.stockState as 'RAW' | 'PROCESSED',
              actualKg: weightKg,
              equivalentBags,
              ratePerBag,
              grossTotal: totalAmount,
              amountPaid,
              balanceDue: amountDue,
              sampleCrackingPercentage: purchase.kernelPercentage
                ? Number(purchase.kernelPercentage)
                : null,
            }}
          />
          <Link
            href={`/purchases/${purchase.id}/traceability`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <GitMerge className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.tabStockTraceability')}</span>
          </Link>
          <Link
            href={`/purchases/${purchase.id}/profitability`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <TrendingUp className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.tabProfitability')}</span>
          </Link>
          <RecordPaymentModal
            purchaseId={purchase.id}
            purchaseNumber={purchase.purchaseNumber}
            amountDue={amountDue}
            supplierName={purchase.supplier.name}
          />
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex border-b border-[#DDD8C9] gap-4">
        <div className="pb-2.5 px-1 text-sm font-bold text-[#3F6B3A] border-b-2 border-[#3F6B3A] flex items-center gap-1.5">
          <Receipt className="w-4 h-4" />
          <span>{t('purchases.tabDigitalPatti')}</span>
        </div>
        <Link
          href={`/purchases/${purchase.id}/traceability`}
          className="pb-2.5 px-1 text-sm font-semibold text-[#65705F] hover:text-[#283128] border-b-2 border-transparent transition-colors flex items-center gap-1.5"
        >
          <GitMerge className="w-4 h-4 text-[#3F6B3A]" />
          <span>{t('purchases.tabStockTraceability')}</span>
        </Link>
        <Link
          href={`/purchases/${purchase.id}/profitability`}
          className="pb-2.5 px-1 text-sm font-semibold text-[#65705F] hover:text-[#283128] border-b-2 border-transparent transition-colors flex items-center gap-1.5"
        >
          <TrendingUp className="w-4 h-4" />
          <span>{t('purchases.tabProfitability')}</span>
        </Link>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            {t('purchases.totalPurchaseAmount')}
          </span>
          <p className="text-2xl font-black text-[#283128] tracking-tight">
            ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#65705F]/80">
            {equivalentBags} {t('purchases.equivalentBags').toLowerCase()} ({refBagKg}kg ref) @ ₹{ratePerBag.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">
            {t('purchases.amountPaid')}
          </span>
          <p className="text-2xl font-black text-[#3F6B3A] tracking-tight">
            ₹{amountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#65705F]/80">{purchase.payments.length} {t('purchases.paymentRecords')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider">
            {t('purchases.balanceDuePayable')}
          </span>
          <p
            className={cn(
              'text-2xl font-black tracking-tight',
              amountDue > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'
            )}
          >
            ₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#65705F]/80">
            {amountDue > 0 ? t('purchases.paymentFollowUpPending') : t('purchases.fullPaymentCleared')}
          </p>
        </div>
      </div>

      {/* Procurement Trip Logistics Link & Action Card */}
      <PurchaseTripCard
        purchaseId={purchase.id}
        purchaseNumber={purchase.purchaseNumber}
        currentTrip={
          purchase.procurementTrip
            ? {
                id: purchase.procurementTrip.id,
                tripNumber: purchase.procurementTrip.tripNumber,
                village: purchase.procurementTrip.village,
                vehicle: purchase.procurementTrip.vehicle,
                driver: purchase.procurementTrip.driver,
              }
            : null
        }
        availableTrips={allTrips.map((t) => ({
          id: t.id,
          tripNumber: t.tripNumber,
          village: t.village,
          tripDate: (t.tripDate instanceof Date ? t.tripDate : new Date(t.tripDate)).toISOString(),
        }))}
      />

      {/* Digital Patti Transaction Details */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-lg font-bold text-[#283128]">
              {purchase.stockState === 'PROCESSED'
                ? t('purchases.processedWholesalePatti')
                : t('purchases.rawPodsProcurementPatti')}
            </h2>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 bg-[#F7F4EA] text-[#283128] rounded-lg border border-[#DDD8C9]">
            {purchase.stockState === 'PROCESSED' ? t('purchases.processedWholesale') : purchase.sourceType.replace('_', ' ')}
          </span>
        </div>

        {/* Supplier & Broker Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#3F6B3A]" />
              <span>{purchase.stockState === 'PROCESSED' ? t('purchases.traderSupplierDetails') : t('purchases.farmerSupplierDetails')}</span>
            </span>
            <div>
              <Link
                href={`/contacts/${purchase.supplier.id}`}
                className="font-bold text-[#283128] text-base hover:text-[#3F6B3A] hover:underline inline-flex items-center gap-1.5"
              >
                <span>{purchase.supplier.name}</span>
                <span className="text-xs font-semibold text-[#3F6B3A]">→</span>
              </Link>
              {purchase.supplier.phone && (
                <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-1">
                  <Phone className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                  <a href={`tel:${purchase.supplier.phone}`} className="hover:underline">
                    {purchase.supplier.phone}
                  </a>
                </p>
              )}
              {purchase.supplier.location && (
                <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#65705F] shrink-0" />
                  <span>{purchase.supplier.location}</span>
                </p>
              )}
              <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                <span>
                  {t('purchases.sourcingVillageLabel')}:{' '}
                  <strong className="text-[#283128]">
                    {purchase.village || purchase.supplier.location || t('purchases.unknownLocation')}
                  </strong>
                </span>
              </p>
              {purchase.procurementTrip && (
                <div className="mt-2 pt-2 border-t border-[#DDD8C9]/60">
                  <Link
                    href={`/purchases/trips/${purchase.procurementTrip.id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFDF7] hover:bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC] rounded-lg text-xs font-bold transition-colors"
                  >
                    <span>{t('purchases.procurementTrip')}: {purchase.procurementTrip.tripNumber}</span>
                    {purchase.procurementTrip.village && (
                      <span className="text-[#65705F] font-normal">({purchase.procurementTrip.village})</span>
                    )}
                  </Link>
                </div>
              )}
            </div>
          </div>

          {purchase.broker && (
            <div className="space-y-2 border-t sm:border-t-0 sm:border-l border-[#DDD8C9] pt-3 sm:pt-0 sm:pl-6">
              <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-[#C8943D]" />
                <span>{t('purchases.brokerDetails')}</span>
              </span>
              <div>
                <p className="font-bold text-[#283128] text-base">{purchase.broker.name}</p>
                {purchase.broker.phone && (
                  <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-1">
                    <Phone className="w-3.5 h-3.5 text-[#C8943D] shrink-0" />
                    <span>{purchase.broker.phone}</span>
                  </p>
                )}
                {purchase.broker.location && (
                  <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#65705F] shrink-0" />
                    <span>{purchase.broker.location}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 100g Raw Pod Sample Testing Intelligence */}
        <div className="space-y-2.5 bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Wheat className="w-4 h-4 text-[#3F6B3A]" />
              <span>{t('purchases.sampleTestingKernelYield')}</span>
            </h3>
            {purchase.sampleTested && purchase.kernelPercentage !== null ? (
              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                {Number(purchase.kernelPercentage).toFixed(1)}% {t('purchases.derivedKernelYield')}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#F7F4EA] text-[#65705F] border border-[#DDD8C9]">
                {t('purchases.noSampleRecorded')}
              </span>
            )}
          </div>

          {purchase.sampleTested && purchase.kernelPercentage !== null ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">{t('purchases.samplePodWeight')}</span>
                <span className="font-bold text-[#283128] text-sm">
                  {purchase.sampleWeightGrams ? Number(purchase.sampleWeightGrams) : 100} g
                </span>
              </div>
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">{t('purchases.extractedKernelWeight')}</span>
                <span className="font-bold text-[#3F6B3A] text-sm">
                  {purchase.kernelWeightGrams ? Number(purchase.kernelWeightGrams) : 0} g
                </span>
              </div>
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">{t('purchases.derivedKernelYield')}</span>
                <span className="font-black text-[#3F6B3A] text-sm">
                  {Number(purchase.kernelPercentage).toFixed(2)}%
                </span>
              </div>
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">{t('purchases.shellWasteRatio')}</span>
                <span className="font-bold text-[#8A5A32] text-sm">
                  {(100 - Number(purchase.kernelPercentage)).toFixed(2)}%
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic">
              {t('purchases.noSampleRecordedNote')}
            </p>
          )}
        </div>

        {/* Weighment & Rate Breakdown Table */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.weighmentSettlementUnits')}</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">{t('purchases.varietyAndState')}</span>
              <span className="font-bold text-[#283128] block">{purchase.variety}</span>
              <div className="text-[11px] font-bold block">
                {purchase.stockState === 'PROCESSED' ? (
                  <span className="inline-flex items-center gap-1 text-[#8A5A32]">
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('purchases.kernelLabel')} ({(purchase as unknown as { quality?: string | null; sizeGrade?: string | null }).quality || 'Standard'} • {(purchase as unknown as { quality?: string | null; sizeGrade?: string | null }).sizeGrade || 'Grade A'})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#3F6B3A]">
                    <Wheat className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('purchases.rawPodsInShell')}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">{t('purchases.totalWeightKg')}</span>
              <span className="font-bold text-[#283128]">{weightKg.toLocaleString('en-IN')} kg</span>
              <span className="text-[10px] text-[#65705F] block">{t('purchases.measuredPhysicalWeight')}</span>
            </div>

            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">{t('purchases.settlementUnit')}</span>
              <span className="font-bold text-[#C8943D]">{refBagKg} kg / bag</span>
              <span className="text-[10px] text-[#65705F] block">
                {purchase.stockState === 'PROCESSED' ? t('purchases.cleanedKernelBasis') : t('purchases.rawPodBasis')}
              </span>
            </div>

            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">{t('purchases.derivedBags')}</span>
              <span className="font-black text-[#C8943D] text-base">{equivalentBags} {t('purchases.equivalentBags').toLowerCase()}</span>
              <span className="text-[10px] text-[#65705F] block">{t('purchases.autoCalculated')}</span>
            </div>
          </div>

          {/* Physical Bag-Wise Weighment Section */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#8A5A32]" />
                <span>{t('procurement.physicalBags') || 'Physical Bag Weighment'}</span>
              </h4>
              {hasPhysicalBags ? (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                  {physicalBagsCount} physical bags • {avgPhysicalBagWeight.toFixed(2)} kg avg
                </span>
              ) : (
                <span className="text-[11px] text-[#65705F]/80 italic">
                  Direct Total Entry (Single aggregate weighment)
                </span>
              )}
            </div>

            {hasPhysicalBags ? (
              <div className="bg-[#FAF4E6]/50 rounded-xl border border-[#E8D5AC] p-3.5 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-[#FFFDF7] p-2.5 rounded-lg border border-[#DDD8C9]">
                    <span className="text-[10px] text-[#65705F] uppercase font-bold block">Physical Bags</span>
                    <span className="text-base font-black text-[#8A5A32]">{physicalBagsCount} bags</span>
                  </div>
                  <div className="bg-[#FFFDF7] p-2.5 rounded-lg border border-[#DDD8C9]">
                    <span className="text-[10px] text-[#65705F] uppercase font-bold block">Actual Sum</span>
                    <span className="text-base font-black text-[#283128]">{physicalTotalKg.toFixed(2)} kg</span>
                  </div>
                  <div className="bg-[#FFFDF7] p-2.5 rounded-lg border border-[#DDD8C9]">
                    <span className="text-[10px] text-[#65705F] uppercase font-bold block">Avg Bag Weight</span>
                    <span className="text-base font-black text-[#65705F]">{avgPhysicalBagWeight.toFixed(2)} kg</span>
                  </div>
                  <div className="bg-[#FFFDF7] p-2.5 rounded-lg border border-[#DDD8C9]">
                    <span className="text-[10px] text-[#65705F] uppercase font-bold block">Standard Ref Bags</span>
                    <span className="text-base font-black text-[#3F6B3A]">{equivalentBags} bags ({refBagKg}kg)</span>
                  </div>
                </div>

                {/* Responsive Bag Weight Matrix */}
                <div>
                  <span className="text-[10px] font-bold text-[#65705F] uppercase tracking-wider block mb-1.5">
                    Bag-by-Bag Weight Sheet (KG)
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto p-1 bg-[#FFFDF7] rounded-lg border border-[#DDD8C9]">
                    {physicalBags.map((bag) => (
                      <div
                        key={bag.id}
                        className="p-1.5 bg-[#FAF4E6] rounded border border-[#E8D5AC]/60 text-center"
                      >
                        <span className="text-[9px] font-bold text-[#8A5A32] block">#{bag.bagNumber}</span>
                        <span className="text-xs font-black text-[#283128]">{Number(bag.weightKg).toFixed(1)}</span>
                        <span className="text-[9px] text-[#65705F] block">kg</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] text-xs text-[#65705F]">
                Individual physical bag weights were not logged for this purchase lot. Total pod weight of{' '}
                <strong className="text-[#283128]">{weightKg} kg</strong> was entered as a direct weighment.
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        {purchase.notes && (
          <div className="bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] text-xs space-y-1">
            <span className="font-bold text-[#65705F] uppercase tracking-wider block">{t('purchases.notesRemarks')}</span>
            <p className="text-[#283128] leading-relaxed">{purchase.notes}</p>
          </div>
        )}
      </div>

      {/* Additive Payment History Section */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-lg font-bold text-[#283128]">{t('purchases.paymentHistory')}</h2>
          </div>
          <span className="text-xs font-bold text-[#65705F]">
            {purchase.payments.length} {t('purchases.paymentRecords')}
          </span>
        </div>

        {purchase.payments.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2">
            <Clock className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('purchases.noPaymentHistory')}</p>
            <p className="text-xs text-[#65705F]">
              {t('purchases.noPaymentHistoryDesc')}
            </p>
          </div>
        ) : (
          <div className="bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('purchases.dateTh')}</th>
                  <th className="py-3 px-4">{t('purchases.paymentMethodTh')}</th>
                  <th className="py-3 px-4 text-right">{t('purchases.amountPaid')}</th>
                  <th className="py-3 px-4">{t('purchases.notesReferenceTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {purchase.payments.map((pmt) => (
                  <tr key={pmt.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-[#283128]">
                      {new Date(pmt.paymentDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded font-bold text-[11px]">
                        {pmt.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#3F6B3A] text-base">
                      ₹{Number(pmt.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-[#65705F] text-xs">
                      {pmt.notes || <span className="text-[#65705F]/50">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Linked Supplier Tasks */}
      {purchase.tasks.length > 0 && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{t('purchases.linkedTasks')}</span>
          </h3>
          <div className="space-y-2">
            {purchase.tasks.map((task) => (
              <div
                key={task.id}
                className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9] flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-[#283128]">{task.title}</p>
                  <p className="text-[#65705F] mt-0.5">
                    {t('purchases.dueBy')}{' '}
                    {new Date(task.dueDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <span
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[10px] font-bold border uppercase',
                    task.status === 'DONE'
                      ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                      : 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                  )}
                >
                  {task.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Traceability & Lifecycle Audit Trail */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider flex items-center gap-1.5">
              <Warehouse className="w-4 h-4" />
              <span>{t('purchases.traceabilityStockLifecycle')}</span>
            </h3>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('purchases.traceabilityDesc')}
            </p>
          </div>
          <Link
            href={`/purchases/${purchase.id}/traceability`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F2] hover:bg-[#F3EFE3] text-[#3F6B3A] border border-[#DDD8C9] font-bold text-xs transition-colors shadow-xs"
          >
            <GitMerge className="w-3.5 h-3.5" />
            <span>{t('purchases.tabStockTraceability')}</span>
          </Link>
        </div>

        {(!purchase.stocks || purchase.stocks.length === 0) ? (
          <div className="p-4 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs text-[#65705F]">
            {t('purchases.noStockRecordFound')}
          </div>
        ) : (
          <div className="space-y-3">
            {purchase.stocks.map((stk) => {
              const directSales = stk.saleItems || []
              const downstreamProcessings = stk.processings || []

              return (
                <div
                  key={stk.id}
                  className="bg-[#F7F4EA]/70 border border-[#DDD8C9] rounded-xl p-4 space-y-3 text-xs"
                >
                  {/* Stock Lot Info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#DDD8C9]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#283128] text-sm">
                        {t('purchases.lotRoom')}: {stk.storageLocation.name}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#FFFDF7] text-[#3F6B3A] border-[#C6DCC3]">
                        {stk.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="font-medium text-[#65705F]">
                        {t('purchases.currentInGodown')}: <strong className="text-[#283128]">{Number(stk.quantityKg).toLocaleString('en-IN')} kg</strong> (≈ {Number(stk.equivalentBags).toLocaleString('en-IN')} {t('purchases.equivalentBags').toLowerCase()})
                      </div>
                      <Link
                        href={`/stock/${stk.id}/traceability`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3F6B3A] hover:bg-[#345830] text-white font-bold text-[11px] transition-colors shadow-xs"
                      >
                        <GitMerge className="w-3 h-3" />
                        <span>{t('purchases.traceStockBtn')}</span>
                      </Link>
                    </div>
                  </div>

                  {/* Downstream Processing Runs */}
                  {downstreamProcessings.length > 0 && (
                    <div className="space-y-2">
                      <div className="font-bold text-[#3F6B3A] flex items-center gap-1">
                        <Factory className="w-3.5 h-3.5" />
                        <span>{t('purchases.downstreamMilling')} ({downstreamProcessings.length} {downstreamProcessings.length === 1 ? t('purchases.run') : t('purchases.runs')})</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {downstreamProcessings.map((pr) => (
                          <div
                            key={pr.id}
                            className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-lg p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between font-medium">
                              <span className="font-bold text-[#283128]">
                                {t('purchases.run')} #{pr.processingNumber} ({pr.millType.replace('_', ' ')})
                              </span>
                              <span className="text-[#65705F]">
                                {t('purchases.input')}: {Number(pr.inputQuantityKg).toLocaleString('en-IN')} kg
                              </span>
                            </div>

                            {/* Outputs and Sales from this Processing run */}
                            {pr.outputs.map((out) => (
                              <div
                                key={out.id}
                                className="pl-3 border-l-2 border-[#C6DCC3] py-0.5 space-y-1 text-[11px]"
                              >
                                <div className="flex items-center justify-between text-[#65705F]">
                                  <span>
                                    {t('purchases.output')}: <strong className="text-[#283128]">{out.quality} ({out.sizeGrade})</strong> in {out.storageLocation.name}
                                  </span>
                                  <span className="font-semibold text-[#3F6B3A]">
                                    {Number(out.quantityKg).toLocaleString('en-IN')} kg (≈ {Number(out.equivalentBags)} {t('purchases.equivalentBags').toLowerCase()})
                                  </span>
                                </div>
                                {out.stocks.flatMap((s) => s.saleItems).length > 0 && (
                                  <div className="text-[10px] text-[#8A5A32] flex flex-wrap gap-2 pt-0.5">
                                    <span>{t('purchases.soldTo')}:</span>
                                    {out.stocks.flatMap((s) => s.saleItems).map((si) => (
                                      <Link
                                        key={si.id}
                                        href={`/sales/${si.sale.id}`}
                                        className="underline hover:text-[#3F6B3A] font-medium"
                                      >
                                        Sale {si.sale.saleNumber} ({si.sale.customer.name})
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Direct Sales (Raw Pods or Already-Processed Kernels sold directly) */}
                  {directSales.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="font-bold text-[#C8943D] flex items-center gap-1">
                        <Receipt className="w-3.5 h-3.5" />
                        <span>{t('purchases.directSalesFromLot')} ({directSales.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {directSales.map((si) => (
                          <Link
                            key={si.id}
                            href={`/sales/${si.sale.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FFFDF7] border border-[#DDD8C9] rounded-lg text-xs font-medium text-[#283128] hover:border-[#3F6B3A]"
                          >
                            <span>Sale #{si.sale.saleNumber}</span>
                            <span className="text-[#65705F]">({si.sale.customer.name})</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {downstreamProcessings.length === 0 && directSales.length === 0 && (
                    <div className="text-[11px] text-[#65705F] italic">
                      {t('purchases.stockAwaitingMilling')}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
