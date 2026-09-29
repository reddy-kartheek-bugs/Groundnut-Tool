import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Warehouse,
  Wheat,
  Layers,
  ArrowRightLeft,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  MapPin,
  Scale,
  TrendingUp,
} from 'lucide-react'
import { getStockLotTraceability } from '@/modules/inventory/traceability'
import {
  findApplicableMarketPrice,
  calculateLotValuation,
  getMarketPrices,
} from '@/modules/inventory/valuation'
import { getTranslations } from '@/lib/i18n/server'
import { requireAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface StockTraceabilityPageProps {
  params: Promise<{
    id: string
  }>
}

const statusBadgeStyles: Record<string, string> = {
  RAW: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  PROCESSED: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  HUSK: 'bg-[#F4EBE1] text-[#8A5A32] border-[#DDC7B4]',
}

const healthBadgeStyles: Record<string, string> = {
  FULLY_TRACEABLE: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  PARTIALLY_TRACEABLE: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  TRACEABILITY_GAPS: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default async function StockLotTraceabilityPage({ params }: StockTraceabilityPageProps) {
  await requireAuth()
  const { id } = await params
  const { t, locale } = await getTranslations()
  const [data, marketPrices] = await Promise.all([
    getStockLotTraceability(id),
    getMarketPrices(100),
  ])

  if (!data) {
    notFound()
  }

  const { stock, origin, movements, downstreamProcessings, sales, reconciliation, status, traceabilityGaps } = data
  const isTelugu = locale === 'te'

  const applicablePrice = findApplicableMarketPrice(marketPrices, {
    stockState: stock.status,
    variety: stock.variety,
    quality: stock.quality,
    sizeGrade: stock.sizeGrade,
  })

  const lotValuation = calculateLotValuation({
    quantityKg: stock.quantityKg,
    equivalentBags: stock.equivalentBags,
    stockState: stock.status,
    marketPrice: applicablePrice,
  })

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Top Navigation Bar */}
      <div className="border-b border-[#DDD8C9] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/stock?tab=traceability"
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
            title={t('stock.backToStock')}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono font-bold text-[#283128] text-lg sm:text-xl">
                {stock.variety} ({stock.quality || 'Standard'}{stock.sizeGrade ? ` - ${stock.sizeGrade}` : ''})
              </span>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase',
                  statusBadgeStyles[stock.status] || 'bg-gray-50 text-gray-700 border-gray-200'
                )}
              >
                {stock.status === 'RAW'
                  ? t('stock.rawBadge')
                  : stock.status === 'PROCESSED'
                  ? t('stock.processedBadge')
                  : t('stock.huskFilter')}
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-md text-[11px] font-bold border uppercase',
                  healthBadgeStyles[status] || 'bg-gray-50 text-gray-700 border-gray-200'
                )}
              >
                {status === 'FULLY_TRACEABLE'
                  ? t('stock.fullyTraceable')
                  : status === 'PARTIALLY_TRACEABLE'
                  ? t('stock.partiallyTraceable')
                  : t('stock.traceabilityGaps')}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#3F6B3A]" />
              <span>{stock.storageLocationName}</span>
              <span className="text-[#DDD8C9]">•</span>
              <span className="font-mono text-[11px] text-[#65705F]">ID: {stock.id}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {origin.purchase && (
            <Link
              href={`/purchases/${origin.purchase.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs"
            >
              <Wheat className="w-3.5 h-3.5 text-[#C8943D]" />
              <span>{origin.purchase.purchaseNumber}</span>
            </Link>
          )}
          {origin.processing && (
            <Link
              href={`/processing/${origin.processing.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs"
            >
              <Layers className="w-3.5 h-3.5 text-[#3F6B3A]" />
              <span>{origin.processing.processingNumber}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Overview Metric Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider">
            {t('stock.actualWeightTh')}
          </span>
          <p className="text-2xl font-black text-[#283128] tracking-tight">
            {stock.quantityKg.toLocaleString('en-IN')}{' '}
            <span className="text-sm font-semibold text-[#65705F]">KG</span>
          </p>
          <p className="text-xs text-[#65705F]">
            {stock.equivalentBags}{' '}
            {stock.status === 'RAW' ? t('stock.rawBagsRef') : t('stock.processedBagsRef')}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider">
            {t('stock.lotOrigin')}
          </span>
          <p className="text-base font-extrabold text-[#283128] tracking-tight line-clamp-1">
            {origin.title}
          </p>
          <p className="text-xs text-[#65705F] line-clamp-1">
            {origin.description}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider">
            {t('stock.godownMovements')}
          </span>
          <p className="text-2xl font-black text-[#283128] tracking-tight">
            {movements.length}
          </p>
          <p className="text-xs text-[#65705F]">
            {movements.length === 0 ? t('stock.noMovementsForLot') : `${movements.length} godown transfers`}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider">
            {stock.status === 'RAW' ? t('stock.millingConsumption') : t('stock.customerSales')}
          </span>
          <p className="text-2xl font-black text-[#283128] tracking-tight">
            {stock.status === 'RAW' ? downstreamProcessings.length : sales.length}
          </p>
          <p className="text-xs text-[#65705F]">
            {stock.status === 'RAW'
              ? `${reconciliation.consumedInProcessingKg.toLocaleString('en-IN')} kg milled`
              : `${reconciliation.soldInSalesKg.toLocaleString('en-IN')} kg sold`}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#966B24]" />
            <span>{t('stock.estimatedValuationTh')}</span>
          </span>
          {lotValuation.hasPrice && lotValuation.minValuation !== null ? (
            <div>
              <p className="text-base sm:text-lg font-black text-[#966B24] tracking-tight">
                ₹{lotValuation.minValuation.toLocaleString('en-IN')} – ₹{lotValuation.maxValuation?.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-[#65705F]">
                Rate: ₹{lotValuation.minRatePerBag}–{lotValuation.maxRatePerBag}/bag
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs font-semibold text-gray-400 italic">
                {t('stock.marketPriceUnavailable')}
              </p>
              <Link
                href="/stock/market-prices"
                className="text-[11px] font-semibold text-[#3F6B3A] hover:underline block mt-0.5"
              >
                + Set market rate
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Visual Timeline: Lifecycle Chain */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C8943D]" />
            <span>{t('stock.lifecycleFlow')}</span>
          </h2>
          <span className="text-xs text-[#65705F]">
            {isTelugu ? 'ముగింపు నుండి ప్రారంభం వరకు ఖచ్చితమైన వివరాలు' : 'End-to-end movement audit'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Step 1: Origin */}
          <div className="p-3.5 rounded-xl border border-[#DDD8C9] bg-[#FAF8F2] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#65705F] uppercase">
                {origin.type === 'PURCHASE'
                  ? t('stock.stepPurchase')
                  : origin.type === 'PROCESSING_OUTPUT'
                  ? t('stock.stepProcessing')
                  : t('stock.unlinkedOrigin')}
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
            </div>
            <div className="text-xs font-bold text-[#283128]">
              {origin.purchase ? origin.purchase.purchaseNumber : origin.processing ? origin.processing.processingNumber : 'Historical'}
            </div>
            <p className="text-[11px] text-[#65705F] line-clamp-2">
              {origin.purchase
                ? `${origin.purchase.supplierName} (${origin.purchase.village})`
                : origin.processing
                ? `${origin.processing.millType} @ ${origin.processing.outputQuantityKg}kg`
                : 'Direct lot without recorded upstream lot'}
            </p>
          </div>

          {/* Step 2: Storage Godowns */}
          <div className="p-3.5 rounded-xl border border-[#DDD8C9] bg-[#FAF8F2] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#65705F] uppercase">
                {t('stock.stepMovements')}
              </span>
              <ArrowRightLeft className="w-3.5 h-3.5 text-[#C8943D]" />
            </div>
            <div className="text-xs font-bold text-[#283128]">
              {stock.storageLocationName}
            </div>
            <p className="text-[11px] text-[#65705F]">
              {movements.length} {isTelugu ? 'గోడౌన్ బదిలీలు' : 'transfers recorded'}
            </p>
          </div>

          {/* Step 3: Milling or Processing */}
          <div className="p-3.5 rounded-xl border border-[#DDD8C9] bg-[#FAF8F2] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#65705F] uppercase">
                {stock.status === 'RAW' ? t('stock.stepProcessing') : t('stock.stepOutputs')}
              </span>
              {downstreamProcessings.length > 0 ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
              ) : (
                <Clock className="w-3.5 h-3.5 text-[#C8943D]" />
              )}
            </div>
            <div className="text-xs font-bold text-[#283128]">
              {stock.status === 'RAW'
                ? downstreamProcessings.length > 0
                  ? `${downstreamProcessings.length} milling runs`
                  : isTelugu ? 'మిల్లింగ్ వేచియున్నది' : 'Awaiting Milling'
                : `${stock.variety} - ${stock.quality || 'STD'}`}
            </div>
            <p className="text-[11px] text-[#65705F]">
              {stock.status === 'RAW'
                ? `${reconciliation.consumedInProcessingKg} kg sent to mill`
                : `${stock.quantityKg} kg current balance`}
            </p>
          </div>

          {/* Step 4: Customer Sales */}
          <div className="p-3.5 rounded-xl border border-[#DDD8C9] bg-[#FAF8F2] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#65705F] uppercase">
                {t('stock.stepSales')}
              </span>
              {sales.length > 0 ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
              ) : (
                <Clock className="w-3.5 h-3.5 text-[#65705F]" />
              )}
            </div>
            <div className="text-xs font-bold text-[#283128]">
              {sales.length > 0 ? `${sales.length} sale invoices` : isTelugu ? 'అమ్మకం కాలేదు' : 'Unsold Stock'}
            </div>
            <p className="text-[11px] text-[#65705F]">
              {sales.length > 0
                ? `${reconciliation.soldInSalesKg.toLocaleString('en-IN')} kg sold to buyers`
                : isTelugu ? 'గోడౌన్ లో నిల్వ ఉంది' : 'Retained in inventory'}
            </p>
          </div>
        </div>
      </div>

      {/* Upstream Origin Details */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
          <Warehouse className="w-4 h-4 text-[#3F6B3A]" />
          <span>{t('stock.lotOrigin')}</span>
        </h2>

        {origin.type === 'PURCHASE' && origin.purchase && (
          <div className="border border-[#DDD8C9] rounded-xl p-4 bg-[#FAF8F2] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9]/60 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#C8943D] uppercase">
                  {t('stock.originPurchase')}
                </span>
                <div className="text-base font-extrabold text-[#283128]">
                  <Link
                    href={`/purchases/${origin.purchase.id}`}
                    className="hover:underline text-[#3F6B3A]"
                  >
                    {origin.purchase.purchaseNumber}
                  </Link>
                </div>
              </div>
              <div className="text-xs text-[#65705F]">
                {origin.purchase.purchaseDate.toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'రైతు / సరఫరాదారుడు' : 'Supplier / Farmer'}</span>
                <span className="font-bold text-[#283128]">{origin.purchase.supplierName}</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'గ్రామం / ప్రాంతం' : 'Village / Location'}</span>
                <span className="font-bold text-[#283128]">{origin.purchase.village}</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'కొనుగోలు బరువు' : 'Purchased Weight'}</span>
                <span className="font-bold text-[#283128]">{origin.purchase.totalWeightKg.toLocaleString('en-IN')} kg</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'బస్తా ధర' : 'Rate / Bag'}</span>
                <span className="font-bold text-[#283128]">₹{origin.purchase.ratePerBag.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        )}

        {origin.type === 'PROCESSING_OUTPUT' && origin.processing && (
          <div className="border border-[#DDD8C9] rounded-xl p-4 bg-[#FAF8F2] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9]/60 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#3F6B3A] uppercase">
                  {t('stock.originProcessing')}
                </span>
                <div className="text-base font-extrabold text-[#283128]">
                  <Link
                    href={`/processing/${origin.processing.id}`}
                    className="hover:underline text-[#3F6B3A]"
                  >
                    {origin.processing.processingNumber}
                  </Link>
                </div>
              </div>
              <div className="text-xs text-[#65705F]">
                {origin.processing.processingDate.toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'మిల్లు రకం' : 'Mill Type'}</span>
                <span className="font-bold text-[#283128]">
                  {origin.processing.millType === 'OWN_MILL'
                    ? (isTelugu ? 'సొంత మిల్లు' : 'Own Mill')
                    : origin.processing.millType === 'MONTHLY_RENTED_MILL'
                    ? (isTelugu ? 'అద్దె మిల్లు' : 'Monthly Rented Mill')
                    : `${isTelugu ? 'బయటి మిల్లు' : 'External Mill'}: ${origin.processing.externalMillName || ''}`}
                </span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'ముడి సరుకు ఇన్‌పుట్' : 'Milling Raw Input'}</span>
                <span className="font-bold text-[#283128]">{origin.processing.inputQuantityKg.toLocaleString('en-IN')} kg</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'వచ్చిన పప్పు పరిమాణం' : 'Output Produced'}</span>
                <span className="font-bold text-[#283128]">{origin.processing.outputQuantityKg.toLocaleString('en-IN')} kg ({origin.processing.outputQuality})</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'మూల రైతు కొనుగోలు' : 'Original Purchase'}</span>
                <span className="font-bold text-[#283128]">
                  {origin.processing.originalPurchase ? (
                    <Link
                      href={`/purchases/${origin.processing.originalPurchase.id}`}
                      className="text-[#3F6B3A] hover:underline"
                    >
                      {origin.processing.originalPurchase.purchaseNumber} ({origin.processing.originalPurchase.supplierName})
                    </Link>
                  ) : (
                    'Not Available'
                  )}
                </span>
              </div>
            </div>
          </div>
        )}

        {origin.type === 'UNLINKED_HISTORICAL' && (
          <div className="border border-rose-200 rounded-xl p-4 bg-rose-50/50 flex items-start gap-3 text-xs text-rose-800">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-rose-900">{t('stock.unlinkedOrigin')}</p>
              <p className="text-xs text-rose-700 mt-0.5">
                {isTelugu
                  ? 'ఈ సరుకు లాట్ పూర్వపు సిస్టమ్ నుండి నమోదు చేయబడింది, దీనికి ప్రత్యక్ష కొనుగోలు లేదా మిల్లింగ్ రన్ అనుసంధానించబడలేదు.'
                  : 'This stock record was migrated or entered without direct foreign key links to an upstream purchase or milling run. Traceability gap is noted.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Storage Godown Transfers */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('stock.godownMovements')}</span>
          </h2>
          <span className="text-xs text-[#65705F]">
            {movements.length} {isTelugu ? 'బదిలీలు' : 'transfers'}
          </span>
        </div>

        {movements.length === 0 ? (
          <div className="text-xs text-[#65705F] bg-[#FAF8F2] p-4 rounded-xl border border-[#DDD8C9] text-center">
            {t('stock.noMovementsForLot')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#283128]">
              <thead>
                <tr className="border-b border-[#DDD8C9] text-[11px] font-bold text-[#65705F] uppercase bg-[#FAF8F2]">
                  <th className="py-2.5 px-3">{t('stock.dateTimeTh')}</th>
                  <th className="py-2.5 px-3">{t('stock.fromGodownTh')}</th>
                  <th className="py-2.5 px-3">{t('stock.toGodownTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('stock.quantityMovedTh')}</th>
                  <th className="py-2.5 px-3">{t('stock.reasonReferenceTh')}</th>
                  <th className="py-2.5 px-3">{t('stock.handledByTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F2]/60">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {m.movementDate.toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#65705F]">{m.sourceLocationName}</td>
                    <td className="py-2.5 px-3 font-bold text-[#283128]">{m.destinationLocationName}</td>
                    <td className="py-2.5 px-3 text-right font-extrabold text-[#283128]">
                      {m.quantityKg.toLocaleString('en-IN')} kg
                    </td>
                    <td className="py-2.5 px-3 text-[#65705F]">{m.reason || '—'}</td>
                    <td className="py-2.5 px-3 text-[#65705F]">{m.userName || 'Admin'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Downstream Milling Consumption (For RAW stock) */}
      {stock.status === 'RAW' && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#C8943D]" />
              <span>{t('stock.millingConsumption')}</span>
            </h2>
            <span className="text-xs text-[#65705F]">
              {downstreamProcessings.length} {isTelugu ? 'మిల్లింగ్ రన్లు' : 'milling runs'}
            </span>
          </div>

          {downstreamProcessings.length === 0 ? (
            <div className="text-xs text-[#65705F] bg-[#FAF8F2] p-4 rounded-xl border border-[#DDD8C9] text-center">
              {isTelugu
                ? 'ఈ ముడి కాయల లాట్ నుండి ఇంకా ఎలాంటి మిల్లింగ్ రన్లు ప్రారంభం కాలేదు. సరుకు గోడౌన్ లో నిల్వ ఉంది.'
                : 'No processing runs have consumed this raw stock lot yet. It remains available in inventory.'}
            </div>
          ) : (
            <div className="space-y-3">
              {downstreamProcessings.map((pr) => (
                <div key={pr.id} className="border border-[#DDD8C9] rounded-xl p-4 bg-[#FAF8F2] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9]/60 pb-2.5">
                    <div>
                      <Link
                        href={`/processing/${pr.id}`}
                        className="font-bold text-sm text-[#3F6B3A] hover:underline"
                      >
                        {pr.processingNumber}
                      </Link>
                      <span className="text-xs text-[#65705F] ml-2">
                        ({pr.millType === 'OWN_MILL' ? 'Own Mill' : pr.externalMillName || pr.millType})
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#283128]">
                      Input: {pr.inputQuantityKg.toLocaleString('en-IN')} kg ({pr.inputEquivalentBags} bags)
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#65705F] uppercase">
                      {isTelugu ? 'వచ్చిన ఉత్పత్తులు' : 'Outputs Produced'}:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {pr.outputs.map((out) => (
                        <div key={out.id} className="bg-white p-2.5 rounded-lg border border-[#DDD8C9] text-xs">
                          <div className="font-bold text-[#283128]">
                            {out.outputType === 'KERNEL' ? `${out.quality} (${out.sizeGrade})` : 'Husk By-Product'}
                          </div>
                          <div className="text-[#3F6B3A] font-extrabold mt-0.5">
                            {out.quantityKg.toLocaleString('en-IN')} kg ({out.equivalentBags} bags)
                          </div>
                          <div className="text-[11px] text-[#65705F] mt-0.5">
                            {out.storageLocationName}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Downstream Customer Sales (For PROCESSED kernels or HUSK) */}
      {stock.status !== 'RAW' && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#3F6B3A]" />
              <span>{t('stock.customerSales')}</span>
            </h2>
            <span className="text-xs text-[#65705F]">
              {sales.length} {isTelugu ? 'అమ్మకాలు' : 'sales fulfilled'}
            </span>
          </div>

          {sales.length === 0 ? (
            <div className="text-xs text-[#65705F] bg-[#FAF8F2] p-4 rounded-xl border border-[#DDD8C9] text-center">
              {t('stock.noSalesFromLot')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#283128]">
                <thead>
                  <tr className="border-b border-[#DDD8C9] text-[11px] font-bold text-[#65705F] uppercase bg-[#FAF8F2]">
                    <th className="py-2.5 px-3">Sale #</th>
                    <th className="py-2.5 px-3">{isTelugu ? 'కస్టమర్' : 'Customer'}</th>
                    <th className="py-2.5 px-3">{t('stock.dateTimeTh')}</th>
                    <th className="py-2.5 px-3 text-right">{isTelugu ? 'అమ్మిన బరువు' : 'Sold Quantity'}</th>
                    <th className="py-2.5 px-3 text-right">{isTelugu ? 'బస్తా ధర' : 'Rate / Bag'}</th>
                    <th className="py-2.5 px-3 text-right">{isTelugu ? 'నికర మొత్తం' : 'Net Amount'}</th>
                    <th className="py-2.5 px-3 text-center">{isTelugu ? 'చెల్లింపు' : 'Payment'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]/60">
                  {sales.map((s) => (
                    <tr key={`${s.saleId}-${s.saleNumber}`} className="hover:bg-[#FAF8F2]/60">
                      <td className="py-2.5 px-3 font-bold text-[#3F6B3A]">
                        <Link href={`/sales/${s.saleId}`} className="hover:underline">
                          {s.saleNumber}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-[#283128]">{s.customerName}</td>
                      <td className="py-2.5 px-3 text-[#65705F] whitespace-nowrap">
                        {s.saleDate.toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                        {s.quantityKg.toLocaleString('en-IN')} kg ({s.equivalentBags} bags)
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#65705F]">
                        ₹{s.ratePerBag.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-[#3F6B3A]">
                        ₹{s.netAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase',
                            s.paymentStatus === 'PAID'
                              ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                              : s.paymentStatus === 'PARTIAL'
                              ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          )}
                        >
                          {s.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Stock Balance Reconciliation Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('stock.reconciliationTitle')}</span>
          </h2>
          <span
            className={cn(
              'px-2.5 py-0.5 rounded-md text-xs font-bold border flex items-center gap-1',
              reconciliation.isBalanced
                ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            )}
          >
            {reconciliation.isBalanced ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t('stock.reconciliationBalanced')}</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{t('stock.reconciliationDiscrepancy')}</span>
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
            <span className="text-[#65705F] block">{t('stock.initialReceived')}</span>
            <span className="font-extrabold text-[#283128] text-base mt-0.5 block">
              {reconciliation.initialReceivedKg.toLocaleString('en-IN')} kg
            </span>
          </div>

          <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
            <span className="text-[#65705F] block">
              {stock.status === 'RAW' ? t('stock.millingConsumed') : t('stock.soldQuantity')}
            </span>
            <span className="font-extrabold text-[#C8943D] text-base mt-0.5 block">
              - {(stock.status === 'RAW' ? reconciliation.consumedInProcessingKg : reconciliation.soldInSalesKg).toLocaleString('en-IN')} kg
            </span>
          </div>

          <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
            <span className="text-[#65705F] block">{t('stock.expectedRemaining')}</span>
            <span className="font-extrabold text-[#283128] text-base mt-0.5 block">
              {reconciliation.expectedRemainingKg.toLocaleString('en-IN')} kg
            </span>
          </div>

          <div className="bg-[#EBF2E8]/40 p-3 rounded-xl border border-[#C6DCC3]">
            <span className="text-[#3F6B3A] font-semibold block">{t('stock.actualRemaining')}</span>
            <span className="font-black text-[#283128] text-base mt-0.5 block">
              {reconciliation.actualRemainingKg.toLocaleString('en-IN')} kg
            </span>
          </div>
        </div>
      </div>

      {/* Traceability Gaps / Data Integrity Notes */}
      {traceabilityGaps.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-amber-900 uppercase tracking-wider flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700" />
            <span>{t('stock.traceabilityGapsTitle')}</span>
          </h2>
          <ul className="space-y-1.5 text-xs text-amber-900">
            {traceabilityGaps.map((gap, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-600 font-bold">•</span>
                <span>{gap}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
