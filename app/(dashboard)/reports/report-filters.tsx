'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  Calendar,
  Filter,
  RotateCcw,
  Printer,
  ChevronDown,
} from 'lucide-react'
import { ReportPeriod } from '@/modules/reporting/types'
import { useTranslation } from '@/lib/i18n/context'

interface ContactOption {
  id: string
  name: string
  contactType: string
}

interface LocationOption {
  id: string
  name: string
}

interface ReportFiltersProps {
  currentTab: string
  currentPeriod: ReportPeriod
  currentStartDate?: string
  currentEndDate?: string
  contacts: ContactOption[]
  locations: LocationOption[]
}

export default function ReportFilters({
  currentTab,
  currentPeriod,
  currentStartDate = '',
  currentEndDate = '',
  contacts,
  locations,
}: ReportFiltersProps) {
  const { t } = useTranslation()
  const periodLabels: { id: ReportPeriod; label: string }[] = [
    { id: 'THIS_MONTH', label: t.reports.filterThisMonth },
    { id: 'TODAY', label: t.reports.filterToday },
    { id: 'THIS_WEEK', label: t.reports.filterThisWeek },
    { id: 'ALL_TIME', label: t.reports.filterAllTime },
    { id: 'CUSTOM', label: t.reports.filterCustomDate },
  ]

  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  // Local state for custom dates to allow selecting before submitting
  const [startDate, setStartDate] = useState(currentStartDate)
  const [endDate, setEndDate] = useState(currentEndDate)
  const [showFilters, setShowFilters] = useState(false)

  // Current filter values from URL
  const customerId = searchParams.get('customerId') || ''
  const supplierId = searchParams.get('supplierId') || ''
  const sourceType = searchParams.get('sourceType') || 'ALL'
  const stockState = searchParams.get('stockState') || 'ALL'
  const storageLocationId = searchParams.get('storageLocationId') || ''
  const millType = searchParams.get('millType') || 'ALL'
  const paymentStatus = searchParams.get('paymentStatus') || 'ALL'
  const category = searchParams.get('category') || 'ALL'
  const status = searchParams.get('status') || 'ALL'

  function updateQuery(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())

    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === '' || val === 'ALL') {
        params.delete(key)
      } else {
        params.set(key, val)
      }
    })

    startTransition(() => {
      router.push(`/reports?${params.toString()}`)
    })
  }

  function handlePeriodChange(period: ReportPeriod) {
    if (period === 'CUSTOM') {
      updateQuery({ period: 'CUSTOM' })
    } else {
      updateQuery({ period, startDate: null, endDate: null })
    }
  }

  function handleCustomDateApply() {
    updateQuery({
      period: 'CUSTOM',
      startDate: startDate || null,
      endDate: endDate || null,
    })
  }

  function handleReset() {
    startTransition(() => {
      router.push(`/reports?tab=${currentTab}&period=THIS_MONTH`)
    })
  }

  // Filter contacts based on active tab
  const customers = contacts.filter((c) => c.contactType === 'CUSTOMER' || c.contactType === 'BOTH')
  const suppliers = contacts.filter(
    (c) => c.contactType === 'FARMER' || c.contactType === 'BROKER' || c.contactType === 'TRADER' || c.contactType === 'BOTH'
  )

  const activeFilterCount = [
    customerId,
    supplierId,
    sourceType !== 'ALL' ? sourceType : '',
    stockState !== 'ALL' ? stockState : '',
    storageLocationId,
    millType !== 'ALL' ? millType : '',
    paymentStatus !== 'ALL' ? paymentStatus : '',
    category !== 'ALL' ? category : '',
    currentPeriod === 'CUSTOM' ? 'CUSTOM' : '',
  ].filter(Boolean).length

  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden">
      {/* Top Bar: Period Chips + Filter Toggle + Print */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Period Selector Chips (Scrollable on small mobile) */}
        {currentTab !== 'STOCK' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider mr-1 flex items-center gap-1 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-[#3F6B3A]" />
              <span>{t.common.filter}:</span>
            </span>
            {periodLabels.map((p) => {
              const isActive = currentPeriod === p.id
              return (
                <button
                  key={p.id}
                  onClick={() => handlePeriodChange(p.id)}
                  disabled={isPending}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#3F6B3A] text-white shadow-xs'
                      : 'bg-[#F7F4EA] text-[#283128] hover:bg-[#EAE4D2] hover:text-[#3F6B3A]'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
        )}

        {/* Action Controls: Contextual Filter Dropdowns Toggle + Print */}
        <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
          {currentTab !== 'PROFIT' && (
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                  : 'bg-[#FFFDF7] text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t.common.filter}</span>
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#C8943D] text-white text-[10px] flex items-center justify-center font-bold">
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>
          )}

          {activeFilterCount > 0 && (
            <button
              onClick={handleReset}
              disabled={isPending}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#65705F] hover:text-[#283128] rounded-xl hover:bg-[#F7F4EA] transition-colors cursor-pointer"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.reports.resetFilters}</span>
            </button>
          )}

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC] hover:bg-[#F3E7C9] transition-colors cursor-pointer"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.reports.printReport}</span>
          </button>
        </div>
      </div>

      {/* Custom Date Inputs (when Period is CUSTOM) */}
      {currentPeriod === 'CUSTOM' && currentTab !== 'STOCK' && (
        <div className="pt-3 border-t border-[#DDD8C9] flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#65705F]">{t.reports.periodFrom}:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#65705F]">{t.reports.periodTo}:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
            />
          </div>

          <button
            onClick={handleCustomDateApply}
            disabled={isPending}
            className="px-3.5 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            {t.common.apply}
          </button>
        </div>
      )}

      {/* Expandable Contextual Filters Dropdowns */}
      {showFilters && (
        <div className="pt-3 border-t border-[#DDD8C9] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 animate-in fade-in duration-150">
          {/* SALES FILTERS */}
          {currentTab === 'SALES' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Customer</label>
                <select
                  value={customerId}
                  onChange={(e) => updateQuery({ customerId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="">All Customers</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => updateQuery({ paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due (Unpaid)</option>
                </select>
              </div>
            </>
          )}

          {/* PURCHASES FILTERS */}
          {currentTab === 'PURCHASES' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Supplier / Party</label>
                <select
                  value={supplierId}
                  onChange={(e) => updateQuery({ supplierId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="">All Suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.contactType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Procurement Channel</label>
                <select
                  value={sourceType}
                  onChange={(e) => updateQuery({ sourceType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Sources</option>
                  <option value="DIRECT_FARMER">Direct Farmer</option>
                  <option value="BROKER">Via Broker</option>
                  <option value="OTHER_TRADER">Other Trader</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Stock Type</label>
                <select
                  value={stockState}
                  onChange={(e) => updateQuery({ stockState: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Stock States</option>
                  <option value="RAW">Raw Pods (43kg basis)</option>
                  <option value="PROCESSED">Processed Kernels (50kg basis)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => updateQuery({ paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due</option>
                </select>
              </div>
            </>
          )}

          {/* PURCHASE PROFITABILITY FILTERS */}
          {currentTab === 'PURCHASE_PROFITABILITY' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Supplier / Farmer</label>
                <select
                  value={supplierId}
                  onChange={(e) => updateQuery({ supplierId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="">All Suppliers</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.contactType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Procurement Channel</label>
                <select
                  value={sourceType}
                  onChange={(e) => updateQuery({ sourceType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Channels</option>
                  <option value="DIRECT_FARMER">Direct Farmer</option>
                  <option value="BROKER">Via Broker</option>
                  <option value="OTHER_TRADER">Other Trader</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Stock Type</label>
                <select
                  value={stockState}
                  onChange={(e) => updateQuery({ stockState: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Types</option>
                  <option value="RAW">Raw Pods (43kg)</option>
                  <option value="PROCESSED">Cleaned Kernels (50kg)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Profit &amp; Sale Status</label>
                <select
                  value={status}
                  onChange={(e) => updateQuery({ status: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Profit States</option>
                  <option value="FULLY_SOLD">Fully Sold (Final Profit Realized)</option>
                  <option value="PARTIALLY_SOLD">Partially Sold (Partial Profit Realized)</option>
                  <option value="UNSOLD">Unsold (Awaiting Sales)</option>
                  <option value="PROCESSING_INCOMPLETE">Processing Incomplete (Milling)</option>
                  <option value="RAW_SOLD">Raw Sold Directly</option>
                  <option value="ALREADY_PROCESSED_SOLD">Processed Purchase Sold</option>
                  <option value="NOT_PROCESSED">Not Processed (Raw in Godown)</option>
                </select>
              </div>
            </>
          )}

          {/* STOCK FILTERS */}
          {currentTab === 'STOCK' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Storage Godown / Room</label>
                <select
                  value={storageLocationId}
                  onChange={(e) => updateQuery({ storageLocationId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="">All Storage Locations</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Stock Classification</label>
                <select
                  value={stockState}
                  onChange={(e) => updateQuery({ stockState: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Stock (Raw + Processed + Husk)</option>
                  <option value="RAW">Raw Groundnuts (Pods in Shell)</option>
                  <option value="PROCESSED">Processed Kernels (Cleaned / Graded)</option>
                  <option value="HUSK">Husk By-Product (50kg basis)</option>
                </select>
              </div>
            </>
          )}

          {/* PROCESSING FILTERS */}
          {currentTab === 'PROCESSING' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Milling Facility Type</label>
                <select
                  value={millType}
                  onChange={(e) => updateQuery({ millType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Mill Facilities</option>
                  <option value="OWN_MILL">Own Mill</option>
                  <option value="MONTHLY_RENTED_MILL">Monthly Rented Mill</option>
                  <option value="EXTERNAL_MILL">External Mill (Custom Job)</option>
                </select>
              </div>
            </>
          )}

          {/* EXPENSES FILTERS */}
          {currentTab === 'EXPENSES' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Expense Category</label>
                <select
                  value={category}
                  onChange={(e) => updateQuery({ category: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Categories</option>
                  <option value="MILL_RENT">Mill Rent</option>
                  <option value="TRANSPORT">Transport & Freight</option>
                  <option value="FUEL">Fuel / Diesel</option>
                  <option value="PROCESSING">Milling & Processing</option>
                  <option value="LABOUR">Labour & Wages</option>
                  <option value="OTHER">Other General Expenses</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => updateQuery({ paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due (Unpaid)</option>
                </select>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
