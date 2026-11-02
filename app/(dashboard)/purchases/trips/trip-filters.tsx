'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Filter, RotateCcw } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'

interface TripFiltersProps {
  initialVillage?: string
  initialVehicle?: string
  initialDriver?: string
  initialFromDate?: string
  initialToDate?: string
  initialMinCost?: string
  initialMaxCost?: string
}

export function TripFilters({
  initialVillage = '',
  initialVehicle = '',
  initialDriver = '',
  initialFromDate = '',
  initialToDate = '',
  initialMinCost = '',
  initialMaxCost = '',
}: TripFiltersProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'
  const router = useRouter()

  const [village, setVillage] = useState(initialVillage)
  const [vehicle, setVehicle] = useState(initialVehicle)
  const [driver, setDriver] = useState(initialDriver)
  const [fromDate, setFromDate] = useState(initialFromDate)
  const [toDate, setToDate] = useState(initialToDate)
  const [minCost, setMinCost] = useState(initialMinCost)
  const [maxCost, setMaxCost] = useState(initialMaxCost)
  const [isExpanded, setIsExpanded] = useState(Boolean(initialVehicle || initialDriver || initialMinCost || initialMaxCost))

  function applyFilters(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()

    if (village.trim()) params.set('village', village.trim())
    if (vehicle.trim()) params.set('vehicle', vehicle.trim())
    if (driver.trim()) params.set('driver', driver.trim())
    if (fromDate) params.set('fromDate', fromDate)
    if (toDate) params.set('toDate', toDate)
    if (minCost) params.set('minCost', minCost)
    if (maxCost) params.set('maxCost', maxCost)
    params.set('page', '1')

    router.push(`/purchases/trips?${params.toString()}`)
  }

  function handleReset() {
    setVillage('')
    setVehicle('')
    setDriver('')
    setFromDate('')
    setToDate('')
    setMinCost('')
    setMaxCost('')
    router.push('/purchases/trips')
  }

  const hasActiveFilters = Boolean(
    village || vehicle || driver || fromDate || toDate || minCost || maxCost
  )

  return (
    <form onSubmit={applyFilters} className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        {/* Village */}
        <div className="space-y-1">
          <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
            {t('procurement.filterByVillage')}
          </label>
          <input
            type="text"
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            placeholder="e.g. Kadiri, Gorantla"
            className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
          />
        </div>

        {/* From Date */}
        <div className="space-y-1">
          <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
            {isTe ? 'ప్రారంభ తేదీ (From)' : 'From Date'}
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
          />
        </div>

        {/* To Date */}
        <div className="space-y-1">
          <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
            {isTe ? 'ముగింపు తేదీ (To)' : 'To Date'}
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="flex-1 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer text-xs"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{t('purchases.searchButton')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-3 py-2 bg-[#F7F4EA] hover:bg-[#DDD8C9] text-[#65705F] font-bold rounded-xl transition-colors inline-flex items-center gap-1 text-xs cursor-pointer"
            title="More Filters"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{isExpanded ? (isTe ? 'తక్కువ' : 'Less') : (isTe ? 'మరిన్ని' : 'More')}</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="p-2 bg-[#F7F4EA] hover:bg-rose-50 text-[#65705F] hover:text-rose-700 rounded-xl transition-colors"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Expanded Filters */}
      {isExpanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#DDD8C9]/60 text-xs">
          <div className="space-y-1">
            <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
              {t('procurement.filterByVehicle')}
            </label>
            <input
              type="text"
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              placeholder="e.g. AP 04 Z"
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="space-y-1">
            <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
              {t('procurement.filterByDriver')}
            </label>
            <input
              type="text"
              value={driver}
              onChange={(e) => setDriver(e.target.value)}
              placeholder="Driver name"
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="space-y-1">
            <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
              {t('procurement.minTripCost')}
            </label>
            <input
              type="number"
              value={minCost}
              onChange={(e) => setMinCost(e.target.value)}
              placeholder="Min cost"
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="space-y-1">
            <label className="font-extrabold text-[#65705F] uppercase text-[10px]">
              {t('procurement.maxTripCost')}
            </label>
            <input
              type="number"
              value={maxCost}
              onChange={(e) => setMaxCost(e.target.value)}
              placeholder="Max cost"
              className="w-full px-3 py-2 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>
        </div>
      )}
    </form>
  )
}
