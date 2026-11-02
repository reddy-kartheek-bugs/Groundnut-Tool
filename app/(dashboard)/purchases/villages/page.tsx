import Link from 'next/link'
import {
  MapPin,
  Scale,
  IndianRupee,
  Search,
  ChevronRight,
  Wheat,
} from 'lucide-react'
import { ProcurementSubnav } from '@/components/procurement-subnav'
import { getVillagesProcurementSummary } from '@/modules/procurement/queries'
import CustomSelect from '@/components/ui/custom-select'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

interface VillagesPageProps {
  searchParams: Promise<{
    search?: string
    quality?: string
    fromDate?: string
    toDate?: string
  }>
}

export default async function VillagesProcurementPage({ searchParams }: VillagesPageProps) {
  const { t, locale } = await getTranslations()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'

  const params = await searchParams
  const search = params.search || ''
  const quality = params.quality || 'ALL'
  const fromDate = params.fromDate || ''
  const toDate = params.toDate || ''

  const villages = await getVillagesProcurementSummary({
    search,
    quality: quality !== 'ALL' ? quality : undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  })

  // Summary Metrics
  const knownVillages = villages.filter((v) => !v.isUnknown)
  const totalVolumeKg = villages.reduce((acc, v) => acc + v.totalWeightKg, 0)
  const totalEquivalentBags = villages.reduce((acc, v) => acc + v.totalEquivalentBags, 0)
  const totalSpend = villages.reduce((acc, v) => acc + v.totalAmount, 0)

  const villagesWithSample = villages.filter((v) => v.avgKernelPercentage !== null)
  const overallAvgKernelYield =
    villagesWithSample.length > 0
      ? Math.round(
          (villagesWithSample.reduce((acc, v) => acc + (v.avgKernelPercentage || 0), 0) /
            villagesWithSample.length) *
            10
        ) / 10
      : null

  return (
    <div className="space-y-6">
      {/* Sub Navigation */}
      <ProcurementSubnav active="villages" />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight">
            {t('procurement.villagesIntelligenceTitle')}
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('procurement.villagesIntelligenceSubtitle')}
          </p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.sourcingVillages')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            {knownVillages.length}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('procurement.activeVillagesLogged')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.totalVolumeSourced')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            {totalVolumeKg.toLocaleString('en-IN')} <span className="text-xs font-normal">{t('common.kg')}</span>
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('procurement.refBagsApprox', { count: totalEquivalentBags.toLocaleString('en-IN') })}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5 text-[#C8943D]" />
            <span>{t('procurement.totalSpend')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            ₹{totalSpend.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('procurement.combinedPurchasesSpend')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Wheat className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.avg100gSampleYield')}</span>
          </span>
          {overallAvgKernelYield !== null ? (
            <>
              <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
                {overallAvgKernelYield.toFixed(1)}% <span className="text-xs font-normal">{t('procurement.kernel')}</span>
              </p>
              <p className="text-[11px] text-[#65705F]">
                {t('procurement.acrossTestedOrigins', { count: villagesWithSample.length })}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-[#65705F] pt-2">{t('procurement.noSampleRecorded')}</p>
              <p className="text-[11px] text-[#65705F]/80">{t('procurement.noSampleTestingRecordsYet')}</p>
            </>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
        <form method="GET" className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#65705F]" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder={t('procurement.searchVillagePlaceholder')}
              className="w-full pl-9 pr-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs sm:text-sm text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div>
            <CustomSelect
              name="quality"
              defaultValue={quality}
              size="sm"
              options={[
                { value: 'ALL', label: t('procurement.allQualityGrades') },
                { value: 'SUPER', label: isTe ? 'సూపర్' : 'Super', badge: 'SUPER', badgeColor: 'green' as const },
                { value: 'GOOD', label: isTe ? 'మంచిది (Good)' : 'Good', badge: 'GOOD', badgeColor: 'gold' as const },
                { value: 'AVERAGE', label: isTe ? 'యావరేజ్' : 'Average', badge: 'AVG', badgeColor: 'stone' as const },
                { value: 'LOW', label: isTe ? 'తక్కువ (Low)' : 'Low', badge: 'LOW', badgeColor: 'red' as const },
              ]}
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              {t('procurement.applyFilter')}
            </button>
            {(search || quality !== 'ALL' || fromDate || toDate) && (
              <Link
                href="/purchases/villages"
                className="px-3 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] text-xs font-bold rounded-xl transition-colors flex items-center justify-center"
              >
                {t('procurement.clear')}
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Villages Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
            {t('procurement.villageSummary', { count: villages.length })}
          </h2>
          <span className="text-xs text-[#65705F]">
            {t('procurement.organizedByVolume')}
          </span>
        </div>

        {villages.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] space-y-2">
            <MapPin className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('procurement.noVillagesFound')}</p>
            <p className="text-xs text-[#65705F]">
              {t('procurement.clearFiltersOrRecordPurchases')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('procurement.villageName')}</th>
                  <th className="py-3 px-4 text-center">{t('procurement.thFarmers')}</th>
                  <th className="py-3 px-4 text-center">{t('procurement.purchasesTh')}</th>
                  <th className="py-3 px-4 text-center">{t('procurement.thTrips')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.volumeTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.rateBagTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.sample100gTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.totalSpend')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.thTripCost')}</th>
                  <th className="py-3 px-4">{t('procurement.thLatestProcurement')}</th>
                  <th className="py-3 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {villages.map((v) => (
                  <tr key={v.village} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-3 px-4 font-bold">
                      <Link
                        href={`/purchases/villages/${encodeURIComponent(v.village)}`}
                        className="text-[#283128] hover:text-[#3F6B3A] hover:underline inline-flex items-center gap-1.5"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                        <span>{v.isUnknown ? t('procurement.unassignedOrigin') : v.village}</span>
                      </Link>
                      {v.isUnknown && (
                        <span className="block text-[10px] text-[#65705F] font-normal italic mt-0.5">
                          {isTe ? 'నిర్దిష్ట గ్రామం నమోదు చేయని కొనుగోళ్లు' : 'Purchases without explicit village tag'}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded font-bold text-xs text-[#283128]">
                        {v.uniqueFarmersCount}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-[#283128]">
                      {v.totalPurchases}
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-[#283128]">
                      {v.tripsCount > 0 ? (
                        <span className="px-2 py-0.5 bg-[#EBF2E8] border border-[#C6DCC3] rounded text-xs text-[#3F6B3A]">
                          {v.tripsCount}
                        </span>
                      ) : (
                        <span className="text-[#65705F]/60">0</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-medium">
                      <span className="font-bold text-[#283128]">
                        {v.totalWeightKg.toLocaleString('en-IN')} {t('common.kg')}
                      </span>
                      <span className="block text-[11px] text-[#65705F]">
                        ≈ {v.totalEquivalentBags.toLocaleString('en-IN')} {t('common.bags')}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-medium text-[#8A5A32]">
                      {v.totalEquivalentBags > 0 ? (
                        <>₹{v.avgRatePerBag.toLocaleString('en-IN')}</>
                      ) : (
                        <span className="text-[#65705F]/60">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {v.avgKernelPercentage !== null ? (
                        <div>
                          <span className="font-bold text-[#3F6B3A] text-xs">
                            {v.avgKernelPercentage.toFixed(1)}% {t('procurement.kernel')}
                          </span>
                          <span className="block text-[10px] text-[#65705F]">
                            {v.sampleTestedCount} {isTe ? 'పరీక్షించినవి' : 'tested'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#65705F]/80 italic">
                          {t('procurement.noSampleRecorded')}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-[#283128]">
                      ₹{v.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-4 text-right font-medium text-[#8A5A32]">
                      {v.totalTripCost > 0 ? (
                        <div>
                          <span className="font-bold block">
                            ₹{v.totalTripCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </span>
                          {v.avgTripCostPerKg !== null && (
                            <span className="text-[10px] text-[#65705F] block">
                              ≈ ₹{v.avgTripCostPerKg.toFixed(2)}/{t('common.kg')}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#65705F]/60">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-xs text-[#65705F]">
                      {v.latestPurchaseDate ? (
                        new Date(v.latestPurchaseDate).toLocaleDateString(dateLocale, {
                          day: 'numeric',
                          month: 'short',
                          year: '2-digit',
                        })
                      ) : (
                        <span className="text-[#65705F]/50">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <Link
                        href={`/purchases/villages/${encodeURIComponent(v.village)}`}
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
