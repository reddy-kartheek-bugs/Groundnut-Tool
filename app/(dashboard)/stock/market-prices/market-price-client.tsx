'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  TrendingUp,
  Plus,
  Edit3,
  Calendar,
  Layers,
  Wheat,
  Warehouse,
  AlertCircle,
  CheckCircle2,
  History,
  X,
  ArrowLeft,
  Search,
} from 'lucide-react'
import type {
  MarketPriceItem,
  InventoryValuationSummary,
} from '@/modules/inventory/valuation'
import {
  recordMarketPriceAction,
  updateMarketPriceAction,
  deleteMarketPriceAction,
} from '@/modules/inventory/actions'
import CustomSelect from '@/components/ui/custom-select'
import { SettingsSubnav } from '@/components/settings-subnav'

interface MarketPriceClientProps {
  currentPrices: MarketPriceItem[]
  historyPrices: MarketPriceItem[]
  valuation: InventoryValuationSummary
  activeVarieties: string[]
  isTelugu: boolean
}

export function MarketPriceClient({
  currentPrices,
  historyPrices,
  valuation,
  activeVarieties,
  isTelugu,
}: MarketPriceClientProps) {
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MarketPriceItem | null>(null)

  // Filters state for history
  const [filterState, setFilterState] = useState<string>('ALL')
  const [filterVariety, setFilterVariety] = useState<string>('')
  const [filterQuality, setFilterQuality] = useState<string>('')
  const [filterSize, setFilterSize] = useState<string>('')
  const [filterSearch, setFilterSearch] = useState<string>('')
  const [filterStartDate, setFilterStartDate] = useState<string>('')
  const [filterEndDate, setFilterEndDate] = useState<string>('')

  // Form states for Add Modal
  const [formState, setFormState] = useState<'RAW' | 'PROCESSED' | 'HUSK'>('PROCESSED')
  const [formVariety, setFormVariety] = useState<string>(activeVarieties[0] || 'TMV-2')
  const [formQuality, setFormQuality] = useState<string>('Grade A')
  const [formSizeGrade, setFormSizeGrade] = useState<string>('')
  const [formMinPrice, setFormMinPrice] = useState<string>('')
  const [formMaxPrice, setFormMaxPrice] = useState<string>('')
  const [formEffectiveDate, setFormEffectiveDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  )
  const [formNotes, setFormNotes] = useState<string>('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  function openAddModal(prefill?: Partial<MarketPriceItem>) {
    setError(null)
    setSuccessMessage(null)
    if (prefill) {
      setFormState(prefill.stockState || 'PROCESSED')
      setFormVariety(prefill.variety || activeVarieties[0] || '')
      setFormQuality(prefill.quality || '')
      setFormSizeGrade(prefill.sizeGrade || '')
      setFormMinPrice(prefill.minPricePerBag ? String(prefill.minPricePerBag) : '')
      setFormMaxPrice(prefill.maxPricePerBag ? String(prefill.maxPricePerBag) : '')
      setFormNotes(prefill.notes || '')
    } else {
      setFormState('PROCESSED')
      setFormVariety(activeVarieties[0] || 'TMV-2')
      setFormQuality('Grade A')
      setFormSizeGrade('')
      setFormMinPrice('')
      setFormMaxPrice('')
      setFormNotes('')
    }
    setFormEffectiveDate(new Date().toISOString().split('T')[0])
    setAddModalOpen(true)
  }

  function openEditModal(item: MarketPriceItem) {
    setError(null)
    setSuccessMessage(null)
    setEditingItem(item)
    setFormState(item.stockState)
    setFormVariety(item.variety)
    setFormQuality(item.quality || '')
    setFormSizeGrade(item.sizeGrade || '')
    setFormMinPrice(String(item.minPricePerBag))
    setFormMaxPrice(String(item.maxPricePerBag))
    setFormEffectiveDate(new Date(item.effectiveDate).toISOString().split('T')[0])
    setFormNotes(item.notes || '')
    setEditModalOpen(true)
  }

  async function handleAddSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const res = await recordMarketPriceAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
    } else {
      setAddModalOpen(false)
      setSuccessMessage(
        isTelugu
          ? 'కొత్త మార్కెట్ ధర విజయవంతంగా నమోదు చేయబడింది!'
          : 'New market price record saved successfully!'
      )
    }
  }

  async function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const res = await updateMarketPriceAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
    } else {
      setEditModalOpen(false)
      setEditingItem(null)
      setSuccessMessage(
        isTelugu
          ? 'మార్కెట్ ధర రికార్డు విజయవంతంగా సవరించబడింది!'
          : 'Market price record updated successfully!'
      )
    }
  }

  async function handleDelete(id: string) {
    if (
      !confirm(
        isTelugu
          ? 'ఈ మార్కెట్ ధర రికార్డును తొలగించాలనుకుంటున్నారా?'
          : 'Are you sure you want to delete this market price record?'
      )
    ) {
      return
    }

    setLoading(true)
    const formData = new FormData()
    formData.append('id', id)
    const res = await deleteMarketPriceAction(null, formData)
    setLoading(false)

    if (res?.error) {
      alert(res.error)
    }
  }

  // Filter history records client-side for immediate responsive experience
  const filteredHistory = historyPrices.filter((p) => {
    if (filterState !== 'ALL' && p.stockState !== filterState) return false
    if (
      filterVariety.trim() &&
      !p.variety.toLowerCase().includes(filterVariety.trim().toLowerCase())
    )
      return false
    if (
      filterQuality.trim() &&
      !(p.quality || '').toLowerCase().includes(filterQuality.trim().toLowerCase())
    )
      return false
    if (
      filterSize.trim() &&
      !(p.sizeGrade || '').toLowerCase().includes(filterSize.trim().toLowerCase())
    )
      return false
    if (filterSearch.trim()) {
      const q = filterSearch.trim().toLowerCase()
      const match =
        p.variety.toLowerCase().includes(q) ||
        (p.quality || '').toLowerCase().includes(q) ||
        (p.sizeGrade || '').toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q) ||
        (p.userName || '').toLowerCase().includes(q)
      if (!match) return false
    }
    if (filterStartDate) {
      if (new Date(p.effectiveDate) < new Date(filterStartDate)) return false
    }
    if (filterEndDate) {
      const end = new Date(filterEndDate)
      end.setHours(23, 59, 59, 999)
      if (new Date(p.effectiveDate) > end) return false
    }
    return true
  })

  function clearFilters() {
    setFilterState('ALL')
    setFilterVariety('')
    setFilterQuality('')
    setFilterSize('')
    setFilterSearch('')
    setFilterStartDate('')
    setFilterEndDate('')
  }

  const hasActiveFilters =
    filterState !== 'ALL' ||
    filterVariety !== '' ||
    filterQuality !== '' ||
    filterSize !== '' ||
    filterSearch !== '' ||
    filterStartDate !== '' ||
    filterEndDate !== ''

  return (
    <div className="space-y-6">
      <SettingsSubnav />

      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link
              href="/stock"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#65705F] hover:text-[#283128] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isTelugu ? 'స్టాక్ ఇన్వెంటరీకి వెనుకకు' : 'Back to Stock Inventory'}</span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#966B24] bg-[#FAF4E6] px-2.5 py-1 rounded-md border border-[#E8D5AC]">
              {isTelugu ? 'ధరల పరిధి నిర్వహణ' : 'Valuation & Price Ranges'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#283128] tracking-tight mt-1">
            {isTelugu ? 'మార్కెట్ ధరల నిర్వహణ' : 'Market Price Management'}
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F] mt-0.5 max-w-2xl">
            {isTelugu
              ? 'అమ్మని సరుకు అంచనా విలువ కోసం కనీస మరియు గరిష్ట మార్కెట్ ధర పరిధులను నిర్వహించండి. చారిత్రక రికార్డులు సంరక్షించబడతాయి.'
              : 'Maintain quality- and size-specific market price ranges (₹ Min – ₹ Max) for unsold inventory valuation. Historical records are preserved with effective dates.'}
          </p>
        </div>

        {/* Action Button: Add Market Price */}
        <div>
          <button
            type="button"
            onClick={() => openAddModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isTelugu ? 'కొత్త మార్కెట్ ధరను జోడించండి' : 'Add Market Price'}</span>
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successMessage && (
        <div className="p-3.5 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-between text-xs font-semibold text-[#3F6B3A]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-[#65705F] hover:text-[#283128]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Price Ranges Count */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {isTelugu ? 'చురుకైన ధరల కేటగిరీలు' : 'Active Price Records'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#966B24] flex items-center justify-center border border-[#E8D5AC]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#283128]">{currentPrices.length}</div>
          <p className="text-[11px] text-[#65705F]">
            {isTelugu
              ? 'ప్రస్తుతం అమల్లో ఉన్న విశిష్ట ధరల కలయికలు'
              : 'Distinct active price combinations'}
          </p>
        </div>

        {/* Total Unsold Estimated Valuation */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-2 lg:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {isTelugu
                ? 'అమ్మని స్టాక్ మొత్తం అంచనా మార్కెట్ విలువ'
                : 'Total Unsold Stock Estimated Market Value'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center border border-[#C6DCC3]">
              <Warehouse className="w-4 h-4" />
            </div>
          </div>
          {valuation.totalMaxValuation > 0 ? (
            <div>
              <div className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
                ₹{valuation.totalMinValuation.toLocaleString('en-IN')} – ₹
                {valuation.totalMaxValuation.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-[#65705F] mt-1">
                {isTelugu
                  ? `${valuation.valuedBags.toLocaleString('en-IN')} బస్తాలకు మార్కెట్ ధర పరిధి లెక్కించబడింది`
                  : `Covering ${valuation.valuedBags.toLocaleString('en-IN')} bags of unsold inventory in godowns`}
              </p>
            </div>
          ) : (
            <div>
              <div className="text-base font-bold text-[#65705F]">
                {isTelugu ? 'మార్కెట్ ధరలు నమోదు కాలేదు' : 'Market prices pending'}
              </div>
              <p className="text-[11px] text-[#966B24] mt-1">
                {isTelugu
                  ? 'స్టాక్ విలువను చూడడానికి ధరను నమోదు చేయండి'
                  : 'Add market prices to value current unsold stock'}
              </p>
            </div>
          )}
        </div>

        {/* Unvalued Stock Warning / Status */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {isTelugu ? 'ధర కవరేజ్ స్థితి' : 'Valuation Coverage'}
            </span>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                valuation.unvaluedLotsCount > 0
                  ? 'bg-[#FFF0F0] text-[#D93838] border-[#FAD0D0]'
                  : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
              }`}
            >
              {valuation.unvaluedLotsCount > 0 ? (
                <AlertCircle className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>
          </div>
          <div className="text-2xl font-black text-[#283128]">
            {valuation.unvaluedLotsCount > 0 ? (
              <span className="text-[#D93838]">
                {valuation.unvaluedLotsCount}{' '}
                <span className="text-xs font-bold text-[#65705F]">
                  {isTelugu ? 'లాట్లు' : 'lots pending'}
                </span>
              </span>
            ) : (
              <span className="text-[#3F6B3A]">100%</span>
            )}
          </div>
          <p className="text-[11px] text-[#65705F]">
            {valuation.unvaluedLotsCount > 0
              ? isTelugu
                ? `${valuation.unvaluedLotsCount} స్టాక్ లాట్లకు సరిపోయే మార్కెట్ ధర లేదు`
                : `${valuation.unvaluedLotsCount} active lots have no matching market rate`
              : isTelugu
                ? 'అన్ని స్టాక్ లాట్లకు మార్కెట్ ధర సరిపోయింది'
                : 'All active lots have matching market rates'}
          </p>
        </div>
      </div>

      {/* Informational Guidance Notice (Confirmed Business Rule) */}
      <div className="p-3.5 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-xs text-[#8A5A32] flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#966B24]" />
        <div className="space-y-0.5">
          <p className="font-bold text-[#283128]">
            {isTelugu
              ? 'ముఖ్యమైన వ్యాపార నియమం: మార్కెట్ విలువ vs వాస్తవ అమ్మకపు రాబడి'
              : 'Business Rule: Market Valuation vs. Actual Realized Sales'}
          </p>
          <p className="text-[#65705F] leading-relaxed">
            {isTelugu
              ? 'అమ్మని సరుకు కోసం మార్కెట్ ధర కేవలం సమాచార సూచిక మాత్రమే. ఇది వాస్తవ అమ్మకపు ధరను మార్చదు మరియు లాభంగా పరిగణించబడదు. మార్కెట్ మారినప్పుడు పాత రికార్డును ఓవర్‌రైట్ చేయకుండా కొత్త తేదీతో రికార్డును సృష్టించండి.'
              : 'Market prices represent an informational reference range for valuing unsold stock. Market valuation is strictly separated from realized revenue, purchase price, customer receivables, and cash profit. When market rates change, add a new dated record to preserve full audit history.'}
          </p>
        </div>
      </div>

      {/* Tabs Switcher: Current Prices vs History */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="flex border-b border-[#DDD8C9] bg-[#F7F4EA] px-4 pt-2 gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('current')}
            className={`px-4 py-2.5 font-bold text-xs sm:text-sm border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'current'
                ? 'border-[#3F6B3A] text-[#3F6B3A] bg-[#FFFDF7] rounded-t-xl'
                : 'border-transparent text-[#65705F] hover:text-[#283128]'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>
              {isTelugu ? 'ప్రస్తుత చురుకైన ధరలు' : 'Current Active Prices'} (
              {currentPrices.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2.5 font-bold text-xs sm:text-sm border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'history'
                ? 'border-[#3F6B3A] text-[#3F6B3A] bg-[#FFFDF7] rounded-t-xl'
                : 'border-transparent text-[#65705F] hover:text-[#283128]'
            }`}
          >
            <History className="w-4 h-4" />
            <span>
              {isTelugu ? 'ధరల చరిత్ర & ఆడిట్ లాగ్' : 'Price History & Audit Log'} (
              {historyPrices.length})
            </span>
          </button>
        </div>

        {/* TAB 1: CURRENT ACTIVE PRICES */}
        {activeTab === 'current' && (
          <div>
            {currentPrices.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-3">
                <TrendingUp className="w-10 h-10 mx-auto text-[#DDD8C9]" />
                <p className="text-sm font-bold text-[#283128]">
                  {isTelugu ? 'మార్కెట్ ధరలు ఇంకా నమోదు కాలేదు' : 'No market prices recorded yet'}
                </p>
                <p className="text-xs max-w-md mx-auto">
                  {isTelugu
                    ? 'అమ్మని సరుకును విలువ కట్టడానికి పైన ఉన్న "కొత్త మార్కెట్ ధరను జోడించండి" బటన్‌ను క్లిక్ చేయండి.'
                    : 'Click "Add Market Price" above to set current market price ranges for raw pods, processed kernels, or husk.'}
                </p>
                <button
                  type="button"
                  onClick={() => openAddModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isTelugu ? 'ధర నమోదు చేయండి' : 'Record First Price'}</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#283128]">
                  <thead className="bg-[#FAF4E6] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-3 px-4">{isTelugu ? 'సరుకు' : 'Commodity'}</th>
                      <th className="py-3 px-4">{isTelugu ? 'రకం' : 'Variety'}</th>
                      <th className="py-3 px-4">{isTelugu ? 'నాణ్యత / గ్రేడ్' : 'Quality Spec'}</th>
                      <th className="py-3 px-4">{isTelugu ? 'సైజు గ్రేడ్' : 'Size Grade'}</th>
                      <th className="py-3 px-4 text-right">
                        {isTelugu ? 'ధర పరిధి / బస్తా (రూ.)' : 'Price Range / Bag (₹)'}
                      </th>
                      <th className="py-3 px-4 text-right">
                        {isTelugu ? 'సమాన ధర / KG' : 'Equiv / KG'}
                      </th>
                      <th className="py-3 px-4">{isTelugu ? 'అమలు తేదీ' : 'Effective Date'}</th>
                      <th className="py-3 px-4">{isTelugu ? 'నోట్స్ / మూలం' : 'Source / Notes'}</th>
                      <th className="py-3 px-4 text-right">{isTelugu ? 'చర్యలు' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60">
                    {currentPrices.map((p) => {
                      const refWeight = p.stockState === 'RAW' ? 43 : 50
                      const minKg = Math.round((p.minPricePerBag / refWeight) * 100) / 100
                      const maxKg = Math.round((p.maxPricePerBag / refWeight) * 100) / 100

                      return (
                        <tr key={p.id} className="hover:bg-[#FAF4E6]/30 transition-colors">
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                                p.stockState === 'RAW'
                                  ? 'bg-[#FAF4E6] text-[#966B24] border-[#E8D5AC]'
                                  : p.stockState === 'HUSK'
                                    ? 'bg-[#F2EDE4] text-[#8A5A32] border-[#D6C7B2]'
                                    : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                              }`}
                            >
                              {p.stockState === 'RAW' ? (
                                <Wheat className="w-3 h-3" />
                              ) : p.stockState === 'HUSK' ? (
                                <Layers className="w-3 h-3" />
                              ) : (
                                <Warehouse className="w-3 h-3" />
                              )}
                              <span>
                                {p.stockState === 'RAW'
                                  ? 'RAW (43kg)'
                                  : p.stockState === 'HUSK'
                                    ? 'HUSK (50kg)'
                                    : 'PROCESSED (50kg)'}
                              </span>
                            </span>
                          </td>

                          <td className="py-3 px-4 font-bold text-[#283128]">{p.variety}</td>

                          <td className="py-3 px-4 text-[#283128]">
                            {p.quality ? (
                              <span className="font-semibold">{p.quality}</span>
                            ) : (
                              <span className="text-[#65705F] italic">
                                {isTelugu ? 'సాధారణ' : 'General / Standard'}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-[#283128]">
                            {p.sizeGrade ? (
                              <span className="font-medium text-[#283128]">{p.sizeGrade}</span>
                            ) : (
                              <span className="text-[#65705F] italic">
                                {isTelugu ? 'అన్ని సైజులు' : 'Any Size'}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right font-black text-[#283128]">
                            ₹{p.minPricePerBag.toLocaleString('en-IN')} – ₹
                            {p.maxPricePerBag.toLocaleString('en-IN')}
                          </td>

                          <td className="py-3 px-4 text-right font-medium text-[#65705F]">
                            ₹{minKg} – ₹{maxKg}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap text-[#65705F]">
                            <span className="font-semibold text-[#283128] block">
                              {new Date(p.effectiveDate).toLocaleDateString(
                                isTelugu ? 'te-IN' : 'en-IN',
                                {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                }
                              )}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-[#65705F] max-w-[180px] truncate">
                            {p.notes || <span className="text-gray-400 italic">—</span>}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Quick Update New Rate Button */}
                              <button
                                type="button"
                                onClick={() => openAddModal(p)}
                                title={
                                  isTelugu
                                    ? 'కొత్త తేదీతో రేటును నవీకరించండి'
                                    : 'Update with new dated rate'
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#FAF4E6] hover:bg-[#F2E8D0] text-[#966B24] border border-[#E8D5AC] text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                {isTelugu ? 'కొత్త రేటు' : 'New Rate'}
                              </button>

                              {/* Edit / Correct Mistake Button */}
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                title={isTelugu ? 'రికార్డును సవరించండి' : 'Edit / Correct entry'}
                                className="p-1 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PRICE HISTORY & AUDIT LOG */}
        {activeTab === 'history' && (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Filter Bar */}
            <div className="p-4 rounded-xl bg-[#FAF8F2] border border-[#DDD8C9] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-[#3F6B3A]" />
                  <span>{isTelugu ? 'ధరల చరిత్ర ఫిల్టర్లు' : 'Filter Price History'}</span>
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-bold text-[#B94A4A] hover:underline cursor-pointer"
                  >
                    {isTelugu ? 'ఫిల్టర్లు క్లియర్ చేయండి' : 'Clear Filters'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
                {/* Commodity State */}
                <div>
                  <label className="block text-[10px] font-bold text-[#65705F] uppercase mb-1">
                    {isTelugu ? 'సరుకు' : 'Commodity'}
                  </label>
                  <CustomSelect
                    value={filterState}
                    onChange={setFilterState}
                    size="sm"
                    searchable={false}
                    options={[
                      { id: 'ALL', label: isTelugu ? 'అన్ని సరుకులు' : 'All Commodities' },
                      {
                        id: 'PROCESSED',
                        label: isTelugu ? 'పప్పు (PROCESSED)' : 'Processed Kernels',
                        badge: '50kg',
                        badgeColor: 'gold',
                      },
                      {
                        id: 'RAW',
                        label: isTelugu ? 'ముడి కాయలు (RAW)' : 'Raw Pods',
                        badge: '43kg',
                        badgeColor: 'green',
                      },
                      {
                        id: 'HUSK',
                        label: isTelugu ? 'పొట్టు (HUSK)' : 'Husk',
                        badge: 'By-Product',
                        badgeColor: 'stone',
                      },
                    ]}
                  />
                </div>

                {/* Variety Search */}
                <div>
                  <label className="block text-[10px] font-bold text-[#65705F] uppercase mb-1">
                    {isTelugu ? 'రకం' : 'Variety'}
                  </label>
                  <input
                    type="text"
                    value={filterVariety}
                    onChange={(e) => setFilterVariety(e.target.value)}
                    placeholder="e.g. TMV-2, G-2"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>

                {/* Quality */}
                <div>
                  <label className="block text-[10px] font-bold text-[#65705F] uppercase mb-1">
                    {isTelugu ? 'నాణ్యత' : 'Quality'}
                  </label>
                  <input
                    type="text"
                    value={filterQuality}
                    onChange={(e) => setFilterQuality(e.target.value)}
                    placeholder="e.g. Grade A"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>

                {/* Size Grade */}
                <div>
                  <label className="block text-[10px] font-bold text-[#65705F] uppercase mb-1">
                    {isTelugu ? 'సైజు గ్రేడ్' : 'Size Grade'}
                  </label>
                  <input
                    type="text"
                    value={filterSize}
                    onChange={(e) => setFilterSize(e.target.value)}
                    placeholder="e.g. Large, 50/60"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>

                {/* Date From */}
                <div>
                  <label className="block text-[10px] font-bold text-[#65705F] uppercase mb-1">
                    {isTelugu ? 'తేదీ నుండి' : 'From Date'}
                  </label>
                  <input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>

                {/* Date To */}
                <div>
                  <label className="block text-[10px] font-bold text-[#65705F] uppercase mb-1">
                    {isTelugu ? 'తేదీ వరకు' : 'To Date'}
                  </label>
                  <input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>
              </div>
            </div>

            {/* History Table */}
            {filteredHistory.length === 0 ? (
              <div className="p-8 text-center text-[#65705F] space-y-2">
                <History className="w-8 h-8 mx-auto text-[#DDD8C9]" />
                <p className="text-xs font-semibold">
                  {isTelugu
                    ? 'ఫిల్టర్లకు సరిపోయే ధరల రికార్డులు ఏవీ కనుగొనబడలేదు.'
                    : 'No price history records match the selected filters.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#DDD8C9] rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs text-[#283128]">
                  <thead className="bg-[#FAF4E6] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-2.5 px-3">{isTelugu ? 'అమలు తేదీ' : 'Effective Date'}</th>
                      <th className="py-2.5 px-3">{isTelugu ? 'సరుకు' : 'Commodity'}</th>
                      <th className="py-2.5 px-3">{isTelugu ? 'రకం' : 'Variety'}</th>
                      <th className="py-2.5 px-3">{isTelugu ? 'నాణ్యత' : 'Quality'}</th>
                      <th className="py-2.5 px-3">{isTelugu ? 'సైజు' : 'Size'}</th>
                      <th className="py-2.5 px-3 text-right">
                        {isTelugu ? 'ధర పరిధి / బస్తా (రూ.)' : 'Price / Bag (₹)'}
                      </th>
                      <th className="py-2.5 px-3">{isTelugu ? 'నమోదు చేసిన వ్యక్తి' : 'User'}</th>
                      <th className="py-2.5 px-3">{isTelugu ? 'నోట్స్' : 'Notes'}</th>
                      <th className="py-2.5 px-3 text-right">{isTelugu ? 'చర్యలు' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60">
                    {filteredHistory.map((h) => (
                      <tr key={h.id} className="hover:bg-[#FAF4E6]/30 transition-colors">
                        <td className="py-2.5 px-3 whitespace-nowrap font-medium text-[#283128]">
                          {new Date(h.effectiveDate).toLocaleDateString(
                            isTelugu ? 'te-IN' : 'en-IN',
                            {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            }
                          )}
                        </td>

                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              h.stockState === 'RAW'
                                ? 'bg-[#FAF4E6] text-[#966B24]'
                                : h.stockState === 'HUSK'
                                  ? 'bg-[#F2EDE4] text-[#8A5A32]'
                                  : 'bg-[#EBF2E8] text-[#3F6B3A]'
                            }`}
                          >
                            {h.stockState}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 font-bold text-[#283128]">{h.variety}</td>

                        <td className="py-2.5 px-3 text-[#283128]">
                          {h.quality || <span className="text-gray-400 italic">—</span>}
                        </td>

                        <td className="py-2.5 px-3 text-[#283128]">
                          {h.sizeGrade || <span className="text-gray-400 italic">—</span>}
                        </td>

                        <td className="py-2.5 px-3 text-right font-black text-[#283128]">
                          ₹{h.minPricePerBag.toLocaleString('en-IN')} – ₹
                          {h.maxPricePerBag.toLocaleString('en-IN')}
                        </td>

                        <td className="py-2.5 px-3 text-[#65705F]">
                          <span className="font-semibold text-[#283128]">
                            {h.userName || 'Admin'}
                          </span>
                          <span className="block text-[10px] text-[#65705F]">
                            {new Date(h.createdAt).toLocaleDateString(
                              isTelugu ? 'te-IN' : 'en-IN',
                              {
                                day: '2-digit',
                                month: 'short',
                              }
                            )}
                          </span>
                        </td>

                        <td className="py-2.5 px-3 text-[#65705F] max-w-[200px] truncate">
                          {h.notes || <span className="text-gray-400 italic">—</span>}
                        </td>

                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(h)}
                              title={isTelugu ? 'సవరించండి' : 'Edit'}
                              className="p-1 rounded-md text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(h.id)}
                              title={isTelugu ? 'తొలగించండి' : 'Delete'}
                              className="p-1 rounded-md text-[#B94A4A] hover:bg-[#FFF0F0]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: ADD NEW MARKET PRICE (DATED HISTORICAL ENTRY) */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-2xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2 text-[#966B24]">
                <TrendingUp className="w-5 h-5" />
                <h3 className="font-extrabold text-base text-[#283128]">
                  {isTelugu ? 'కొత్త మార్కెట్ ధరను జోడించండి' : 'Add New Market Price'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#65705F]">
              {isTelugu
                ? 'మార్కెట్ రేట్లు మారినప్పుడు కొత్త తేదీతో రికార్డును జోడించండి. ఇది మునుపటి రికార్డులను చెరపకుండా చారిత్రక రికార్డులను భద్రపరుస్తుంది.'
                : 'Enter the new effective date and price range. A new dated record is created to preserve complete historical market trends.'}
            </p>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                {/* Commodity State */}
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'సరుకు స్థితి *' : 'Commodity State *'}
                  </label>
                  <CustomSelect
                    name="stockState"
                    value={formState}
                    onChange={(val) =>
                      setFormState(val as 'RAW' | 'PROCESSED' | 'HUSK')
                    }
                    required
                    size="sm"
                    searchable={false}
                    options={[
                      {
                        id: 'PROCESSED',
                        label: isTelugu ? 'పప్పు (Processed Kernels)' : 'Processed Kernels (50kg)',
                        badge: '50kg',
                        badgeColor: 'gold',
                      },
                      {
                        id: 'RAW',
                        label: isTelugu ? 'ముడి కాయలు (Raw Pods)' : 'Raw Pods (43kg)',
                        badge: '43kg',
                        badgeColor: 'green',
                      },
                      {
                        id: 'HUSK',
                        label: isTelugu ? 'పొట్టు (Husk By-Product)' : 'Husk By-Product (50kg)',
                        badge: 'By-Product',
                        badgeColor: 'stone',
                      },
                    ]}
                  />
                </div>

                {/* Effective Date */}
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#966B24]" />
                    <span>{isTelugu ? 'అమలు తేదీ *' : 'Effective Date *'}</span>
                  </label>
                  <input
                    type="date"
                    name="effectiveDate"
                    required
                    value={formEffectiveDate}
                    onChange={(e) => setFormEffectiveDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
              </div>

              {/* Variety Name */}
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {isTelugu ? 'రకం (Variety) *' : 'Variety Name *'}
                </label>
                <input
                  type="text"
                  name="variety"
                  required
                  list="variety-suggestions"
                  value={formVariety}
                  onChange={(e) => setFormVariety(e.target.value)}
                  placeholder="e.g. TMV-2, G-2, Kadiri-6, Bold"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                />
                <datalist id="variety-suggestions">
                  {activeVarieties.map((v) => (
                    <option key={v} value={v} />
                  ))}
                </datalist>
              </div>

              {/* Quality & Size Grade */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'నాణ్యత వివరాలు' : 'Quality Spec'}
                  </label>
                  <input
                    type="text"
                    name="quality"
                    value={formQuality}
                    onChange={(e) => setFormQuality(e.target.value)}
                    placeholder="e.g. Grade A, Bold, Standard"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'సైజు గ్రేడ్' : 'Size Grade'}
                  </label>
                  <input
                    type="text"
                    name="sizeGrade"
                    value={formSizeGrade}
                    onChange={(e) => setFormSizeGrade(e.target.value)}
                    placeholder="e.g. Large, Medium, Small, 50/60"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>
              </div>

              {/* Price Range: Min & Max */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'కనీస ధర / బస్తా (₹) *' : 'Min Price / Bag (₹) *'}
                  </label>
                  <input
                    type="number"
                    name="minPricePerBag"
                    step="1"
                    min="1"
                    required
                    value={formMinPrice}
                    onChange={(e) => setFormMinPrice(e.target.value)}
                    placeholder="e.g. 5200"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'గరిష్ట ధర / బస్తా (₹) *' : 'Max Price / Bag (₹) *'}
                  </label>
                  <input
                    type="number"
                    name="maxPricePerBag"
                    step="1"
                    min="1"
                    required
                    value={formMaxPrice}
                    onChange={(e) => setFormMaxPrice(e.target.value)}
                    placeholder="e.g. 5500"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-black"
                  />
                </div>
              </div>

              {/* Market Source / Notes */}
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {isTelugu ? 'మార్కెట్ మూలం / నోట్స్' : 'Market Source / Notes (Optional)'}
                </label>
                <input
                  type="text"
                  name="notes"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="e.g. Adoni Mandi closing rate, APMC quotes"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {isTelugu ? 'రద్దు' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading
                    ? isTelugu
                      ? 'భద్రపరుస్తోంది...'
                      : 'Saving...'
                    : isTelugu
                      ? 'మార్కెట్ ధరను భద్రపరచండి'
                      : 'Save Market Price'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT / CORRECT EXISTING RECORD (ADMIN REVISION) */}
      {editModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-2xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2 text-[#8A5A32]">
                <Edit3 className="w-5 h-5" />
                <h3 className="font-extrabold text-base text-[#283128]">
                  {isTelugu ? 'ధర రికార్డును సవరించండి' : 'Edit Market Price Record'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 rounded-lg bg-[#FAF4E6] border border-[#E8D5AC] text-[11px] text-[#8A5A32]">
              {isTelugu
                ? 'అడ్మిన్ సూచన: డేటా-ఎంట్రీ తప్పులను సరిదిద్దడానికి మాత్రమే ఈ సవరణను ఉపయోగించండి. మార్కెట్ మారినప్పుడు "కొత్త మార్కెట్ ధరను జోడించండి" ఉపయోగించండి.'
                : 'ADMIN NOTE: Only use Edit to fix typos or legitimate data-entry mistakes in historical records. When current rates change, use "Add Market Price" to create a new dated record.'}
            </div>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <input type="hidden" name="id" value={editingItem.id} />

              <div className="grid grid-cols-2 gap-3">
                {/* Commodity State */}
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'సరుకు స్థితి *' : 'Commodity State *'}
                  </label>
                  <CustomSelect
                    name="stockState"
                    value={formState}
                    onChange={(val) =>
                      setFormState(val as 'RAW' | 'PROCESSED' | 'HUSK')
                    }
                    required
                    size="sm"
                    searchable={false}
                    options={[
                      {
                        id: 'PROCESSED',
                        label: isTelugu ? 'పప్పు (Processed Kernels)' : 'Processed Kernels (50kg)',
                        badge: '50kg',
                        badgeColor: 'gold',
                      },
                      {
                        id: 'RAW',
                        label: isTelugu ? 'ముడి కాయలు (Raw Pods)' : 'Raw Pods (43kg)',
                        badge: '43kg',
                        badgeColor: 'green',
                      },
                      {
                        id: 'HUSK',
                        label: isTelugu ? 'పొట్టు (Husk By-Product)' : 'Husk By-Product (50kg)',
                        badge: 'By-Product',
                        badgeColor: 'stone',
                      },
                    ]}
                  />
                </div>

                {/* Effective Date */}
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#966B24]" />
                    <span>{isTelugu ? 'అమలు తేదీ *' : 'Effective Date *'}</span>
                  </label>
                  <input
                    type="date"
                    name="effectiveDate"
                    required
                    value={formEffectiveDate}
                    onChange={(e) => setFormEffectiveDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                  />
                </div>
              </div>

              {/* Variety Name */}
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {isTelugu ? 'రకం (Variety) *' : 'Variety Name *'}
                </label>
                <input
                  type="text"
                  name="variety"
                  required
                  value={formVariety}
                  onChange={(e) => setFormVariety(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-semibold"
                />
              </div>

              {/* Quality & Size Grade */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'నాణ్యత వివరాలు' : 'Quality Spec'}
                  </label>
                  <input
                    type="text"
                    name="quality"
                    value={formQuality}
                    onChange={(e) => setFormQuality(e.target.value)}
                    placeholder="e.g. Grade A"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'సైజు గ్రేడ్' : 'Size Grade'}
                  </label>
                  <input
                    type="text"
                    name="sizeGrade"
                    value={formSizeGrade}
                    onChange={(e) => setFormSizeGrade(e.target.value)}
                    placeholder="e.g. Large, 50/60"
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                  />
                </div>
              </div>

              {/* Price Range: Min & Max */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'కనీస ధర / బస్తా (₹) *' : 'Min Price / Bag (₹) *'}
                  </label>
                  <input
                    type="number"
                    name="minPricePerBag"
                    step="1"
                    min="1"
                    required
                    value={formMinPrice}
                    onChange={(e) => setFormMinPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {isTelugu ? 'గరిష్ట ధర / బస్తా (₹) *' : 'Max Price / Bag (₹) *'}
                  </label>
                  <input
                    type="number"
                    name="maxPricePerBag"
                    step="1"
                    min="1"
                    required
                    value={formMaxPrice}
                    onChange={(e) => setFormMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-black"
                  />
                </div>
              </div>

              {/* Market Source / Notes */}
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {isTelugu ? 'మార్కెట్ మూలం / నోట్స్' : 'Market Source / Notes'}
                </label>
                <input
                  type="text"
                  name="notes"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {isTelugu ? 'రద్దు' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 bg-[#8A5A32] hover:bg-[#6E4624] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading
                    ? isTelugu
                      ? 'నవీకరిస్తోంది...'
                      : 'Updating...'
                    : isTelugu
                      ? 'మార్పులను భద్రపరచండి'
                      : 'Update Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
