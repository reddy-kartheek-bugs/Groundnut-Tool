'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Cog,
  CheckCircle2,
  Plus,
  Trash2,
  AlertCircle,
  Clock,
  Layers,
  GitMerge,
} from 'lucide-react'
import {
  addProcessingOutputAction,
  completeProcessingRunAction,
  deleteProcessingOutputAction,
} from '@/modules/processing/actions'
import {
  calculateEquivalentBags,
  PROCESSED_REFERENCE_BAG_WEIGHT_KG,
} from '@/modules/inventory/rules'
import { RecordMillPaymentModal } from '@/app/(dashboard)/money/record-mill-payment-modal'
import CustomSelect from '@/components/ui/custom-select'
import { useTranslation } from '@/lib/i18n/context'

type ProcessingDetailProps = {
  run: {
    id: string
    processingNumber: string
    processingDate: Date
    inputQuantityKg: number
    inputEquivalentBags: number
    millType: string
    externalMillName?: string | null
    processingRatePerBag?: number | null
    processingCost?: number | null
    status: string
    notes?: string | null
    sourceStockId?: string
    sourceStock: {
      variety: string
      storageLocation: { name: string }
      sourcePurchase?: { purchaseNumber: string; supplier: { name: string } } | null
    }
    outputs: Array<{
      id: string
      outputType?: string
      quality: string
      sizeGrade: string
      quantityKg: number
      equivalentBags: number
      storageLocationId: string
      storageLocation: { name: string }
      stockId?: string | null
    }>
    totalOutputKg: number
    totalOutputBags: number
  }
  locations: Array<{ id: string; name: string }>
  millPaid?: number
}

