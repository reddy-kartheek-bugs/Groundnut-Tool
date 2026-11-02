import Link from 'next/link'
import {
  Wheat,
  Scale,
  IndianRupee,
  Calendar,
  MapPin,
  Layers,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { getFarmerProcurementProfile } from '@/modules/procurement/queries'

type FarmerProfileData = NonNullable<Awaited<ReturnType<typeof getFarmerProcurementProfile>>>

interface FarmerProcurementProfileProps {
  profile: FarmerProfileData
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: string, params?: any) => string
  locale?: string
}

export function FarmerProcurementProfile({ profile, t, locale = 'en' }: FarmerProcurementProfileProps) {
  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'

  const {
    totalPurchases,
    totalWeightKg,
    totalEquivalentBags,
    totalAmount,
    amountPaid,
    amountDue,
    avgRatePerBag,
    sampleTestedCount,
    avgKernelPercentage,
    qualityDistribution,
    villageHistory,
    lastPurchaseDate,
    purchases,
  } = profile

  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-4">
        <div>
          <h2 className="text-base font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <Wheat className="w-5 h-5 text-[#3F6B3A]" />
            <span>{t('contacts.farmerIntelligenceProfile')}</span>
          </h2>
          <p className="text-xs text-[#65705F] mt-0.5">
            {t('contacts.sourcingHistorySubtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] rounded-lg text-xs font-bold">
            {t('contacts.purchaseBatches', { count: totalPurchases })}
          </span>
          <Link
            href="/purchases/farmers"
            className="text-xs font-semibold text-[#65705F] hover:text-[#283128] underline"
          >
            {t('contacts.allFarmersDirectory')}
          </Link>
        </div>
      </div>

      {/* Sourcing Summary Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('contacts.totalVolume')}</span>
          </span>
          <p className="text-lg font-black text-[#283128]">
            {totalWeightKg.toLocaleString('en-IN')} <span className="text-xs font-normal">{t('common.kg')}</span>
          </p>
          <p className="text-[11px] text-[#65705F]">≈ {totalEquivalentBags.toLocaleString('en-IN')} {t('common.bags')}</p>
        </div>

        <div className="bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-[#C8943D]" />
            <span>{t('contacts.totalProcurement')}</span>
          </span>
          <p className="text-lg font-black text-[#283128]">
            ₹{totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('common.paid')}: ₹{amountPaid.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            {amountDue > 0 && <span className="text-[#C8943D] font-bold"> • {t('common.due')}: ₹{amountDue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>}
          </p>
        </div>

        <div className="bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-[#8A5A32]" />
            <span>{t('contacts.avgRatePaid')}</span>
          </span>
          <p className="text-lg font-black text-[#8A5A32]">
            ₹{avgRatePerBag.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('contacts.perReferenceBag')}</p>
        </div>

        <div className="bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
            <Wheat className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('contacts.kernelYield100g')}</span>
          </span>
          {avgKernelPercentage !== null ? (
            <>
              <p className="text-lg font-black text-[#3F6B3A]">
                {Number(avgKernelPercentage).toFixed(1)}% <span className="text-xs font-normal">{t('procurement.kernel')}</span>
              </p>
              <p className="text-[11px] text-[#65705F]">
                {locale === 'te'
                  ? `${sampleTestedCount} పరీక్షించిన బ్యాచ్‌ల నుండి`
                  : `Based on ${sampleTestedCount} tested batch${sampleTestedCount === 1 ? '' : 'es'}`}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-[#65705F] pt-1">{t('contacts.noSampleRecorded')}</p>
              <p className="text-[10px] text-[#65705F]/80">{t('procurement.noSampleTestingRecordsYet')}</p>
            </>
          )}
        </div>
      </div>

      {/* Sourcing Location & Last Purchase */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="bg-[#FFFDF7] p-3.5 rounded-xl border border-[#DDD8C9] space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('contacts.villageOriginsRecorded')}</span>
          </span>
          {villageHistory.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {villageHistory.map((v) => (
                <Link
                  key={v}
                  href={`/purchases/villages/${encodeURIComponent(v)}`}
                  className="px-2 py-0.5 bg-[#F7F4EA] hover:bg-[#EBF2E8] border border-[#DDD8C9] hover:border-[#C6DCC3] rounded-md text-xs font-medium text-[#283128] transition-colors"
                >
                  {v}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic pt-1">{t('procurement.unassignedOrigin')}</p>
          )}
        </div>

        <div className="bg-[#FFFDF7] p-3.5 rounded-xl border border-[#DDD8C9] space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#65705F]" />
            <span>{t('contacts.lastProcuredDate')}</span>
          </span>
          <p className="text-sm font-bold text-[#283128] pt-1">
            {lastPurchaseDate
              ? new Date(lastPurchaseDate).toLocaleDateString(dateLocale, {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              : t('contacts.neverProcured')}
          </p>
        </div>
      </div>

      {/* Quality History Distribution */}
      {qualityDistribution.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('contacts.procuredQualityBreakdown')}</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {qualityDistribution.map((q) => (
              <div
                key={q.grade}
                className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9] flex items-center justify-between"
              >
                <div>
                  <span className="font-bold text-[#283128] block">{q.grade}</span>
                  <span className="text-[10px] text-[#65705F]">
                    {q.count} lot{q.count === 1 ? '' : 's'} ({q.totalKg.toLocaleString('en-IN')} {t('common.kg')})
                  </span>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#FFFDF7] border border-[#DDD8C9] text-[#3F6B3A]">
                  {q.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historical Purchases Table */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
          {t('contacts.completeSourcingHistory', { count: purchases.length })}
        </h3>

        {purchases.length === 0 ? (
          <div className="p-4 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs text-[#65705F] text-center">
            {t('contacts.noProcurementPurchasesYet')}
          </div>
        ) : (
          <div className="bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#283128]">
                <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                  <tr>
                    <th className="py-2.5 px-3">{t('contacts.dateAndBillTh')}</th>
                    <th className="py-2.5 px-3">{t('contacts.villageTh')}</th>
                    <th className="py-2.5 px-3">{t('contacts.varietyQualityTh')}</th>
                    <th className="py-2.5 px-3 text-right">{t('contacts.quantityTh')}</th>
                    <th className="py-2.5 px-3 text-right">{t('contacts.ratePerBagTh')}</th>
                    <th className="py-2.5 px-3 text-right">{t('contacts.sample100gTh')}</th>
                    <th className="py-2.5 px-3 text-right">{t('contacts.totalAmountTh')}</th>
                    <th className="py-2.5 px-3 text-center">{t('contacts.paymentTh')}</th>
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
                        <td className="py-2.5 px-3 text-xs text-[#283128]">
                          {p.village || profile.contact.location || (
                            <span className="text-[#65705F]/60 italic">{t('procurement.unassignedOrigin')}</span>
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
                        <td className="py-2.5 px-3 text-right font-medium">
                          ₹{rate.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {p.sampleTested && p.kernelPercentage !== null && p.kernelPercentage !== undefined ? (
                            <span className="font-bold text-[#3F6B3A] text-xs">
                              {Number(p.kernelPercentage).toFixed(1)}%
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#65705F]/70 italic">
                              {t('contacts.noSampleRecorded')}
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
                              ? t('common.statusPaid')
                              : p.paymentStatus === 'PARTIAL'
                              ? t('common.statusPartial')
                              : t('common.statusUnpaid')}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <Link
                            href={`/purchases/${p.id}`}
                            className="p-1 inline-flex text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded"
                            title="View Purchase Patti"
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
          </div>
        )}
      </div>
    </div>
  )
}
