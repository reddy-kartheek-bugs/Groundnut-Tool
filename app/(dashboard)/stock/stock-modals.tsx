'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRightLeft, Sliders, TrendingUp, X, AlertCircle, ExternalLink } from 'lucide-react'
import {
  recordStockMovementAction,
  adjustStockAction,
  recordMarketPriceAction,
} from '@/modules/inventory/actions'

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
  const [moveOpen, setMoveOpen] = useState(false)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [priceOpen, setPriceOpen] = useState(false)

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

  // Market price form state
  const [priceVariety, setPriceVariety] = useState(stocks[0]?.variety || '')
  const [priceQuality, setPriceQuality] = useState(stocks[0]?.quality || 'Grade A')
  const [priceSizeGrade, setPriceSizeGrade] = useState(stocks[0]?.sizeGrade || '')
  const [priceState, setPriceState] = useState<'RAW' | 'PROCESSED' | 'HUSK'>('PROCESSED')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0])
  const [priceNotes, setPriceNotes] = useState('')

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

  async function handlePriceSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const formData = new FormData(e.currentTarget)
    const res = await recordMarketPriceAction(null, formData)
    setLoading(false)
    if (res?.error) {
      setError(res.error)
    } else {
      setPriceOpen(false)
      setMinPrice('')
      setMaxPrice('')
      setPriceNotes('')
      setPriceSizeGrade('')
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
        Move Stock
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
          Adjust Stock (Admin)
        </button>
      )}

      {/* Enter Market Price Button (ADMIN ONLY) */}
      {isAdmin && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setError(null)
              setPriceOpen(true)
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#966B24] hover:bg-[#F5EAD2] font-semibold text-xs transition-colors shadow-2xs cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5 text-[#966B24]" />
            Update Market Price
          </button>
          <Link
            href="/stock/market-prices"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-[#DDD8C9] text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] font-semibold text-xs transition-colors shadow-2xs"
            title="Open Market Prices Manager (History & Filters)"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span className="hidden sm:inline">Prices Manager</span>
          </Link>
        </div>
      )}

      {/* MOVE STOCK MODAL */}
      {moveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-[#3F6B3A]" />
                <h3 className="text-base font-bold text-[#283128]">Move Inventory Between Rooms</h3>
              </div>
              <button
                onClick={() => setMoveOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1"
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
                  Source Stock Lot *
                </label>
                <select
                  name="stockId"
                  value={moveStockId}
                  onChange={(e) => setMoveStockId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                >
                  {stocks.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.status}] {s.variety} • {s.quality || 'Standard'} in {s.storageLocation.name} ({s.quantityKg.toLocaleString('en-IN')} kg avail)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Destination Storage Room *
                </label>
                <select
                  name="destinationLocationId"
                  value={moveDestId}
                  onChange={(e) => setMoveDestId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id} disabled={l.id === selectedMoveStock?.storageLocationId}>
                      {l.name} {l.id === selectedMoveStock?.storageLocationId ? '(Current Location)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Transfer Weight (KG) *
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
                  Transfer Reason / Reference
                </label>
                <input
                  type="text"
                  name="reason"
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                  placeholder="e.g. Reorganizing for drying, room cleaning"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setMoveOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#3F6B3A] hover:bg-[#33562E] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Moving...' : 'Confirm Movement'}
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
                <h3 className="text-base font-bold text-[#283128]">Admin Stock Adjustment</h3>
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
                  Target Stock Lot *
                </label>
                <select
                  name="stockId"
                  value={adjStockId}
                  onChange={(e) => setAdjStockId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                >
                  {stocks.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.status}] {s.variety} • {s.quality || 'Standard'} in {s.storageLocation.name} ({s.quantityKg.toLocaleString('en-IN')} kg current)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Adjustment Type *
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
                    Decrease Stock (Loss/Wastage)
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
                    Increase Stock (Found/Audit)
                  </button>
                </div>
                <input type="hidden" name="adjustmentType" value={adjType} />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Adjustment Weight (KG) *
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
                  Mandatory Audit Reason *
                </label>
                <textarea
                  name="reason"
                  required
                  rows={2}
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="e.g. Moisture evaporation loss post-storage, physical count reconciliation"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#C8943D] hover:bg-[#A8792C] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Adjusting...' : 'Record Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MARKET PRICE ENTRY MODAL (ADMIN ONLY) */}
      {priceOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#966B24]" />
                <h3 className="text-base font-bold text-[#283128]">Enter Market Price Range</h3>
              </div>
              <button
                onClick={() => setPriceOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#65705F]">
              Unsold inventory valuation uses these ADMIN-entered quality-specific price ranges. Historical records are preserved with their effective date.
            </p>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handlePriceSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Commodity State *
                  </label>
                  <select
                    name="stockState"
                    value={priceState}
                    onChange={(e) => setPriceState(e.target.value as 'RAW' | 'PROCESSED' | 'HUSK')}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  >
                    <option value="PROCESSED">Processed Kernels (50kg)</option>
                    <option value="RAW">Raw Pods (43kg)</option>
                    <option value="HUSK">Husk By-Product (50kg)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Effective Date *
                  </label>
                  <input
                    type="date"
                    name="effectiveDate"
                    required
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Variety Name *
                  </label>
                  <input
                    type="text"
                    name="variety"
                    required
                    value={priceVariety}
                    onChange={(e) => setPriceVariety(e.target.value)}
                    placeholder="e.g. TMV-2, G-2, Kadiri-6"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Quality Spec
                  </label>
                  <input
                    type="text"
                    name="quality"
                    value={priceQuality}
                    onChange={(e) => setPriceQuality(e.target.value)}
                    placeholder="e.g. Grade A, Bold, Kernels"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Size Grade (Optional)
                </label>
                <input
                  type="text"
                  name="sizeGrade"
                  value={priceSizeGrade}
                  onChange={(e) => setPriceSizeGrade(e.target.value)}
                  placeholder="e.g. Large, Medium, Small/Wrinkled, 50/60"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Min Price / Bag (₹) *
                  </label>
                  <input
                    type="number"
                    name="minPricePerBag"
                    step="1"
                    min="1"
                    required
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="e.g. 5200"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Max Price / Bag (₹) *
                  </label>
                  <input
                    type="number"
                    name="maxPricePerBag"
                    step="1"
                    min="1"
                    required
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="e.g. 5500"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Market Source / Notes (Optional)
                </label>
                <input
                  type="text"
                  name="notes"
                  value={priceNotes}
                  onChange={(e) => setPriceNotes(e.target.value)}
                  placeholder="e.g. Adoni Mandi closing rate, APMC quotes"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setPriceOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#966B24] hover:bg-[#7D571C] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Saving...' : 'Save Market Price'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
