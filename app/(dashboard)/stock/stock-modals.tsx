'use client'

import { useState } from 'react'
import { ArrowRightLeft, Sliders, X, AlertCircle } from 'lucide-react'
import {
  recordStockMovementAction,
  adjustStockAction,
} from '@/modules/inventory/actions'
import CustomSelect from '@/components/ui/custom-select'
import { useTranslation } from '@/lib/i18n/context'

interface StockItem {
  id: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: string
  quantityKg: number
  equivalentBags: number
  storageLocationId: string
  storageLocation: { name: string }
}

interface StorageLocationItem {
  id: string
  name: string
}

export function StockModals({
  stocks,
  locations,
  isAdmin,
}: {
  stocks: StockItem[]
  locations: StorageLocationItem[]
  isAdmin: boolean
}) {
  const { t } = useTranslation()
  const [moveOpen, setMoveOpen] = useState(false)
  const [adjustOpen, setAdjustOpen] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Move stock form state
  const [moveStockId, setMoveStockId] = useState(stocks[0]?.id || '')
  const [moveDestId, setMoveDestId] = useState(
    locations.find((l) => l.id !== stocks[0]?.storageLocationId)?.id || locations[0]?.id || ''
  )
  const [moveKg, setMoveKg] = useState('')
  const [moveReason, setMoveReason] = useState('')

  // Adjust stock form state
  const [adjStockId, setAdjStockId] = useState(stocks[0]?.id || '')
  const [adjType, setAdjType] = useState<'INCREASE' | 'DECREASE'>('DECREASE')
  const [adjKg, setAdjKg] = useState('')
  const [adjReason, setAdjReason] = useState('')

  const selectedMoveStock = stocks.find((s) => s.id === moveStockId)
  const selectedAdjStock = stocks.find((s) => s.id === adjStockId)

  async function handleMoveSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const formData = new FormData(e.currentTarget)
    const res = await recordStockMovementAction(null, formData)
    setLoading(false)
    if (res?.error) {
      setError(res.error)
    } else {
      setMoveOpen(false)
      setMoveKg('')
      setMoveReason('')
    }
  }

  async function handleAdjustSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const formData = new FormData(e.currentTarget)
    const res = await adjustStockAction(null, formData)
    setLoading(false)
    if (res?.error) {
      setError(res.error)
    } else {
      setAdjustOpen(false)
      setAdjKg('')
      setAdjReason('')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Move Stock Button */}
      <button
        type="button"
        onClick={() => {
          setError(null)
          setMoveOpen(true)
        }}
        disabled={stocks.length === 0}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA] font-semibold text-xs transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
      >
        <ArrowRightLeft className="w-3.5 h-3.5 text-[#3F6B3A]" />
        {t('stock.moveStock')}
      </button>

      {/* Adjust Stock Button (ADMIN ONLY) */}
      {isAdmin && (
        <button
          type="button"
          onClick={() => {
            setError(null)
            setAdjustOpen(true)
          }}
          disabled={stocks.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA] font-semibold text-xs transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-[#C8943D]" />
          {t('stock.adjustStock')}
        </button>
      )}

      {/* MOVE STOCK MODAL */}
      {moveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-[#3F6B3A]" />
                <h3 className="text-base font-bold text-[#283128]">{t('stock.moveInventoryBetweenRooms')}</h3>
              </div>
              <button
                onClick={() => setMoveOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleMoveSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.sourceStockLot')}
                </label>
                <CustomSelect
                  name="stockId"
                  value={moveStockId}
                  onChange={setMoveStockId}
                  required
                  size="sm"
                  options={stocks.map((s) => ({
                    id: s.id,
                    label: `${s.variety} • ${s.quality || 'Standard'}`,
                    subtitle: `${s.storageLocation.name} (${s.quantityKg.toLocaleString('en-IN')} kg ${t('stock.avail')})`,
                    badge: s.status,
                    badgeColor: s.status === 'RAW' ? 'green' : 'gold',
                  }))}
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.destinationStorageRoom')}
                </label>
                <CustomSelect
                  name="destinationLocationId"
                  value={moveDestId}
                  onChange={setMoveDestId}
                  required
                  size="sm"
                  options={locations
                    .filter((l) => l.id !== selectedMoveStock?.storageLocationId)
                    .map((l) => ({
                      id: l.id,
                      label: l.name,
                    }))}
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.transferWeightKg')}
                </label>
                <input
                  type="number"
                  name="quantityKg"
                  step="0.001"
                  min="0.1"
                  max={selectedMoveStock?.quantityKg || 999999}
                  required
                  value={moveKg}
                  onChange={(e) => setMoveKg(e.target.value)}
                  placeholder={`Max: ${selectedMoveStock?.quantityKg || 0} kg`}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.transferReasonReference')}
                </label>
                <input
                  type="text"
                  name="reason"
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                  placeholder={t('stock.transferReasonPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setMoveOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#3F6B3A] hover:bg-[#33562E] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? t('stock.moving') : t('stock.confirmMovement')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADJUST STOCK MODAL (ADMIN ONLY) */}
      {adjustOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-[#C8943D]" />
                <h3 className="text-base font-bold text-[#283128]">{t('stock.adminStockAdjustment')}</h3>
              </div>
              <button
                onClick={() => setAdjustOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.targetStockLot')}
                </label>
                <CustomSelect
                  name="stockId"
                  value={adjStockId}
                  onChange={setAdjStockId}
                  required
                  size="sm"
                  options={stocks.map((s) => ({
                    id: s.id,
                    label: `${s.variety} • ${s.quality || 'Standard'}`,
                    subtitle: `${s.storageLocation.name} (${s.quantityKg.toLocaleString('en-IN')} kg ${t('stock.current')})`,
                    badge: s.status,
                    badgeColor: s.status === 'RAW' ? 'green' : 'gold',
                  }))}
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.adjustmentType')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjType('DECREASE')}
                    className={`p-2.5 rounded-xl border font-bold text-center transition-all cursor-pointer ${
                      adjType === 'DECREASE'
                        ? 'border-[#B94A4A] bg-[#FFF0F0] text-[#B94A4A]'
                        : 'border-[#DDD8C9] bg-white text-[#65705F]'
                    }`}
                  >
                    {t('stock.decreaseStock')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjType('INCREASE')}
                    className={`p-2.5 rounded-xl border font-bold text-center transition-all cursor-pointer ${
                      adjType === 'INCREASE'
                        ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#3F6B3A]'
                        : 'border-[#DDD8C9] bg-white text-[#65705F]'
                    }`}
                  >
                    {t('stock.increaseStock')}
                  </button>
                </div>
                <input type="hidden" name="adjustmentType" value={adjType} />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.adjustmentWeightKg')}
                </label>
                <input
                  type="number"
                  name="quantityKg"
                  step="0.001"
                  min="0.1"
                  max={adjType === 'DECREASE' ? selectedAdjStock?.quantityKg || 999999 : undefined}
                  required
                  value={adjKg}
                  onChange={(e) => setAdjKg(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('stock.mandatoryAuditReason')}
                </label>
                <textarea
                  name="reason"
                  required
                  rows={2}
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder={t('stock.auditReasonPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#C8943D] hover:bg-[#A8792C] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? t('stock.adjusting') : t('stock.recordAdjustment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