export function OutputGradingView({ run, locations, millPaid = 0 }: ProcessingDetailProps) {
  const { t, locale } = useTranslation()
  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'

  const [outputType, setOutputType] = useState<'KERNEL' | 'HUSK'>('KERNEL')
  const [outputQuality, setOutputQuality] = useState('')
  const [outputGrade, setOutputGrade] = useState('Grade A')
  const [outputKg, setOutputKg] = useState('')
  const [targetLocationId, setTargetLocationId] = useState(locations[0]?.id || '')

  const [addError, setAddError] = useState<string | null>(null)
  const [addLoading, setAddLoading] = useState(false)

  const [completeError, setCompleteError] = useState<string | null>(null)
  const [completeLoading, setCompleteLoading] = useState(false)

  const numericOutputKg = parseFloat(outputKg) || 0
  const derivedOutputBags = calculateEquivalentBags(numericOutputKg, PROCESSED_REFERENCE_BAG_WEIGHT_KG)

  const weightDiffKg = Math.round((run.inputQuantityKg - run.totalOutputKg) * 1000) / 1000
  const isCompleted = run.status === 'COMPLETED'

  async function handleAddOutput(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAddLoading(true)
    setAddError(null)

    const formData = new FormData(e.currentTarget)
    formData.append('processingId', run.id)
    formData.append('outputType', outputType)

    const res = await addProcessingOutputAction(null, formData)

    setAddLoading(false)

    if (res?.error) {
      setAddError(res.error)
    } else {
      setOutputQuality('')
      setOutputKg('')
      if (outputType === 'HUSK') {
        setOutputType('KERNEL')
        setOutputGrade('Grade A')
      }
    }
  }

  async function handleDeleteOutput(outputId: string) {
    if (confirm(t('processing.confirmDeleteOutputPrompt'))) {
      const res = await deleteProcessingOutputAction(outputId, run.id)
      if (res?.error) {
        alert(res.error)
      }
    }
  }

  async function handleCompleteRun() {
    if (run.outputs.length === 0) {
      alert(t('processing.alertAddOutputFirst'))
      return
    }

    if (
      confirm(
        t('processing.confirmCompleteRunPrompt', {
          runNumber: run.processingNumber,
          inputKg: run.inputQuantityKg,
          outputKg: run.totalOutputKg,
        })
      )
    ) {
      setCompleteLoading(true)
      setCompleteError(null)

      const res = await completeProcessingRunAction(run.id)
      setCompleteLoading(false)

      if (res?.error) {
        setCompleteError(res.error)
      }
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/processing"
            className="w-10 h-10 rounded-xl bg-white border border-[#DDD8C9] text-[#65705F] hover:text-[#283128] flex items-center justify-center transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-[#283128] tracking-tight">
                {t('processing.runNumberHeading', { number: run.processingNumber })}
              </h1>
              {isCompleted ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t('processing.completedFilter')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  {t('processing.inProgressFilter')}
                </span>
              )}
            </div>
            <p className="text-xs text-[#65705F]">
              {t('processing.milledOn')}{' '}
              {new Date(run.processingDate).toLocaleDateString(dateLocale, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}{' '}
              {t('processing.via')}{' '}
              <span className="font-semibold text-[#283128]">
                {run.millType === 'OWN_MILL'
                  ? t('processing.ownMillShort')
                  : run.millType === 'MONTHLY_RENTED_MILL'
                  ? t('processing.rentedMillShort')
                  : `${run.externalMillName}${run.processingRatePerBag ? ` • ₹${run.processingRatePerBag}/bag` : ''}`}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {run.sourceStockId && (
            <Link
              href={`/stock/${run.sourceStockId}/traceability`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDD8C9] hover:bg-[#FAF8F2] text-[#3F6B3A] text-xs font-bold transition-colors shadow-2xs"
            >
              <GitMerge className="w-4 h-4" />
              <span>{t('processing.traceSourceRawLot')}</span>
            </Link>
          )}
          {!isCompleted && (
            <button
              onClick={handleCompleteRun}
              disabled={completeLoading || run.outputs.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#33562E] font-bold text-sm transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {completeLoading ? t('processing.completingTransaction') : t('processing.completeAndUpdateStock')}
            </button>
          )}
        </div>
      </div>

      {completeError && (
        <div className="p-4 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {completeError}
        </div>
      )}

      {/* KPI Reconciliation Summary */}
      <div
        className={`grid gap-4 ${
          run.millType === 'EXTERNAL_MILL' && typeof run.processingCost === 'number'
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-1 md:grid-cols-3'
        }`}
      >
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            {t('processing.rawInputWeight')}
          </div>
          <div className="text-2xl font-black text-[#283128] mt-1">
            {run.inputQuantityKg.toLocaleString('en-IN')}{' '}
            <span className="text-xs text-[#65705F]">{t('common.kg')}</span>
          </div>
          <div className="text-xs font-semibold text-[#966B24] mt-0.5">
            {run.inputEquivalentBags} {t('common.bags')} ({run.sourceStock.variety})
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            {t('processing.recordedOutputs')}
          </div>
          <div className="text-2xl font-black text-[#3F6B3A] mt-1">
            {run.totalOutputKg.toLocaleString('en-IN')}{' '}
            <span className="text-xs text-[#65705F]">{t('common.kg')}</span>
          </div>
          <div className="text-xs font-semibold text-[#3F6B3A] mt-0.5">
            {run.totalOutputBags} {t('common.bags')} (50kg ref) • {run.outputs.length} {t('processing.outputsTh')}
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            {t('processing.weightBalanceWastage')}
          </div>
          <div className="text-2xl font-black text-[#283128] mt-1">
            {weightDiffKg > 0 ? `-${weightDiffKg.toLocaleString('en-IN')}` : weightDiffKg.toLocaleString('en-IN')}{' '}
            <span className="text-xs text-[#65705F]">{t('common.kg')}</span>
          </div>
          <div className="text-xs font-medium text-[#65705F] mt-0.5">
            {run.inputQuantityKg > 0
              ? `${((weightDiffKg / run.inputQuantityKg) * 100).toFixed(1)}% ${t('processing.shellWastage')}`
              : '0%'}
          </div>
        </div>

        {run.millType === 'EXTERNAL_MILL' && typeof run.processingCost === 'number' && (
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
                  {t('processing.millingFee')}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                    (millPaid || 0) >= run.processingCost
                      ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                      : (millPaid || 0) > 0
                      ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                      : 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                  }`}
                >
                  {(millPaid || 0) >= run.processingCost
                    ? t('processing.paidStatus')
                    : (millPaid || 0) > 0
                    ? t('processing.partialStatus')
                    : t('processing.unpaidStatus')}
                </span>
              </div>
              <div className="text-2xl font-black text-[#8A5A32] mt-1">
                ₹{run.processingCost.toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-medium text-[#65705F] mt-0.5">
                {t('common.paid')}: ₹{(millPaid || 0).toLocaleString('en-IN')} • {t('common.due')}: ₹{Math.max(0, run.processingCost - (millPaid || 0)).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-[#DDD8C9]">
              <RecordMillPaymentModal
                millName={run.externalMillName || 'External Mill'}
                amountDue={Math.max(0, run.processingCost - (millPaid || 0))}
                processingId={run.id}
                triggerText={(millPaid || 0) >= run.processingCost ? t('processing.addlPayment') : t('processing.payMillFee')}
                triggerClassName="w-full justify-center inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#3F6B3A] text-white hover:bg-[#345830] text-xs font-bold transition-colors shadow-2xs cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recorded Outputs Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
              <h2 className="font-bold text-[#283128] text-base flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#3F6B3A]" />
                {t('processing.recordedOutputGrades')}
              </h2>
              <span className="text-xs font-semibold text-[#65705F]">
                {run.outputs.length} {t('processing.outputsTh')}
              </span>
            </div>

            {run.outputs.length === 0 ? (
              <div className="p-10 text-center text-[#65705F] space-y-2">
                <Cog className="w-8 h-8 mx-auto text-[#DDD8C9]" />
                <p className="text-sm font-medium">{t('processing.noOutputsRecorded')}</p>
                <p className="text-xs text-[#65705F]">
                  {t('processing.noOutputsDesc')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-[#283128]">
                  <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-3 px-4">{t('stock.typeTh')}</th>
                      <th className="py-3 px-4">{t('stock.qualityTh')}</th>
                      <th className="py-3 px-4">{t('stock.sizeGradeTh')}</th>
                      <th className="py-3 px-4 text-right">{t('common.weight')} (KG)</th>
                      <th className="py-3 px-4 text-right">{t('common.bags')} (50kg)</th>
                      <th className="py-3 px-4">{t('processing.storageRoom')}</th>
                      <th className="py-3 px-4 text-center">{t('stock.traceabilityTab')}</th>
                      {!isCompleted && <th className="py-3 px-4 text-right">{t('common.actions')}</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60">
                    {run.outputs.map((out) => (
                      <tr key={out.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {out.outputType === 'HUSK' ? (
                            <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                              {t('processing.huskByProduct')}
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                              {t('processing.outputKernels')}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#283128]">{out.quality}</td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9]">
                            {out.sizeGrade}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-[#283128]">
                          {out.quantityKg.toLocaleString('en-IN')} {t('common.kg')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#65705F]">
                          {out.equivalentBags}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[#283128]">
                          {out.storageLocation.name}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {out.stockId ? (
                            <Link
                              href={`/stock/${out.stockId}/traceability`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F2] hover:bg-[#F3EFE3] text-[#3F6B3A] border border-[#DDD8C9] text-xs font-bold transition-colors shadow-2xs"
                            >
                              <GitMerge className="w-3 h-3" />
                              <span>{t('processing.traceLot')}</span>
                            </Link>
                          ) : (
                            <span className="text-xs text-[#65705F]">
                              {isCompleted ? t('processing.completedFilter') : t('processing.plannedFilter')}
                            </span>
                          )}
                        </td>
                        {!isCompleted && (
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleDeleteOutput(out.id)}
                              className="text-[#D93838] hover:text-[#B02020] p-1.5 rounded-lg hover:bg-[#FFF0F0] transition-colors cursor-pointer"
                              title={t('processing.deleteOutput')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Add Output Form */}
        <div>
          {!isCompleted ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="font-bold text-[#283128] text-base flex items-center gap-2 pb-3 border-b border-[#DDD8C9]/60">
                <Plus className="w-4 h-4 text-[#3F6B3A]" />
                {t('processing.addOutputGrade')}
              </h2>

              {addError && (
                <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0]">
                  {addError}
                </div>
              )}

              <form onSubmit={handleAddOutput} className="space-y-4">
                {/* Mill Ownership Husk Notice / Selector */}
                {run.millType === 'OWN_MILL' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                      {t('processing.outputTypeLabel')}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOutputType('KERNEL')
                          if (outputQuality === 'Groundnut Husk') setOutputQuality('')
                          if (outputGrade === 'By-Product') setOutputGrade('Grade A')
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          outputType === 'KERNEL'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#3F6B3A]'
                            : 'bg-white text-[#65705F] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                        }`}
                      >
                        {t('processing.groundnutKernels')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOutputType('HUSK')
                          if (!outputQuality) setOutputQuality('Groundnut Husk')
                          setOutputGrade('By-Product')
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          outputType === 'HUSK'
                            ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#8A5A32]'
                            : 'bg-white text-[#65705F] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                        }`}
                      >
                        {t('processing.outputHusk')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs text-[#65705F] leading-relaxed">
                    <strong className="text-[#283128] block mb-0.5">{t('processing.millRetainsHuskNotice')}</strong>
                    {t('processing.millRetainsHuskDesc', {
                      millType: run.millType === 'MONTHLY_RENTED_MILL' ? t('processing.facilityRentedMill') : t('processing.facilityExternalMill'),
                    })}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                    {outputType === 'HUSK' ? t('processing.huskQualityDescription') : t('processing.qualityDescription')}
                  </label>
                  <input
                    type="text"
                    name="quality"
                    required
                    value={outputQuality}
                    onChange={(e) => setOutputQuality(e.target.value)}
                    placeholder={
                      outputType === 'HUSK'
                        ? 'e.g. Groundnut Husk, Clean Shells'
                        : 'e.g. Premium Kernel, Bold Kernel, Split'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                    {outputType === 'HUSK' ? t('processing.gradeClassification') : t('processing.sizeGrade')}
                  </label>
                  <CustomSelect
                    name="sizeGrade"
                    value={outputGrade}
                    onChange={setOutputGrade}
                    options={
                      outputType === 'HUSK'
                        ? [
                            { value: 'By-Product', label: 'Standard By-Product' },
                            { value: 'Boiler Fuel', label: 'Boiler Fuel Grade' },
                            { value: 'Raw Husk', label: 'Raw Shells / Husk' },
                          ]
                        : [
                            { value: 'Grade A', label: 'Grade A (70/80 Count)', badge: '70/80', badgeColor: 'green' as const },
                            { value: 'Grade B', label: 'Grade B (80/90 Count)', badge: '80/90', badgeColor: 'gold' as const },
                            { value: 'Grade C', label: 'Grade C (Small / Split)', badge: 'SPLIT', badgeColor: 'stone' as const },
                          ]
                    }
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                    {t('processing.outputWeightKg')}
                  </label>
                  <input
                    type="number"
                    name="quantityKg"
                    step="0.001"
                    min="0.1"
                    required
                    value={outputKg}
                    onChange={(e) => setOutputKg(e.target.value)}
                    placeholder="e.g. 1450"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                  {derivedOutputBags > 0 && (
                    <div className="text-xs font-semibold text-[#3F6B3A] mt-1">
                      ≈ {derivedOutputBags} {t('common.bags')} (50kg ref)
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                    {t('processing.storageRoom')}
                  </label>
                  <CustomSelect
                    name="storageLocationId"
                    value={targetLocationId}
                    onChange={setTargetLocationId}
                    options={locations.map((loc) => ({
                      value: loc.id,
                      label: loc.name,
                    }))}
                    placeholder={t('processing.storageRoomPlaceholder')}
                  />
                </div>

                <button
                  type="submit"
                  disabled={addLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#3F6B3A] hover:bg-[#33562E] text-white font-bold text-sm shadow-xs disabled:opacity-50 transition-colors"
                >
                  {addLoading ? t('processing.addingOutput') : t('processing.addOutputGrade')}
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-[#3F6B3A] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                {t('processing.runReconciledClosed')}
              </div>
              <p className="text-xs text-[#65705F]">
                {t('processing.runClosedDesc')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
