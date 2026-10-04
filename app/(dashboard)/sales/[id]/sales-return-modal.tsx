'use client'

import { useState } from 'react'
import { Undo2, X, AlertCircle } from 'lucide-react'
import { recordSalesReturnAction } from '@/modules/sales/actions'
import { useTranslation } from '@/lib/i18n/context'

interface SaleItem {
  id: string
  variety: string
  quality: string | null
  sizeGrade: string
  stockState?: 'RAW' | 'PROCESSED'
  quantityKg: number
  equivalentBags: number
  referenceBagWeightKg?: number | null
  ratePerBag: number
  amount?: number
}

interface StorageLocation {
  id: string
  name: string
}

export function SalesReturnModal({
  saleId,
  items,
  storageLocations,
}: {
  saleId: string
  items: SaleItem[]
  storageLocations: StorageLocation[]
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedItemId, setSelectedItemId] = useState(items[0]?.id || '')
  const selectedItem = items.find((it) => it.id === selectedItemId)

  const [destinationLocationId, setDestinationLocationId] = useState(storageLocations[0]?.id || '')
  const [variety, setVariety] = useState(selectedItem?.variety || '')
  const [quality, setQuality] = useState(selectedItem?.quality || 'Standard')
  const [sizeGrade, setSizeGrade] = useState(selectedItem?.sizeGrade || 'Grade A')
  const [quantityKg, setQuantityKg] = useState('')
  const [reason, setReason] = useState('')

  const refWeight = Number(selectedItem?.referenceBagWeightKg) || (selectedItem?.stockState === 'RAW' ? 43 : 50)
  const numericKg = parseFloat(quantityKg) || 0
  const estBags = refWeight > 0 && numericKg > 0 ? Math.round((numericKg / refWeight) * 10000) / 10000 : 0
  const estDeduction = Math.round(estBags * (selectedItem?.ratePerBag || 0) * 100) / 100

  function handleItemChange(itemId: string) {
    setSelectedItemId(itemId)
    const it = items.find((i) => i.id === itemId)
    if (it) {
      setVariety(it.variety)
      setQuality(it.quality || 'Standard')
      setSizeGrade(it.sizeGrade)
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const res = await recordSalesReturnAction(null, formData)

    setLoading(false)
    if (res?.error) {
      setError(res.error)
    } else {
      setOpen(false)
      setQuantityKg('')
      setReason('')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDD8C9] text-xs font-bold text-[#966B24] hover:bg-[#FAF4E6] transition-colors shadow-2xs cursor-pointer"
      >
        <Undo2 className="w-4 h-4 text-[#966B24]" />
        <span>{t('sales.returnStockAdmin')}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Undo2 className="w-5 h-5 text-[#966B24]" />
                <h3 className="text-base font-bold text-[#283128]">{t('sales.recordSalesReturn')}</h3>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#65705F]">
              {t('sales.salesReturnRuleNotice')}
            </p>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <input type="hidden" name="saleId" value={saleId} />

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('sales.soldItemToReturn')}
                </label>
                <select
                  name="saleItemId"
                  value={selectedItemId}
                  onChange={(e) => handleItemChange(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      [{it.stockState === 'RAW' ? t('sales.rawPods') : 'PROCESSED'}] {it.variety} • {it.quality} ({it.sizeGrade}) — {it.quantityKg.toLocaleString('en-IN')} kg @ ₹{it.ratePerBag.toLocaleString('en-IN')}/bag
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('sales.destinationGodownSelection')}
                </label>
                <select
                  name="destinationLocationId"
                  value={destinationLocationId}
                  onChange={(e) => setDestinationLocationId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                >
                  {storageLocations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {t('sales.variety')}
                  </label>
                  <input
                    type="text"
                    name="variety"
                    required
                    value={variety}
                    onChange={(e) => setVariety(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {t('sales.qualityClass')}
                  </label>
                  <input
                    type="text"
                    name="quality"
                    required
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {t('sales.gradeClass')}
                  </label>
                  <input
                    type="text"
                    name="sizeGrade"
                    required
                    value={sizeGrade}
                    onChange={(e) => setSizeGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('sales.returnedWeightKg')}
                </label>
                <input
                  type="number"
                  name="quantityKg"
                  step="0.001"
                  min="0.1"
                  max={selectedItem?.quantityKg || undefined}
                  required
                  value={quantityKg}
                  onChange={(e) => setQuantityKg(e.target.value)}
                  placeholder={`Max: ${selectedItem?.quantityKg || 0} kg`}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold"
                />
              </div>

              {/* Live Money Deduction Preview */}
              {numericKg > 0 && selectedItem && (
                <div className="p-3.5 rounded-xl bg-[#FAF4E6] border border-[#DDD8C9] space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A5A32]">
                    {t('sales.financialDeductionPreview')}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white border border-[#DDD8C9]">
                      <div className="text-[10px] text-[#65705F] uppercase">{t('sales.referenceRate')}</div>
                      <div className="text-xs font-bold text-[#283128]">
                        ₹{selectedItem.ratePerBag.toLocaleString('en-IN')}/bag
                      </div>
                      <div className="text-[9px] text-[#65705F]">({refWeight} kg/bag)</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#DDD8C9]">
                      <div className="text-[10px] text-[#65705F] uppercase">{t('sales.returnedBags')}</div>
                      <div className="text-xs font-bold text-[#8A5A32]">
                        {estBags.toFixed(2)} {t('common.bags')}
                      </div>
                      <div className="text-[9px] text-[#65705F]">{numericKg.toLocaleString('en-IN')} kg</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#FFF0F0] border border-[#FAD0D0]">
                      <div className="text-[10px] text-[#D93838] uppercase font-semibold">{t('sales.moneyDeducted')}</div>
                      <div className="text-xs font-black text-[#D93838]">
                        -₹{estDeduction.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[9px] text-[#D93838]">{t('sales.fromBillAndBalance')}</div>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('sales.reasonForReturnAudit')}
                </label>
                <textarea
                  name="reason"
                  required
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t('sales.reasonPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#966B24] hover:bg-[#7D571C] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? t('sales.processingBtn') : t('sales.confirmReturn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
