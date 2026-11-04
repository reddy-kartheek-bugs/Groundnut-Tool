import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  TrendingUp,
  Receipt,
  Truck,
  Cog,
  Warehouse,
  ShoppingBag,
  AlertCircle,
  CheckCircle2,
  Layers,
  Wheat,
  ShieldAlert,
  Info,
  Tag,
  GitMerge,
} from 'lucide-react'
import { getPurchaseProfitability } from '@/modules/procurement/profitability'
import { getTranslations } from '@/lib/i18n/server'
import { requireRole } from '@/lib/auth'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface PurchaseProfitabilityPageProps {
  params: Promise<{
    id: string
  }>
}

const statusBadgeStyles: Record<string, string> = {
  FULLY_SOLD: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  PARTIALLY_SOLD: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  UNSOLD: 'bg-[#F4EBE1] text-[#8A5A32] border-[#DDC7B4]',
  PROCESSING_INCOMPLETE: 'bg-amber-50 text-amber-800 border-amber-200',
  RAW_SOLD: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  ALREADY_PROCESSED_SOLD: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  NOT_PROCESSED: 'bg-gray-50 text-gray-700 border-gray-200',
}

const paymentStatusStyles: Record<string, string> = {
  PAID: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  PARTIAL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  UNPAID: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default async function PurchaseProfitabilityPage({ params }: PurchaseProfitabilityPageProps) {
  await requireRole('ADMIN')
  const { id } = await params
  const { t, locale } = await getTranslations()
  const data = await getPurchaseProfitability(id)

  if (!data) {
    notFound()
  }

  const {
    purchase,
    procurementCosts,
    processingCosts,
    investmentSummary,
    directSales,
    allLinkedSales,
    salesSummary,
    remainingStock,
    profitability,
  } = data

  const isTelugu = locale === 'te'

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Top Bar with Navigation & Tabs */}
      <div className="border-b border-[#DDD8C9] pb-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/purchases/${purchase.id}`}
              className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
              title={t('purchases.backToPurchase')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono font-bold text-[#C8943D] text-xl">
                  {purchase.purchaseNumber}
                </span>
                <span
                  className={cn(
                    'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase',
                    statusBadgeStyles[profitability.status] || 'bg-gray-50 text-gray-700 border-gray-200'
                  )}
                >
                  {profitability.statusLabel}
                </span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[11px] font-bold border uppercase',
                    profitability.traceabilityCompleteness === 'FULLY_TRACEABLE'
                      ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                      : profitability.traceabilityCompleteness === 'PARTIALLY_TRACEABLE'
                      ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  )}
                >
                  {profitability.traceabilityCompleteness === 'FULLY_TRACEABLE'
                    ? (isTelugu ? 'పూర్తి ట్రేసిబిలిటీ' : 'Fully Traceable')
                    : profitability.traceabilityCompleteness === 'PARTIALLY_TRACEABLE'
                    ? (isTelugu ? 'పాక్షిక ట్రేసిబిలిటీ' : 'Partially Traceable')
                    : (isTelugu ? 'ట్రేసిబిలిటీ లేదు' : 'Traceability Unavailable')}
                </span>
              </div>
              <p className="text-xs text-[#65705F] mt-1">
                {isTelugu ? 'రైతు / సరఫరాదారు:' : 'Supplier:'}{' '}
                <span className="font-bold text-[#283128]">{purchase.supplierName}</span>
                {purchase.village && ` • ${purchase.village}`}
                {' • '}
                {new Date(purchase.purchaseDate).toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {/* Quick link back to digital patti */}
          <Link
            href={`/purchases/${purchase.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Receipt className="w-4 h-4 text-[#C8943D]" />
            <span>{t('purchases.tabDigitalPatti')}</span>
          </Link>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex border-b border-[#DDD8C9] gap-4">
          <Link
            href={`/purchases/${purchase.id}`}
            className="pb-2.5 px-1 text-sm font-semibold text-[#65705F] hover:text-[#283128] border-b-2 border-transparent transition-colors flex items-center gap-1.5"
          >
            <Receipt className="w-4 h-4" />
            <span>{t('purchases.tabDigitalPatti')}</span>
          </Link>
          <Link
            href={`/purchases/${purchase.id}/traceability`}
            className="pb-2.5 px-1 text-sm font-semibold text-[#65705F] hover:text-[#283128] border-b-2 border-transparent transition-colors flex items-center gap-1.5"
          >
            <GitMerge className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.tabStockTraceability')}</span>
          </Link>
          <div
            className="pb-2.5 px-1 text-sm font-bold text-[#3F6B3A] border-b-2 border-[#3F6B3A] flex items-center gap-1.5"
          >
            <TrendingUp className="w-4 h-4" />
            <span>{t('purchases.tabProfitability')}</span>
          </div>
        </div>
      </div>

      {/* Profit Status Alert Banner */}
      <div
        className={cn(
          'p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs',
          profitability.isFullySold
            ? 'bg-[#EBF2E8]/60 border-[#C6DCC3]'
            : profitability.isPartiallySold
            ? 'bg-[#FAF4E6]/80 border-[#E8D5AC]'
            : 'bg-[#FFFDF7] border-[#DDD8C9]'
        )}
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'p-2 rounded-xl shrink-0',
              profitability.isFullySold
                ? 'bg-[#3F6B3A] text-white'
                : 'bg-[#C8943D] text-white'
            )}
          >
            {profitability.isFullySold ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Info className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#283128]">
              {profitability.statusLabel}
            </h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {profitability.statusDescription}
            </p>
          </div>
        </div>

        {profitability.profitMarginPercent !== null && (
          <div className="sm:text-right shrink-0 bg-[#FFFDF7] px-3 py-1.5 rounded-xl border border-[#DDD8C9]">
            <span className="text-[10px] font-bold uppercase text-[#65705F] tracking-wider block">
              {isTelugu ? 'లాభం శాతం (మార్జిన్)' : 'Realized Margin'}
            </span>
            <span
              className={cn(
                'text-lg font-black tracking-tight',
                profitability.profitMarginPercent >= 0 ? 'text-[#3F6B3A]' : 'text-rose-600'
              )}
            >
              {profitability.profitMarginPercent >= 0 ? '+' : ''}
              {profitability.profitMarginPercent}%
            </span>
          </div>
        )}
      </div>

      {/* EXECUTIVE FINANCIAL SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Investment Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F]">
            <span className="text-xs font-bold uppercase tracking-wider">
              {t('purchases.totalApplicableInvestment')}
            </span>
            <Receipt className="w-4 h-4 text-[#8A5A32]" />
          </div>
          <p className="text-2xl font-black text-[#283128] tracking-tight">
            ₹{investmentSummary.totalApplicableInvestment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <div className="text-[11px] text-[#65705F] space-y-0.5 pt-1 border-t border-[#DDD8C9]/60">
            <div className="flex justify-between">
              <span>{isTelugu ? 'సరుకు ధర:' : 'Purchase Cost:'}</span>
              <span className="font-semibold text-[#283128]">
                ₹{investmentSummary.purchaseCost.toLocaleString('en-IN')}
              </span>
            </div>
            {investmentSummary.procurementCosts > 0 && (
              <div className="flex justify-between">
                <span>{isTelugu ? 'సేకరణ ఖర్చులు:' : 'Procurement Log:'}</span>
                <span className="font-semibold text-[#283128]">
                  +₹{investmentSummary.procurementCosts.toLocaleString('en-IN')}
                </span>
              </div>
            )}
            {investmentSummary.processingCosts > 0 && (
              <div className="flex justify-between">
                <span>{isTelugu ? 'మిల్లింగ్ ఖర్చులు:' : 'Processing Log:'}</span>
                <span className="font-semibold text-[#283128]">
                  +₹{investmentSummary.processingCosts.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Realized Sales Revenue Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#3F6B3A]">
              {t('purchases.salesRevenue')}
            </span>
            <Tag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl font-black text-[#3F6B3A] tracking-tight">
            ₹{salesSummary.totalRealizedRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <div className="text-[11px] text-[#65705F] space-y-0.5 pt-1 border-t border-[#DDD8C9]/60">
            <div className="flex justify-between">
              <span>{isTelugu ? 'అమ్మిన పరిమాణం:' : 'Sold Volume:'}</span>
              <span className="font-semibold text-[#283128]">
                {salesSummary.totalKgSold.toLocaleString('en-IN')} KG ({salesSummary.totalBagsSold} bags)
              </span>
            </div>
            {salesSummary.totalReturnsDeducted > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>{isTelugu ? 'రిటర్న్స్ మినహాయింపు:' : 'Returns Deducted:'}</span>
                <span className="font-semibold">
                  -₹{salesSummary.totalReturnsDeducted.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Realized Profit Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#283128]">
              {t('purchases.realizedProfit')}
            </span>
            <TrendingUp className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p
            className={cn(
              'text-2xl font-black tracking-tight',
              profitability.realizedProfit >= 0 ? 'text-[#3F6B3A]' : 'text-rose-600'
            )}
          >
            {profitability.realizedProfit >= 0 ? '+' : ''}
            ₹{profitability.realizedProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <div className="text-[11px] text-[#65705F] space-y-0.5 pt-1 border-t border-[#DDD8C9]/60">
            <div className="flex justify-between">
              <span>{isTelugu ? 'అమ్మిన సరుకు వ్యయం:' : 'Cost of Sold Goods:'}</span>
              <span className="font-semibold text-[#283128]">
                ₹{profitability.costOfSoldStock.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{isTelugu ? 'అమ్మకాలు సంఖ్య:' : 'Linked Sales:'}</span>
              <span className="font-semibold text-[#283128]">
                {allLinkedSales.length} {isTelugu ? 'లావాదేవీలు' : 'invoices'}
              </span>
            </div>
          </div>
        </div>

        {/* Estimated Remaining Stock Value Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#C8943D]">
              {t('purchases.unsoldStockValue')}
            </span>
            <Warehouse className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-2xl font-black text-[#C8943D] tracking-tight">
            ₹{remainingStock.totalAvgEstimatedValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <div className="text-[11px] text-[#65705F] space-y-0.5 pt-1 border-t border-[#DDD8C9]/60">
            <div className="flex justify-between">
              <span>{isTelugu ? 'గోదాములో ఉన్నది:' : 'In Warehouse:'}</span>
              <span className="font-semibold text-[#283128]">
                {remainingStock.totalRemainingKg.toLocaleString('en-IN')} KG ({remainingStock.totalRemainingBags} bags)
              </span>
            </div>
            <p className="text-[10px] text-[#8A5A32] italic">
              {isTelugu ? 'మార్కెట్ రేటు అంచనా • లాభం కాదు' : 'Market rate est. • Not profit'}
            </p>
          </div>
        </div>
      </div>

      {/* Cashflow vs Profit Clarity Note */}
      <div className="bg-[#FAF4E6]/50 border border-[#E8D5AC] rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-[#65705F]">
        <Info className="w-4 h-4 text-[#C8943D] shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-[#283128]">
            {isTelugu ? 'లాభనష్టాలు vs నగదు చెల్లింపుల స్పష్టత:' : 'Financial Accounting & Cashflow Separation:'}{' '}
          </span>
          {t('purchases.cashflowNote')}
        </div>
      </div>

      {/* LIFECYCLE TRACEABILITY FLOW (Visual Flow) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('purchases.flowTitle')}
            </h2>
          </div>
          <span className="text-xs text-[#65705F]">
            {purchase.stockState === 'PROCESSED'
              ? (isTelugu ? 'పప్పు కొనుగోలు ప్రవాహం' : 'Cleaned Kernel Flow')
              : (isTelugu ? 'ముడి కాయల సేకరణ & ప్రాసెసింగ్ ప్రవాహం' : 'Raw Pod Procurement & Milling Flow')}
          </span>
        </div>

        {/* Steps container */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 pt-2">
          {/* Step 1: Purchase */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-1 relative">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#3F6B3A] block">
              {t('purchases.stepPurchase')}
            </span>
            <p className="text-sm font-black text-[#283128]">
              {purchase.totalWeightKg.toLocaleString('en-IN')} KG
            </p>
            <p className="text-[11px] text-[#65705F]">
              {purchase.equivalentBags} bags ({purchase.referenceBagWeightKg}kg ref)
            </p>
            <p className="text-xs font-bold text-[#C8943D]">
              ₹{purchase.totalAmount.toLocaleString('en-IN')}
            </p>
          </div>

          {/* Step 2: Logistics / Sourcing */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A5A32] block">
              {t('purchases.stepProcurement')}
            </span>
            {procurementCosts.tripNumber ? (
              <>
                <p className="text-xs font-bold text-[#283128]">
                  Trip {procurementCosts.tripNumber}
                </p>
                <p className="text-[11px] text-[#65705F] truncate">
                  {procurementCosts.village || 'Field Sourcing'}
                </p>
                <p className="text-xs font-bold text-[#8A5A32]">
                  +₹{procurementCosts.allocatedCost.toLocaleString('en-IN')}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-[#65705F]">
                  {isTelugu ? 'ప్రత్యేక కొనుగోలు' : 'Direct Sourcing'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {isTelugu ? 'ట్రిప్ లింక్ లేదు' : 'No separate trip'}
                </p>
                <p className="text-xs font-bold text-[#283128]">₹0.00</p>
              </>
            )}
          </div>

          {/* Step 3: Milling / Processing */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#3F6B3A] block">
              {t('purchases.stepProcessing')}
            </span>
            {purchase.stockState === 'PROCESSED' ? (
              <>
                <p className="text-xs font-bold text-[#3F6B3A]">
                  {isTelugu ? 'ప్రాసెస్ చేసిన పప్పు' : 'Pre-Processed'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {isTelugu ? 'మిల్లింగ్ అవసరం లేదు' : 'No milling run'}
                </p>
                <p className="text-xs font-bold text-[#283128]">₹0.00</p>
              </>
            ) : processingCosts.runs.length > 0 ? (
              <>
                <p className="text-xs font-bold text-[#283128]">
                  {processingCosts.runs.length} {isTelugu ? 'మిల్లింగ్ రన్(లు)' : 'Milling Run(s)'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {processingCosts.runs[0].millType === 'OWN_MILL'
                    ? (isTelugu ? 'సొంత మిల్లు' : 'Own Mill')
                    : processingCosts.runs[0].millType === 'MONTHLY_RENTED_MILL'
                    ? (isTelugu ? 'అద్దె మిల్లు' : 'Rented Mill')
                    : (isTelugu ? 'బయటి మిల్లు' : 'External Mill')}
                </p>
                <p className="text-xs font-bold text-[#8A5A32]">
                  ₹{processingCosts.totalProcessingCosts.toLocaleString('en-IN')}
                </p>
              </>
            ) : directSales.length > 0 ? (
              <>
                <p className="text-xs font-bold text-[#3F6B3A]">
                  {isTelugu ? 'ముడి అమ్మకం' : 'Raw Pod Sale'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {isTelugu ? 'నేరుగా అమ్మబడింది' : 'Sold without milling'}
                </p>
                <p className="text-xs font-bold text-[#283128]">₹0.00</p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-[#65705F]">
                  {isTelugu ? 'ఇంకా మిల్లింగ్ కాలేదు' : 'In Godown'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {isTelugu ? 'ముడి సరుకు నిల్వ' : 'Awaiting processing'}
                </p>
                <p className="text-xs font-bold text-[#283128]">₹0.00</p>
              </>
            )}
          </div>

          {/* Step 4: Outputs Produced */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C8943D] block">
              {t('purchases.stepOutputs')}
            </span>
            {processingCosts.runs.length > 0 ? (
              <>
                <p className="text-xs font-bold text-[#283128]">
                  {processingCosts.runs.reduce((acc, r) => acc + r.outputs.length, 0)} {isTelugu ? 'ఉత్పత్తి గ్రేడ్లు' : 'Grades Output'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {processingCosts.runs.reduce((acc, r) => acc + r.outputs.reduce((s, o) => s + o.quantityKg, 0), 0).toLocaleString('en-IN')} KG
                </p>
                <p className="text-xs text-[#3F6B3A] font-semibold">
                  {processingCosts.runs.some(r => r.outputs.some(o => o.outputType === 'HUSK'))
                    ? (isTelugu ? 'పప్పు + పొట్టు' : 'Kernel + Husk')
                    : (isTelugu ? 'పప్పు మాత్రమే' : 'Kernels Only')}
                </p>
              </>
            ) : purchase.stockState === 'PROCESSED' ? (
              <>
                <p className="text-xs font-bold text-[#283128]">
                  {purchase.quality || 'Standard'} / {purchase.sizeGrade || 'Commercial'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {purchase.totalWeightKg.toLocaleString('en-IN')} KG
                </p>
                <p className="text-xs text-[#3F6B3A] font-semibold">
                  {isTelugu ? '50కేజీ ప్రామాణికం' : '50kg Standard'}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-[#65705F]">
                  {isTelugu ? 'ముడి కాయలు' : 'Raw Pods'}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {purchase.totalWeightKg.toLocaleString('en-IN')} KG
                </p>
                <p className="text-xs text-[#65705F]">
                  {isTelugu ? '43కేజీ ప్రామాణికం' : '43kg Standard'}
                </p>
              </>
            )}
          </div>

          {/* Step 5: Realized Sales */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#3F6B3A] block">
              {t('purchases.stepSales')}
            </span>
            <p className="text-sm font-black text-[#3F6B3A]">
              ₹{salesSummary.totalRealizedRevenue.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#65705F]">
              {salesSummary.totalKgSold.toLocaleString('en-IN')} KG sold
            </p>
            <p className="text-xs font-semibold text-[#283128]">
              {allLinkedSales.length} {isTelugu ? 'అమ్మకాలు' : 'sale item(s)'}
            </p>
          </div>

          {/* Step 6: Remaining Stock */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C8943D] block">
              {t('purchases.stepRemaining')}
            </span>
            <p className="text-sm font-black text-[#C8943D]">
              {remainingStock.totalRemainingKg.toLocaleString('en-IN')} KG
            </p>
            <p className="text-[11px] text-[#65705F]">
              {remainingStock.totalRemainingBags} bags in godown
            </p>
            <p className="text-xs font-bold text-[#8A5A32]">
              ≈ ₹{remainingStock.totalAvgEstimatedValue.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 1: PURCHASE & PROCUREMENT INVESTMENT BREAKDOWN */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#C8943D]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('purchases.purchaseSummary')} &amp; {t('purchases.procurementCosts')}
            </h2>
          </div>
          <span className="text-xs text-[#65705F]">
            {isTelugu ? 'రైతు/సరఫరాదారు వివరాలు & సేకరణ ఇన్వెస్ట్‌మెంట్' : 'Supplier Weighment & Procurement Investment'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Purchase Details Card */}
          <div className="border border-[#DDD8C9] rounded-xl p-4 space-y-3 bg-[#FAF4E6]/20">
            <div className="flex items-center justify-between border-b border-[#DDD8C9]/60 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#283128]">
                {isTelugu ? 'కొనుగోలు పట్టి తూకం & ధర' : 'Lot Weighment & Pricing'}
              </span>
              <span className="font-mono font-bold text-[#C8943D] text-xs">
                {purchase.purchaseNumber}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'సరఫరాదారు / రైతు:' : 'Supplier / Farmer:'}</span>
                <span className="font-bold text-[#283128]">{purchase.supplierName}</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'గ్రామం / ప్రాంతం:' : 'Sourcing Village:'}</span>
                <span className="font-semibold text-[#283128]">{purchase.village}</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'మొత్తం బరువు:' : 'Total Weight:'}</span>
                <span className="font-bold text-[#283128]">{purchase.totalWeightKg.toLocaleString('en-IN')} KG</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'బస్తాలు (ప్రామాణికం):' : 'Equivalent Bags:'}</span>
                <span className="font-bold text-[#283128]">
                  {purchase.equivalentBags} bags ({purchase.referenceBagWeightKg}kg ref)
                </span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'బస్తా ధర:' : 'Rate per Bag:'}</span>
                <span className="font-bold text-[#283128]">₹{purchase.ratePerBag.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="text-[#65705F] block">{isTelugu ? 'కొనుగోలు మొత్తం విలువ:' : 'Purchase Total:'}</span>
                <span className="font-black text-[#3F6B3A] text-sm">
                  ₹{purchase.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Supplier Payment Settlement Info (Separated from profit) */}
            <div className="pt-2 border-t border-[#DDD8C9]/60 flex items-center justify-between text-xs">
              <div>
                <span className="text-[#65705F] text-[11px] block">{t('purchases.supplierPaymentStatus')}:</span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-bold border uppercase inline-block mt-0.5',
                    paymentStatusStyles[purchase.paymentStatus]
                  )}
                >
                  {purchase.paymentStatus}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[#65705F] text-[11px] block">{isTelugu ? 'చెల్లించినది / బాకీ:' : 'Paid / Due:'}</span>
                <span className="font-semibold text-[#283128]">
                  ₹{purchase.amountPaid.toLocaleString('en-IN')} /{' '}
                  <span className={purchase.amountDue > 0 ? 'text-[#C8943D] font-bold' : 'text-[#65705F]'}>
                    ₹{purchase.amountDue.toLocaleString('en-IN')}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Procurement Costs Card */}
          <div className="border border-[#DDD8C9] rounded-xl p-4 space-y-3 bg-[#FAF4E6]/20">
            <div className="flex items-center justify-between border-b border-[#DDD8C9]/60 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#283128]">
                {t('purchases.procurementCosts')}
              </span>
              <span className="text-xs font-semibold text-[#8A5A32]">
                {procurementCosts.tripNumber ? `Trip #${procurementCosts.tripNumber}` : (isTelugu ? 'ప్రత్యేక కొనుగోలు' : 'Standalone')}
              </span>
            </div>

            {procurementCosts.expenses.length > 0 ? (
              <div className="space-y-2">
                <div className="space-y-1">
                  {procurementCosts.expenses.map((exp) => (
                    <div key={exp.id} className="flex justify-between items-center text-xs py-1 border-b border-[#DDD8C9]/40">
                      <div>
                        <span className="font-semibold text-[#283128]">{exp.category}</span>
                        {exp.description && (
                          <span className="text-[#65705F] text-[11px] block">{exp.description}</span>
                        )}
                      </div>
                      <span className="font-bold text-[#283128]">
                        ₹{exp.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {procurementCosts.allocationUnavailable ? (
                  <div className="pt-2 p-2.5 rounded-lg bg-[#FAF4E6] border border-[#E8D5AC] text-xs">
                    <div className="flex items-center justify-between font-bold text-[#8A5A32]">
                      <span>{isTelugu ? 'ఈ కొనుగోలుకు ఖర్చు కేటాయింపు:' : 'Purchase-Level Cost Allocation:'}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-[#E8D5AC]/40 border border-[#C8943D]/50 text-[#8A5A32]">
                        {isTelugu ? 'అందుబాటులో లేదు' : 'Unavailable'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#65705F] mt-1">
                      {procurementCosts.allocationNote}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="pt-2 flex justify-between items-center text-xs font-bold">
                      <span className="text-[#65705F]">
                        {isTelugu ? 'ఈ కొనుగోలుకు వర్తించిన ఖర్చు:' : 'Allocated Procurement Cost:'}
                      </span>
                      <span className="text-sm font-black text-[#8A5A32]">
                        ₹{procurementCosts.allocatedCost.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#65705F] bg-[#FFFDF7] p-2 rounded-lg border border-[#DDD8C9]/60">
                      {procurementCosts.allocationNote}
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-[#65705F]">
                <Truck className="w-8 h-8 text-[#DDD8C9] mx-auto mb-2" />
                <p className="font-semibold text-[#283128]">
                  {isTelugu ? 'ప్రత్యేక సేకరణ ఖర్చులు లేవు' : 'No Direct Linked Trip Expenses'}
                </p>
                <p className="text-[11px] mt-0.5">
                  {isTelugu ? 'ఈ కొనుగోలుకు ఎలాంటి అదనపు రవాణా ఖర్చులు నమోదు చేయలేదు.' : 'Purchase made directly or standalone without attached trip expenses.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: PROCESSING RUNS, OUTPUTS & STRICT HUSK ACCOUNTABILITY */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Cog className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('purchases.processingOutputs')}
            </h2>
          </div>
          <span className="text-xs text-[#65705F]">
            {isTelugu ? 'మిల్లింగ్ రన్, గ్రేడింగ్ అవుట్‌పుట్‌లు మరియు పొట్టు యాజమాన్యం' : 'Milling Runs, Kernel Grades & Husk Ownership'}
          </span>
        </div>

        {/* If purchase was sold raw */}
        {directSales.length > 0 && processingCosts.runs.length === 0 && (
          <div className="p-4 rounded-xl bg-[#EBF2E8]/60 border border-[#C6DCC3] flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#3F6B3A] shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold text-[#283128]">{t('purchases.rawSoldDirectly')}</h3>
              <p className="text-[#65705F] mt-0.5">
                {isTelugu
                  ? 'ఈ ముడి కాయల లాట్ ఎలాంటి మిల్లింగ్ అవసరం లేకుండా నేరుగా ముడి సరుకుగా అమ్మివేయబడింది.'
                  : 'This raw pod purchase was sold directly as raw pods without entering a milling or processing run.'}
              </p>
            </div>
          </div>
        )}

        {/* If purchase was already processed */}
        {purchase.stockState === 'PROCESSED' && (
          <div className="p-4 rounded-xl bg-[#FAF4E6]/60 border border-[#E8D5AC] flex items-start gap-3">
            <Info className="w-5 h-5 text-[#C8943D] shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold text-[#283128]">{t('purchases.alreadyProcessedDirectSale')}</h3>
              <p className="text-[#65705F] mt-0.5">
                {isTelugu
                  ? 'ఈ కొనుగోలు ఇతర వ్యాపారుల నుండి ఇప్పటికే ప్రాసెస్ చేసిన పప్పుగా వచ్చింది (50 కేజీల బస్తా ప్రామాణికం). మిల్లింగ్ రన్ అవసరం లేదు.'
                  : 'This lot was procured as already-processed kernel stock (50 KG/bag reference). No milling process is required.'}
              </p>
            </div>
          </div>
        )}

        {/* Processing Runs List */}
        {processingCosts.runs.length > 0 ? (
          <div className="space-y-4">
            {processingCosts.runs.map((run) => (
              <div key={run.id} className="border border-[#DDD8C9] rounded-xl p-4 space-y-3 bg-[#FAF4E6]/10">
                {/* Run Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9]/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-[#283128]">
                      #{run.processingNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold border uppercase bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]">
                      {run.millType === 'OWN_MILL'
                        ? (isTelugu ? 'సొంత మిల్లు' : 'Own Mill')
                        : run.millType === 'MONTHLY_RENTED_MILL'
                        ? (isTelugu ? 'నెలవారీ అద్దె మిల్లు' : 'Monthly Rented Mill')
                        : (isTelugu ? 'బయటి మిల్లు' : 'External Mill')}
                    </span>
                    {run.externalMillName && (
                      <span className="text-xs text-[#65705F]">
                        • {run.externalMillName}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-[#65705F]">
                      {new Date(run.processingDate).toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="font-bold text-[#283128]">
                      Input: {run.inputQuantityKg.toLocaleString('en-IN')} KG ({run.inputEquivalentBags} bags)
                    </span>
                  </div>
                </div>

                {/* Mill Type Husk Rule Reminder Banner */}
                <div className="p-3 rounded-lg border text-xs bg-[#FFFDF7] border-[#DDD8C9]">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-[#8A5A32] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#283128]">
                        {t('purchases.huskOwnership')}:{' '}
                      </span>
                      {run.millType === 'OWN_MILL' && t('purchases.ownMillHuskNote')}
                      {run.millType === 'MONTHLY_RENTED_MILL' && t('purchases.rentedMillHuskNote')}
                      {run.millType === 'EXTERNAL_MILL' && t('purchases.externalMillHuskNote')}
                    </div>
                  </div>
                </div>

                {/* Processing Cost Note */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-[#FAF4E6]/40 p-2.5 rounded-lg border border-[#E8D5AC]/60">
                  <span className="text-[#65705F]">{run.costNote}</span>
                  <span className="font-black text-[#8A5A32] shrink-0">
                    {isTelugu ? 'వర్తించిన ప్రాసెసింగ్ ఖర్చు:' : 'Allocated Run Cost:'} ₹{run.allocatedCost.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Outputs Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border border-[#DDD8C9] rounded-lg overflow-hidden">
                    <thead className="bg-[#FAF4E6] text-[#65705F] font-bold uppercase text-[10px] tracking-wider border-b border-[#DDD8C9]">
                      <tr>
                        <th className="py-2 px-3">{isTelugu ? 'ఉత్పత్తి రకం' : 'Output Type'}</th>
                        <th className="py-2 px-3">{isTelugu ? 'నాణ్యత / సైజు' : 'Quality / Grade'}</th>
                        <th className="py-2 px-3 text-right">{isTelugu ? 'దిగుబడి (కేజీలు)' : 'Output (KG)'}</th>
                        <th className="py-2 px-3 text-right">{isTelugu ? 'బస్తాలు (50kg)' : 'Bags (50kg)'}</th>
                        <th className="py-2 px-3">{isTelugu ? 'నిల్వ గోదాము' : 'Location'}</th>
                        <th className="py-2 px-3 text-right">{isTelugu ? 'అమ్మినది (KG)' : 'Sold (KG)'}</th>
                        <th className="py-2 px-3 text-right">{isTelugu ? 'మిగిలినది (KG)' : 'Remaining (KG)'}</th>
                        <th className="py-2 px-3 text-right">{isTelugu ? 'ఆదాయం' : 'Revenue'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDD8C9]/60 bg-[#FFFDF7]">
                      {run.outputs.map((out) => (
                        <tr key={out.id} className="hover:bg-[#FAF4E6]/20 transition-colors">
                          <td className="py-2 px-3 font-semibold text-[#283128]">
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                                out.outputType === 'KERNEL'
                                  ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                                  : 'bg-[#F4EBE1] text-[#8A5A32] border-[#DDC7B4]'
                              )}
                            >
                              {out.outputType}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-medium text-[#283128]">
                            {out.quality} {out.sizeGrade && `• ${out.sizeGrade}`}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-[#283128]">
                            {out.quantityKg.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2 px-3 text-right font-medium text-[#65705F]">
                            {out.equivalentBags}
                          </td>
                          <td className="py-2 px-3 text-[#65705F]">
                            {out.storageLocationName}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-[#3F6B3A]">
                            {out.soldKg.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-[#C8943D]">
                            {out.remainingStockKg.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2 px-3 text-right font-black text-[#283128]">
                            ₹{out.revenueGenerated.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        ) : purchase.stockState !== 'PROCESSED' && directSales.length === 0 ? (
          <div className="text-center py-8 text-xs text-[#65705F] bg-[#FAF4E6]/20 border border-dashed border-[#DDD8C9] rounded-xl">
            <Wheat className="w-8 h-8 text-[#DDD8C9] mx-auto mb-2" />
            <p className="font-bold text-[#283128]">
              {isTelugu ? 'ఈ సరుకు ఇంకా మిల్లింగ్ లేదా ప్రాసెసింగ్‌కు పంపబడలేదు' : 'Raw Stock Awaiting Milling or Direct Sale'}
            </p>
            <p className="text-[11px] mt-0.5 max-w-md mx-auto">
              {isTelugu
                ? 'ముడి కాయలు ప్రస్తుతం గోదాములో ఉన్నాయి. మిల్లింగ్ రికార్డ్ చేసిన తర్వాత వచ్చిన పప్పు గ్రేడ్లు మరియు పొట్టు వివరాలు ఇక్కడ కనిపిస్తాయి.'
                : 'Raw pods are currently resting in inventory. When sent to mill, kernel output grades and husk accountability will be traced here.'}
            </p>
          </div>
        ) : null}
      </div>

      {/* SECTION 3: TRACEABLE LINKED SALES */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('purchases.linkedSales')}
            </h2>
          </div>
          <span className="text-xs font-bold text-[#3F6B3A]">
            {isTelugu ? 'మొత్తం వచ్చిన ఆదాయం:' : 'Total Net Revenue:'} ₹{salesSummary.totalRealizedRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>

        {allLinkedSales.length > 0 ? (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-[#DDD8C9] rounded-lg overflow-hidden">
                <thead className="bg-[#FAF4E6] text-[#65705F] font-bold uppercase text-[10px] tracking-wider border-b border-[#DDD8C9]">
                  <tr>
                    <th className="py-2 px-3">{isTelugu ? 'అమ్మకం బిల్లు #' : 'Sale #'}</th>
                    <th className="py-2 px-3">{isTelugu ? 'తేదీ' : 'Date'}</th>
                    <th className="py-2 px-3">{isTelugu ? 'కస్టమర్ (కొనుగోలుదారు)' : 'Customer'}</th>
                    <th className="py-2 px-3">{isTelugu ? 'రకం / నాణ్యత' : 'Variety / Quality'}</th>
                    <th className="py-2 px-3 text-right">{isTelugu ? 'పరిమాణం (KG)' : 'Qty (KG)'}</th>
                    <th className="py-2 px-3 text-right">{isTelugu ? 'బస్తా ధర (రూ.)' : 'Rate/Bag'}</th>
                    <th className="py-2 px-3 text-right">{isTelugu ? 'మొత్తం విలువ' : 'Gross Value'}</th>
                    <th className="py-2 px-3 text-right">{isTelugu ? 'రిటర్న్స్' : 'Returns'}</th>
                    <th className="py-2 px-3 text-right">{isTelugu ? 'నికర ఆదాయం' : 'Net Revenue'}</th>
                    <th className="py-2 px-3 text-center">{isTelugu ? 'వసూలు స్థితి' : 'Collection'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]/60 bg-[#FFFDF7]">
                  {allLinkedSales.map((sale) => (
                    <tr key={`${sale.saleId}-${sale.stockState}-${sale.quality}`} className="hover:bg-[#FAF4E6]/20 transition-colors">
                      <td className="py-2 px-3 font-mono font-bold text-[#C8943D]">
                        <Link href={`/sales/${sale.saleId}`} className="hover:underline flex items-center gap-1">
                          {sale.saleNumber}
                        </Link>
                      </td>
                      <td className="py-2 px-3 text-[#65705F]">
                        {new Date(sale.saleDate).toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-2 px-3 font-bold text-[#283128]">
                        {sale.customerName}
                      </td>
                      <td className="py-2 px-3 text-[#65705F]">
                        <span className="font-semibold text-[#283128]">{sale.variety}</span>
                        {' '}({sale.quality} {sale.sizeGrade && `• ${sale.sizeGrade}`})
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-[#283128]">
                        {sale.soldKg.toLocaleString('en-IN')} KG
                        <span className="text-[10px] text-[#65705F] block">({sale.soldBags} bags)</span>
                      </td>
                      <td className="py-2 px-3 text-right font-semibold text-[#283128]">
                        ₹{sale.ratePerBag.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold text-[#283128]">
                        ₹{sale.grossAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold text-rose-600">
                        {sale.returnedAmount > 0 ? `-₹${sale.returnedAmount.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-black text-[#3F6B3A]">
                        ₹{sale.netAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                            paymentStatusStyles[sale.salePaymentStatus] || 'bg-gray-50 text-gray-700 border-gray-200'
                          )}
                        >
                          {sale.salePaymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Customer Collection Cashflow Note */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-[#65705F] bg-[#FAF4E6]/30 p-2.5 rounded-lg border border-[#DDD8C9]/60">
              <span>
                {t('purchases.customerCollectionStatus')}:{' '}
                <span className="font-bold text-[#3F6B3A]">
                  ₹{salesSummary.totalCustomerAmountPaid.toLocaleString('en-IN')} {isTelugu ? 'వసూలైంది' : 'Collected'}
                </span>
                {' • '}
                <span className={salesSummary.totalCustomerAmountDue > 0 ? 'text-[#C8943D] font-bold' : 'text-[#65705F]'}>
                  ₹{salesSummary.totalCustomerAmountDue.toLocaleString('en-IN')} {isTelugu ? 'రావలసిన బాకీ' : 'Receivable'}
                </span>
              </span>
              <span className="text-[11px] italic text-[#8A5A32]">
                {isTelugu ? 'గమనిక: అమ్మిన వెంటనే ఆదాయం లెక్కింపబడుతుంది, వసూలు నగదు స్థితిని సూచిస్తుంది.' : 'Note: Revenue recognized at sale; collection tracks receivable liquidity.'}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-[#65705F] bg-[#FAF4E6]/20 border border-dashed border-[#DDD8C9] rounded-xl">
            <ShoppingBag className="w-8 h-8 text-[#DDD8C9] mx-auto mb-2" />
            <p className="font-bold text-[#283128]">{t('purchases.noLinkedSales')}</p>
            <p className="text-[11px] mt-0.5">
              {isTelugu
                ? 'ఈ కొనుగోలు సరుకు నుండి విక్రయించిన తర్వాత ఇన్వాయిస్‌లు మరియు వచ్చిన ఆదాయం ఇక్కడ ట్రేస్ చేయబడతాయి.'
                : 'When stock from this lot is invoiced in Sales, traceable line items and revenue will appear here.'}
            </p>
          </div>
        )}
      </div>

      {/* SECTION 4: REMAINING UNSOLD STOCK VALUATION (MARKET PRICE BASED) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#C8943D]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('purchases.unsoldStockValue')}
            </h2>
          </div>
          <span className="text-xs font-bold text-[#C8943D]">
            {isTelugu ? 'మొత్తం అంచనా విలువ:' : 'Total Estimated Value:'} ≈ ₹{remainingStock.totalAvgEstimatedValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
        </div>

        {/* Warning label: Not Realized Profit */}
        <div className="p-3 rounded-lg border bg-[#FAF4E6] border-[#E8D5AC] flex items-start gap-2.5 text-xs text-[#8A5A32]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="font-medium">
            {t('purchases.notRealizedProfitNote')}
          </p>
        </div>

        {remainingStock.items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border border-[#DDD8C9] rounded-lg overflow-hidden">
              <thead className="bg-[#FAF4E6] text-[#65705F] font-bold uppercase text-[10px] tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2 px-3">{isTelugu ? 'రకం / స్థితి' : 'Type / State'}</th>
                  <th className="py-2 px-3">{isTelugu ? 'నాణ్యత / గ్రేడ్' : 'Quality / Grade'}</th>
                  <th className="py-2 px-3 text-right">{isTelugu ? 'మిగిలిన నిల్వ (KG)' : 'Remaining (KG)'}</th>
                  <th className="py-2 px-3 text-right">{isTelugu ? 'సమాన బస్తాలు' : 'Bags'}</th>
                  <th className="py-2 px-3">{isTelugu ? 'నిల్వ ఉన్న గోదాము' : 'Godown Location'}</th>
                  <th className="py-2 px-3 text-right">{isTelugu ? 'మార్కెట్ ధర పరిధి (రూ./బస్తా)' : 'Market Price Range / Bag'}</th>
                  <th className="py-2 px-3 text-right">{isTelugu ? 'అంచనా మార్కెట్ విలువ' : 'Estimated Market Value'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60 bg-[#FFFDF7]">
                {remainingStock.items.map((item) => (
                  <tr key={item.stockId} className="hover:bg-[#FAF4E6]/20 transition-colors">
                    <td className="py-2 px-3 font-semibold text-[#283128]">
                      {item.variety}
                      <span className="text-[10px] text-[#65705F] block uppercase font-mono">
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-[#283128] font-medium">
                      {item.quality || 'Standard'} {item.sizeGrade && `• ${item.sizeGrade}`}
                    </td>
                    <td className="py-2 px-3 text-right font-black text-[#283128]">
                      {item.quantityKg.toLocaleString('en-IN')} KG
                    </td>
                    <td className="py-2 px-3 text-right font-medium text-[#65705F]">
                      {item.equivalentBags} bags
                    </td>
                    <td className="py-2 px-3 text-[#65705F]">
                      {item.storageLocationName}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-[#8A5A32]">
                      {item.hasMarketPrice ? (
                        <div>
                          <div>
                            ₹{item.minRatePerBag?.toLocaleString('en-IN')} – ₹{item.maxRatePerBag?.toLocaleString('en-IN')}
                          </div>
                          {item.effectiveDate && (
                            <span className="text-[10px] text-[#65705F] block font-normal">
                              {isTelugu ? 'అమలు తేదీ: ' : 'Effective: '}
                              {new Date(item.effectiveDate).toLocaleDateString(isTelugu ? 'te-IN' : 'en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">
                          {isTelugu ? 'మార్కెట్ ధర అందుబాటులో లేదు' : 'Market price unavailable'}
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right font-black text-[#C8943D]">
                      {item.hasMarketPrice && item.minEstimatedValue > 0 ? (
                        <div>
                          <div>
                            ₹{item.minEstimatedValue.toLocaleString('en-IN')} – ₹{item.maxEstimatedValue.toLocaleString('en-IN')}
                          </div>
                          <span className="text-[10px] text-[#65705F] block font-normal">
                            ({isTelugu ? 'సగటు: ' : 'avg: '}₹{item.avgEstimatedValue.toLocaleString('en-IN')})
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-[#65705F] bg-[#EBF2E8]/40 border border-[#C6DCC3] rounded-xl">
            <CheckCircle2 className="w-8 h-8 text-[#3F6B3A] mx-auto mb-2" />
            <p className="font-bold text-[#283128]">
              {isTelugu ? 'ఈ కొనుగోలు సరుకు మొత్తం పూర్తిగా అమ్మివేయబడింది!' : 'All Stock from this Purchase has been Fully Sold!'}
            </p>
            <p className="text-[11px] mt-0.5 text-[#65705F]">
              {isTelugu ? 'గోదాములో ఎలాంటి మిగులు సరుకు లేదు. తుది లాభం లెక్కించబడింది.' : 'No remaining inventory in godown. Final profit is completely realized.'}
            </p>
          </div>
        )}
      </div>

      {/* SECTION 5: FINAL AUDIT & TRACEABILITY NOTES */}
      {profitability.traceabilityNotes.length > 0 && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-2 text-xs">
          <div className="flex items-center gap-2 text-[#8A5A32] font-bold">
            <Info className="w-4 h-4" />
            <span>{isTelugu ? 'ట్రేసిబిలిటీ మరియు ఖర్చు కేటాయింపు నివేదిక' : 'Traceability & Cost Allocation Audit Trail'}</span>
          </div>
          <ul className="space-y-1 text-[#65705F] list-disc list-inside">
            {profitability.traceabilityNotes.map((note, idx) => (
              <li key={idx} className="leading-relaxed">
                {note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
