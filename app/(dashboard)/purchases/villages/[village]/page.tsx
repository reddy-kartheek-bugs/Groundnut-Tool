import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  MapPin,
  Scale,
  IndianRupee,
  Users,
  Wheat,
  Layers,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import { getVillageProcurementDetail } from '@/modules/procurement/queries'
import { getTranslations } from '@/lib/i18n/server'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface VillageDetailPageProps {
  params: Promise<{
    village: string
  }>
  searchParams: Promise<{
    quality?: string
    fromDate?: string
    toDate?: string
  }>
}

export default async function VillageDetailPage({ params, searchParams }: VillageDetailPageProps) {
  const { t, locale } = await getTranslations()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'

  const { village } = await params
  const { quality, fromDate, toDate } = await searchParams

  const detail = await getVillageProcurementDetail(village, {
    quality: quality !== 'ALL' ? quality : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  })

  if (!detail) {
    notFound()
  }

  const {
    village: rawVillageName,
    isUnknown,
    totalPurchases,
    totalWeightKg,
    totalEquivalentBags,
    totalAmount,
    amountPaid,
    amountDue,
    avgRatePerBag,
    sampleTestedCount,
    avgKernelPercentage,
    farmers,
    qualityDistribution,
    purchases,
  } = detail

  const villageName = isUnknown ? t('procurement.unassignedOrigin') : rawVillageName

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Bar with Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases/villages"
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-[#283128] flex items-center gap-2">
                <MapPin className="w-6 h-6 text-[#3F6B3A]" />
                <span>{villageName}</span>
              </h1>
              {isUnknown && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]">
                  {t('procurement.unassignedOrigin')}
                </span>
              )}
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('procurement.villageDetailSubtitle', { purchases: totalPurchases, farmers: farmers.length })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/purchases/new`}
            className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors shrink-0 shadow-xs inline-flex items-center gap-1.5"
          >
            <span>+ {t('dashboard.newPurchase')}</span>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.totalProcured')}</span>
          </span>
          <p className="text-xl font-black text-[#283128]">
            {totalWeightKg.toLocaleString('en-IN')} <span className="text-xs font-normal">{t('common.kg')}</span>
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('procurement.refBagsApprox', { count: totalEquivalentBags.toLocaleString('en-IN') })}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-[#C8943D]" />
            <span>{t('procurement.totalSourcingSpend')}</span>
          </span>
          <p className="text-xl font-black text-[#283128]">
            ₹{totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('common.paid')}: ₹{amountPaid.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            {amountDue > 0 && (
              <span className="text-[#C8943D] font-bold">
                {' '}• {t('common.due')}: ₹{amountDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
            )}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#8A5A32]" />
            <span>{t('procurement.avgRatePaid')}</span>
          </span>
          <p className="text-xl font-black text-[#8A5A32]">
            ₹{avgRatePerBag.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('procurement.perRefBag')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <Wheat className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.avg100gSampleYield')}</span>
          </span>
          {avgKernelPercentage !== null ? (
            <>
              <p className="text-xl font-black text-[#3F6B3A]">
                {Number(avgKernelPercentage).toFixed(1)}% <span className="text-xs font-normal">{t('procurement.kernel')}</span>
              </p>
              <p className="text-[11px] text-[#65705F]">
                {isTe
                  ? `${sampleTestedCount} పరీక్షించిన బ్యాచ్‌ల నుండి`
                  : `From ${sampleTestedCount} tested batch${sampleTestedCount === 1 ? '' : 'es'}`}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-[#65705F] pt-1">{t('procurement.noSampleRecorded')}</p>
              <p className="text-[10px] text-[#65705F]/80">{t('procurement.noSampleTestingRecordsYet')}</p>
            </>
          )}
        </div>
      </div>

      {/* Village Farmers & Quality Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Farmers Network */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
            <h3 className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#3F6B3A]" />
              <span>{t('procurement.farmersFromVillage', { village: villageName })} ({farmers.length})</span>
            </h3>
            <Link
              href={`/purchases/farmers?village=${encodeURIComponent(rawVillageName)}`}
              className="text-xs text-[#3F6B3A] font-bold hover:underline"
            >
              {isTe ? 'రైతుల జాబితాలో చూడండి →' : 'Filter in Directory →'}
            </Link>
          </div>

          {farmers.length === 0 ? (
            <p className="text-xs text-[#65705F] italic">
              {isTe ? 'ఈ గ్రామానికి రైతులు ఏవీ జతకాలేదు.' : 'No specific farmer profiles linked.'}
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {farmers.map((farmer) => (
                <div
                  key={farmer.id}
                  className="p-2.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl flex items-center justify-between text-xs"
                >
                  <div>
                    <Link
                      href={`/contacts/${farmer.id}`}
                      className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline block"
                    >
                      {farmer.name}
                    </Link>
                    {farmer.phone && (
                      <span className="text-[11px] text-[#65705F]">{farmer.phone}</span>
                    )}
                  </div>
                  <Link
                    href={`/contacts/${farmer.id}`}
                    className="px-2 py-1 bg-[#FFFDF7] hover:bg-[#EBF2E8] border border-[#DDD8C9] hover:border-[#C6DCC3] rounded-md text-[11px] font-bold text-[#3F6B3A] transition-colors"
                  >
                    {t('procurement.viewProfile')} →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quality Distribution */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="border-b border-[#DDD8C9] pb-3">
            <h3 className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#3F6B3A]" />
              <span>{t('procurement.qualityBreakdown')} ({villageName})</span>
            </h3>
          </div>

          {qualityDistribution.length === 0 ? (
            <p className="text-xs text-[#65705F] italic">
              {isTe ? 'ఈ గ్రామానికి నాణ్యతా వివరాలు నమోదు కాలేదు.' : 'No quality grades recorded for this village.'}
            </p>
          ) : (
            <div className="space-y-2">
              {qualityDistribution.map((q) => (
                <div
                  key={q.grade}
                  className="p-2.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[#283128] block">{q.grade}</span>
                    <span className="text-[10px] text-[#65705F]">
                      {q.count} {isTe ? 'లాట్‌లు' : 'lots'} • {q.totalKg.toLocaleString('en-IN')} {t('common.kg')}
                    </span>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#FFFDF7] border border-[#DDD8C9] text-[#3F6B3A]">
                    {q.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Historical Purchases in this Village */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div>
            <h3 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
              {t('procurement.recentPurchases')} ({villageName})
            </h3>
            <p className="text-xs text-[#65705F] mt-0.5">
              {isTe ? 'ఈ గ్రామంలో రైతుల నుండి సేకరించిన పూర్తి కొనుగోలు రికార్డులు.' : 'Full record of individual farmer procurement transactions.'}
            </p>
          </div>
          <span className="text-xs font-bold text-[#65705F]">
            {purchases.length} {isTe ? 'లావాదేవీలు' : 'Transactions'}
          </span>
        </div>

        {purchases.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] text-xs text-[#65705F]">
            {isTe ? 'ఈ గ్రామానికి కొనుగోళ్లు ఏవీ నమోదు కాలేదు.' : 'No purchases logged for this village.'}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">{t('procurement.dateBillTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.farmerTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.varietyQualityTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.quantityTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.rateBagTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.sample100gTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.totalTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.paymentTh')}</th>
                  <th className="py-2.5 px-2 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {purchases.map((p) => {
                  const kg = Number(p.totalWeightKg)
                  const bags = Number(p.equivalentBags)
                  const rate = Number(p.ratePerBag)
                  const total = Number(p.totalAmount)

                  return (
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
                          href={`/contacts/${p.supplier.id}`}
                          className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline block"
                        >
                          {p.supplier.name}
                        </Link>
                        {p.procurementTrip && (
                          <span className="text-[10px] text-[#8A5A32]">
                            {t('procurement.tripNumber')}: {p.procurementTrip.tripNumber}
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="font-semibold block">{p.variety}</span>
                        <span className="text-[10px] text-[#65705F]">{p.quality || 'Standard'}</span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-medium">
                        <span>{kg.toLocaleString('en-IN')} {t('common.kg')}</span>
                        <span className="block text-[10px] text-[#65705F]">({bags} {t('common.bags')})</span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-medium text-[#8A5A32]">
                        ₹{rate.toLocaleString('en-IN')}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        {p.sampleTested && p.kernelPercentage !== null && p.kernelPercentage !== undefined ? (
                          <span className="font-bold text-[#3F6B3A] text-xs">
                            {Number(p.kernelPercentage).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#65705F]/70 italic">
                            {t('procurement.noSampleRecorded')}
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                        ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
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
                          {p.paymentStatus === 'PAID'
                            ? (isTe ? 'పూర్తయింది' : 'PAID')
                            : p.paymentStatus === 'PARTIAL'
                            ? (isTe ? 'పాక్షికం' : 'PARTIAL')
                            : (isTe ? 'బాకీ' : 'UNPAID')}
                        </span>
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        <Link
                          href={`/purchases/${p.id}`}
                          className="p-1 inline-flex text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded"
                          title={t('procurement.viewBill')}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
