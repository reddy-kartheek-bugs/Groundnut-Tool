'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Cog, Wheat, Factory, AlertCircle } from 'lucide-react'
import { createProcessingRunAction } from '@/modules/processing/actions'
import { calculateEquivalentBags } from '@/modules/inventory/rules'

type StockOption = {
  id: string
  variety: string
  quantityKg: number
  equivalentBags: number
  storageLocation: { name: string }
  sourcePurchase?: { purchaseNumber: string; supplier: { name: string } } | null
}

type ContactOption = {
  id: string
  name: string
  contactType: string
  location?: string | null
}

export function NewRunForm({
  rawStocks,
  contacts = [],
}: {
  rawStocks: StockOption[]
  contacts?: ContactOption[]
}) {
  const [selectedStockId, setSelectedStockId] = useState(rawStocks[0]?.id || '')
  const [inputKg, setInputKg] = useState<string>('')
  const [millType, setMillType] = useState<'OWN_MILL' | 'MONTHLY_RENTED_MILL' | 'EXTERNAL_MILL'>('OWN_MILL')
  const [externalMillContactId, setExternalMillContactId] = useState('')
  const [externalMillName, setExternalMillName] = useState('')
  const [ratePerBag, setRatePerBag] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const selectedStock = rawStocks.find((s) => s.id === selectedStockId)
  const numericKg = parseFloat(inputKg) || 0
  const derivedBags = calculateEquivalentBags(numericKg, 43)
  const numericRate = parseFloat(ratePerBag) || 0
  const calculatedCost = Math.round(derivedBags * numericRate * 100) / 100

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const res = await createProcessingRunAction(null, formData)

    setLoading(false)
    if (res?.error) {
      setError(res.error)
    } else if (res?.fieldErrors) {
      const firstErr = Object.values(res.fieldErrors)[0]?.[0]
      if (firstErr) setError(firstErr)
    }
  }

  if (rawStocks.length === 0) {
    return (
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-[#FAF4E6] text-[#C8943D] flex items-center justify-center mx-auto border border-[#E8D5AC]">
          <Wheat className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-[#283128]">No Raw Groundnut Stock Available</h2>
        <p className="text-sm text-[#65705F]">
          To start a processing run, you must first have raw groundnut pods in stock. Please record a purchase of raw groundnuts first.
        </p>
        <div className="pt-2">
          <Link
            href="/purchases/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3F6B3A] text-white font-semibold text-sm hover:bg-[#33562E] transition-colors shadow-xs"
          >
            Record Raw Purchase
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/processing"
          className="w-10 h-10 rounded-xl bg-white border border-[#DDD8C9] text-[#65705F] hover:text-[#283128] flex items-center justify-center transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-[#283128] tracking-tight">
            Start New Processing Run
          </h1>
          <p className="text-sm text-[#65705F]">
            Select raw pod lot, input weight, and milling facility details.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Main Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
        {/* Section 1: Source Raw Stock */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-[#DDD8C9]/60">
            <Wheat className="w-4 h-4 text-[#C8943D]" />
            1. Select Source Raw Stock Lot
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
              Available Raw Pod Lots *
            </label>
            <select
              name="sourceStockId"
              value={selectedStockId}
              onChange={(e) => setSelectedStockId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            >
              {rawStocks.map((stock) => (
                <option key={stock.id} value={stock.id}>
                  {stock.variety} — {stock.quantityKg.toLocaleString('en-IN')} kg ({stock.equivalentBags} bags) in {stock.storageLocation.name}
                  {stock.sourcePurchase ? ` [${stock.sourcePurchase.purchaseNumber}]` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedStock && (
            <div className="p-3.5 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-xs space-y-1">
              <div className="font-bold text-[#966B24]">
                Available Lot: {selectedStock.variety} in {selectedStock.storageLocation.name}
              </div>
              <div className="text-[#65705F]">
                Total Weight: <span className="font-bold text-[#283128]">{selectedStock.quantityKg.toLocaleString('en-IN')} kg</span> (approx {selectedStock.equivalentBags} bags @ 43kg)
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Input Weight */}
        <div className="space-y-4 pt-2">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-[#DDD8C9]/60">
            <Cog className="w-4 h-4 text-[#3F6B3A]" />
            2. Input Milling Quantity
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                Input Weight (KG) *
              </label>
              <input
                type="number"
                name="inputQuantityKg"
                step="0.001"
                min="0.1"
                max={selectedStock?.quantityKg || 999999}
                required
                value={inputKg}
                onChange={(e) => setInputKg(e.target.value)}
                placeholder="e.g. 2150"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#65705F] uppercase tracking-wider mb-1.5">
                Equivalent 43kg Bags (Derived)
              </label>
              <input
                type="text"
                readOnly
                value={derivedBags > 0 ? `${derivedBags} bags` : '0 bags'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-[#65705F] text-sm font-bold cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Mill Facility */}
        <div className="space-y-4 pt-2">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-[#DDD8C9]/60">
            <Factory className="w-4 h-4 text-[#3F6B3A]" />
            3. Milling Facility & Costing
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
              Mill Facility Type *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'OWN_MILL', label: 'Own Mill Facility', desc: 'In-house decorticator' },
                { id: 'MONTHLY_RENTED_MILL', label: 'Rented Mill', desc: 'Monthly leased mill' },
                { id: 'EXTERNAL_MILL', label: 'External Mill', desc: 'Per-bag fee charged' },
              ].map((option) => (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => setMillType(option.id as 'OWN_MILL' | 'MONTHLY_RENTED_MILL' | 'EXTERNAL_MILL')}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    millType === option.id
                      ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#283128] shadow-2xs'
                      : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
                  }`}
                >
                  <div className="font-bold text-xs text-[#283128]">{option.label}</div>
                  <div className="text-[11px] text-[#65705F] mt-0.5">{option.desc}</div>
                </button>
              ))}
            </div>
            <input type="hidden" name="millType" value={millType} />
          </div>

          {millType === 'EXTERNAL_MILL' && (
            <div className="p-4 rounded-2xl bg-[#FAF4E6] border border-[#E8D5AC] space-y-4 animate-in fade-in duration-150">
              <div className="space-y-4">
                {contacts.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                      Select Registered Mill Contact (Optional)
                    </label>
                    <select
                      name="externalMillContactId"
                      value={externalMillContactId}
                      onChange={(e) => {
                        const cid = e.target.value
                        setExternalMillContactId(cid)
                        const found = contacts.find((c) => c.id === cid)
                        if (found) {
                          setExternalMillName(found.name)
                        }
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    >
                      <option value="">Select registered contact (or enter custom mill below)...</option>
                      {contacts.filter((c) => c.contactType === 'EXTERNAL_MILL').length > 0 && (
                        <optgroup label="Registered External Mills">
                          {contacts
                            .filter((c) => c.contactType === 'EXTERNAL_MILL')
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name} (External Mill){c.location ? ` • ${c.location}` : ''}
                              </option>
                            ))}
                        </optgroup>
                      )}
                      <optgroup label="Other Contacts">
                        {contacts
                          .filter((c) => c.contactType !== 'EXTERNAL_MILL')
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.contactType}){c.location ? ` • ${c.location}` : ''}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                      External Mill Name *
                    </label>
                    <input
                      type="text"
                      name="externalMillName"
                      required={millType === 'EXTERNAL_MILL'}
                      value={externalMillName}
                      onChange={(e) => setExternalMillName(e.target.value)}
                      placeholder="e.g. Sri Lakshmi Decorticating Mill"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                  </div>

                <div>
                  <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                    Processing Rate Per Bag (₹)
                  </label>
                  <input
                    type="number"
                    name="processingRatePerBag"
                    step="0.01"
                    min="0"
                    value={ratePerBag}
                    onChange={(e) => setRatePerBag(e.target.value)}
                    placeholder="e.g. 25"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              {calculatedCost > 0 && (
                <div className="text-xs font-bold text-[#966B24]">
                  Estimated Milling Fee: ₹{calculatedCost.toLocaleString('en-IN')} ({derivedBags} bags @ ₹{numericRate}/bag)
                </div>
              )}
            </div>
          </div>
        )}
      </div>

        {/* Section 4: Date & Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
              Processing Date *
            </label>
            <input
              type="date"
              name="processingDate"
              required
              defaultValue={new Date().toISOString().split('T')[0]}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
              Status *
            </label>
            <select
              name="status"
              defaultValue="IN_PROGRESS"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            >
              <option value="IN_PROGRESS">IN PROGRESS (Milling actively taking place)</option>
              <option value="PLANNED">PLANNED (Scheduled run)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
            Notes / Batch Instructions (Optional)
          </label>
          <textarea
            name="notes"
            rows={2}
            placeholder="e.g. Standard 70/80 count kernel extraction, check moisture"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#DDD8C9]">
          <Link
            href="/processing"
            className="px-4 py-2.5 text-sm font-semibold text-[#65705F] hover:text-[#283128] rounded-xl hover:bg-[#F7F4EA]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 text-sm font-bold text-white bg-[#3F6B3A] hover:bg-[#33562E] rounded-xl shadow-xs disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating Run...' : 'Start Processing Run'}
          </button>
        </div>
      </div>
    </form>
  )
}
