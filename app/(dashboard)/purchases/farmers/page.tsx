import Link from 'next/link'
import {
  Wheat,
  Scale,
  IndianRupee,
  MapPin,
  Phone,
  Search,
  ExternalLink,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import { ProcurementSubnav } from '@/components/procurement-subnav'
import { getFarmersProcurementDirectory } from '@/modules/procurement/queries'
import CustomSelect from '@/components/ui/custom-select'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

interface FarmersPageProps {
  searchParams: Promise<{
    search?: string
    village?: string
    quality?: string
  }>
}

export default async function FarmersProcurementPage({ searchParams }: FarmersPageProps) {
  const { t, locale } = await getTranslations()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'

  const params = await searchParams
  const search = params.search || ''
  const village = params.village || ''
  const quality = params.quality || 'ALL'

  const farmers = await getFarmersProcurementDirectory({
    search,
    village,
    quality: quality !== 'ALL' ? quality : undefined,
  })

  // Aggregate totals
  const totalFarmers = farmers.length
  const activeFarmers = farmers.filter((f) => f.totalPurchases > 0).length
  const totalKg = farmers.reduce((sum, f) => sum + f.totalWeightKg, 0)
  const totalBags = farmers.reduce((sum, f) => sum + f.totalEquivalentBags, 0)
  const totalSpend = farmers.reduce((sum, f) => sum + f.totalAmount, 0)

  // Overall sample average
  const farmersWithSample = farmers.filter((f) => f.avgKernelPercentage !== null)
  const overallAvgSample =
    farmersWithSample.length > 0
      ? Math.round(
          (farmersWithSample.reduce((sum, f) => sum + (f.avgKernelPercentage || 0), 0) /
            farmersWithSample.length) *
            10
        ) / 10
      : null

  return (
    <div className="space-y-6">
      {/* Sub Navigation */}
      <ProcurementSubnav active="farmers" />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight">
            {t('procurement.farmersIntelligenceTitle')}
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('procurement.farmersIntelligenceSubtitle')}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Wheat className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.farmersSourced')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            {activeFarmers}{' '}
            <span className="text-xs font-normal text-[#65705F]">
              {t('procurement.registeredFarmers', { count: totalFarmers })}
            </span>
          </p>
          <p className="text-[11px] text-[#65705F]">{t('procurement.activeSuppliersHistory')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.totalVolumeSourced')}</span>
          </span>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            {totalKg.toLocaleString('en-IN')} <span className="text-xs font-normal">{t('common.kg')}</span>
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('procurement.refBagsApprox', { count: totalBags.toLocaleString('en-IN') })}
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
            <TrendingUp className="w-3.5 h-3.5 text-[#8A5A32]" />
            <span>{t('procurement.avg100gSampleYield')}</span>
          </span>
          {overallAvgSample !== null ? (
            <>
              <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
                {overallAvgSample.toFixed(1)}% <span className="text-xs font-normal">{t('procurement.kernel')}</span>
              </p>
              <p className="text-[11px] text-[#65705F]">
                {t('procurement.acrossTestedFarmers', { count: farmersWithSample.length })}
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
        <form method="GET" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#65705F]" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder={t('procurement.searchFarmerPlaceholder')}
              className="w-full pl-9 pr-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs sm:text-sm text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="relative">
            <input
              type="text"
              name="village"
              defaultValue={village}
              placeholder={t('procurement.filterByVillage')}
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs sm:text-sm text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="flex gap-2 items-center">
            <div className="flex-1">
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

            <button
              type="submit"
              className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors shrink-0 shadow-xs cursor-pointer"
            >
              {t('procurement.applyFilter')}
            </button>
            {(search || village || quality !== 'ALL') && (
              <Link
                href="/purchases/farmers"
                className="px-3 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] text-xs font-bold rounded-xl transition-colors shrink-0 flex items-center justify-center"
              >
                {t('procurement.clear')}
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Farmers Directory List */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
            {t('procurement.farmersDirectorySummary', { count: farmers.length })}
          </h2>
          <span className="text-xs text-[#65705F]">
            {t('procurement.organizedByFarmerVolume')}
          </span>
        </div>

        {farmers.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] space-y-2">
            <Wheat className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('procurement.noFarmersFound')}</p>
            <p className="text-xs text-[#65705F]">
              {t('procurement.clearFiltersOrRecordFarmers')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('procurement.farmerTh')}</th>
                  <th className="py-3 px-4">{t('procurement.villageOrigin')}</th>
                  <th className="py-3 px-4 text-center">{t('procurement.purchasesTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.volumeTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.rateBagTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.sample100gTh')}</th>
                  <th className="py-3 px-4 text-right">{t('procurement.totalTh')}</th>
                  <th className="py-3 px-4">{t('procurement.thLatestProcurement')}</th>
                  <th className="py-3 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {farmers.map((farmer) => (
                  <tr key={farmer.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-3 px-4">
                      <Link
                        href={`/contacts/${farmer.id}`}
                        className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline block text-sm"
                      >
                        {farmer.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded border bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9] uppercase">
                          {farmer.contactType}
                        </span>
                        {farmer.phone && (
                          <span className="text-[11px] text-[#65705F] flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {farmer.phone}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-xs text-[#65705F]">
                      <div className="flex items-center gap-1 text-[#283128]">
                        <MapPin className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                        <span>{farmer.location || t('procurement.unassignedOrigin')}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center font-bold text-[#283128]">
                      {farmer.totalPurchases}
                    </td>

                    <td className="py-3 px-4 text-right font-medium">
                      <span className="font-bold text-[#283128]">
                        {farmer.totalWeightKg.toLocaleString('en-IN')} {t('common.kg')}
                      </span>
                      <span className="block text-[11px] text-[#65705F]">
                        ≈ {farmer.totalEquivalentBags.toLocaleString('en-IN')} {t('common.bags')}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right font-medium text-[#8A5A32]">
                      {farmer.totalEquivalentBags > 0 ? (
                        <>₹{farmer.avgRatePerBag.toLocaleString('en-IN')}</>
                      ) : (
                        <span className="text-[#65705F]/60">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {farmer.avgKernelPercentage !== null ? (
                        <div>
                          <span className="font-bold text-[#3F6B3A] text-xs">
                            {farmer.avgKernelPercentage.toFixed(1)}% {t('procurement.kernel')}
                          </span>
                          <span className="block text-[10px] text-[#65705F]">
                            {farmer.sampleTestedCount} {isTe ? 'పరీక్షించినవి' : 'tested'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#65705F]/80 italic">
                          {t('procurement.noSampleRecorded')}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-bold text-[#283128]">
                      ₹{farmer.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </td>

                    <td className="py-3 px-4 text-xs text-[#65705F]">
                      {farmer.lastPurchaseDate ? (
                        new Date(farmer.lastPurchaseDate).toLocaleDateString(dateLocale, {
                          day: 'numeric',
                          month: 'short',
                          year: '2-digit',
                        })
                      ) : (
                        <span className="text-[#65705F]/50">—</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/contacts/${farmer.id}`}
                          className="px-2.5 py-1 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#3F6B3A] border border-[#DDD8C9] hover:border-[#C6DCC3] rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                        >
                          <span>{t('procurement.viewProfile')}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        {farmer.totalPurchases > 0 && (
                          <Link
                            href={`/purchases?search=${encodeURIComponent(farmer.name)}`}
                            className="p-1 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded"
                            title={t('procurement.purchasesTh')}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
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
