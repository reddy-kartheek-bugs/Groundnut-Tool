import Link from 'next/link'
import { Plus, Cog, Clock, CheckCircle2, Factory, ChevronRight } from 'lucide-react'
import { getProcessingRuns } from '@/modules/processing/queries'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

export default async function ProcessingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { t } = await getTranslations()
  const { status: statusFilter } = await searchParams
  const filter = statusFilter || 'ALL'
  const runs = await getProcessingRuns(filter)
  const allRuns = await getProcessingRuns('ALL')

  const activeCount = allRuns.filter((r: { status: string }) => r.status === 'IN_PROGRESS').length
  const completedCount = allRuns.filter((r: { status: string }) => r.status === 'COMPLETED').length
  const totalInputKg = allRuns.reduce((acc: number, r: { inputQuantityKg: number }) => acc + r.inputQuantityKg, 0)

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#283128] tracking-tight">
            {t('processing.title')}
          </h1>
          <p className="text-sm text-[#65705F]">
            {t('processing.subtitle')}
          </p>
        </div>
        <Link
          href="/processing/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#33562E] font-medium text-sm transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4" />
          {t('processing.newRun')}
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('processing.activeMillingRuns')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] text-[#C8943D] flex items-center justify-center border border-[#E8D5AC]">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">{activeCount}</div>
            <div className="text-xs font-semibold text-[#C8943D] mt-1">{t('processing.runsInProgress')}</div>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('processing.completedRuns')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center border border-[#C6DCC3]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">{completedCount}</div>
            <div className="text-xs font-semibold text-[#3F6B3A] mt-1">{t('processing.fullyReconciled')}</div>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('processing.totalMilledWeight')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F7F4EA] text-[#65705F] flex items-center justify-center border border-[#E0DBCB]">
              <Factory className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">
              {totalInputKg.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-[#65705F]">kg</span>
            </div>
            <div className="text-xs font-medium text-[#65705F] mt-1">
              {t('processing.rawPodsProcessed')}
            </div>
          </div>
        </div>
      </div>

      {/* Processing Runs Section */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        {/* Filter Tabs */}
        <div className="p-4 border-b border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-[#283128] text-base">{t('processing.millingHistory')}</h2>
          <div className="flex items-center gap-1.5 bg-[#F7F4EA] p-1 rounded-xl border border-[#E0DBCB] text-xs font-semibold">
            <Link
              href="/processing"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'ALL'
                  ? 'bg-white text-[#283128] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('processing.allFilter')} ({allRuns.length})
            </Link>
            <Link
              href="/processing?status=IN_PROGRESS"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'IN_PROGRESS'
                  ? 'bg-white text-[#C8943D] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('processing.inProgressFilter')} ({allRuns.filter((r: { status: string }) => r.status === 'IN_PROGRESS').length})
            </Link>
            <Link
              href="/processing?status=COMPLETED"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'COMPLETED'
                  ? 'bg-white text-[#3F6B3A] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('processing.completedFilter')} ({allRuns.filter((r: { status: string }) => r.status === 'COMPLETED').length})
            </Link>
            <Link
              href="/processing?status=PLANNED"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'PLANNED'
                  ? 'bg-white text-[#65705F] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {t('processing.plannedFilter')} ({allRuns.filter((r: { status: string }) => r.status === 'PLANNED').length})
            </Link>
          </div>
        </div>

        {/* Table Content */}
        {runs.length === 0 ? (
          <div className="p-12 text-center text-[#65705F] space-y-3">
            <Cog className="w-10 h-10 mx-auto text-[#DDD8C9]" />
            <p className="text-sm font-medium">{t('processing.emptyRuns')}</p>
            <Link
              href="/processing/new"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              {t('processing.startNewRunLink')} <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('processing.runNumber')}</th>
                  <th className="py-3 px-4">{t('processing.runDate')}</th>
                  <th className="py-3 px-4">{t('processing.rawPodLotTh')}</th>
                  <th className="py-3 px-4 text-right">{t('processing.inputWeightKg')}</th>
                  <th className="py-3 px-4">{t('processing.millFacilityTh')}</th>
                  <th className="py-3 px-4">{t('processing.outputsTh')}</th>
                  <th className="py-3 px-4">{t('processing.runStatus')}</th>
                  <th className="py-3 px-4 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {runs.map((run) => (
                  <tr key={run.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                    <td className="py-3.5 px-4 font-black text-[#283128]">
                      {run.processingNumber}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#65705F]">
                      {new Date(run.processingDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#283128]">{run.sourceStock.variety}</div>
                      <div className="text-xs text-[#65705F]">
                        {run.sourceStock.storageLocation.name}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-black text-[#283128]">
                        {run.inputQuantityKg.toLocaleString('en-IN')} kg
                      </div>
                      <div className="text-xs text-[#65705F] font-semibold">
                        {run.inputEquivalentBags} bags
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-semibold text-[#283128]">
                        {run.millType === 'OWN_MILL'
                          ? t('processing.ownMillShort')
                          : run.millType === 'MONTHLY_RENTED_MILL'
                          ? t('processing.rentedMillShort')
                          : run.externalMillName || t('processing.externalMill')}
                      </div>
                      {run.processingCost && (
                        <div className="text-[11px] text-[#C8943D] font-bold">
                          {t('processing.feeLabel')}: ₹{run.processingCost.toLocaleString('en-IN')}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-bold text-[#283128]">
                        {run.outputCount} grade{run.outputCount === 1 ? '' : 's'}
                      </div>
                      <div className="text-[11px] text-[#65705F]">
                        {run.totalOutputKg.toLocaleString('en-IN')} kg total
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {run.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          COMPLETED
                        </span>
                      ) : run.status === 'IN_PROGRESS' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          IN PROGRESS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F7F4EA] text-[#65705F] border border-[#E0DBCB] text-xs font-bold">
                          PLANNED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/processing/${run.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F7F4EA] text-[#283128] hover:bg-[#E0DBCB] font-semibold text-xs transition-colors border border-[#E0DBCB]"
                      >
                        {run.status === 'COMPLETED' ? t('common.viewDetails') : t('processing.recordOutputs')}
                        <ChevronRight className="w-3.5 h-3.5 text-[#65705F]" />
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
