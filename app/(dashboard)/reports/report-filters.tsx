'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  Calendar,
  Filter,
  RotateCcw,
  Printer,
  Download,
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
    { id: 'ALL_TIME', label: t.reports.filterAllTime },
    { id: 'THIS_MONTH', label: t.reports.filterThisMonth },
    { id: 'THIS_WEEK', label: t.reports.filterThisWeek },
    { id: 'TODAY', label: t.reports.filterToday },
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
  const village = searchParams.get('village') || ''
  const vehicle = searchParams.get('vehicle') || ''
  const driver = searchParams.get('driver') || ''
  const variety = searchParams.get('variety') || ''
  const quality = searchParams.get('quality') || ''
  const paymentMethod = searchParams.get('paymentMethod') || 'ALL'
  const payableType = searchParams.get('payableType') || 'ALL'
  const search = searchParams.get('search') || ''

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

  function handleExportCsv() {
    const params = new URLSearchParams(searchParams.toString())
    if (!params.has('tab')) params.set('tab', currentTab)
    if (!params.has('period')) params.set('period', currentPeriod)
    if (startDate && !params.has('startDate')) params.set('startDate', startDate)
    if (endDate && !params.has('endDate')) params.set('endDate', endDate)

    const exportUrl = `/api/reports/export?${params.toString()}`
    const link = document.createElement('a')
    link.href = exportUrl
    link.setAttribute('download', '')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function handleReset() {
    startTransition(() => {
      router.push(`/reports?tab=${currentTab}&period=ALL_TIME`)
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
    village,
    vehicle,
    driver,
    variety,
    quality,
    paymentMethod !== 'ALL' ? paymentMethod : '',
    payableType !== 'ALL' ? payableType : '',
    search,
    currentPeriod === 'CUSTOM' ? 'CUSTOM' : '',
  ].filter(Boolean).length

  // Point-in-time balance reports that do not use period filtering
  const isPointInTimeReport =
    currentTab === 'STOCK' ||
    currentTab === 'RAW_STOCK' ||
    currentTab === 'PROCESSED_STOCK' ||
    currentTab === 'UNSOLD_VALUATION' ||
    currentTab === 'STOCK_TRACEABILITY' ||
    currentTab === 'SUPPLIERS' ||
    currentTab === 'CUSTOMER_RECEIVABLES'

  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden">
      {/* Top Bar: Period Chips + Filter Toggle + Export & Print */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Period Selector Chips (Scrollable on small mobile) */}
        {!isPointInTimeReport ? (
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
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider bg-[#F7F4EA] px-2.5 py-1 rounded-lg border border-[#DDD8C9]">
              Point-in-Time Active Balance
            </span>
          </div>
        )}

        {/* Action Controls: Contextual Filter Dropdowns Toggle + Export + Print */}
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

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#3F6B3A] text-white hover:bg-[#2F562C] transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            title="Download CSV Spreadsheet"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.reports.exportCsv}</span>
          </button>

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
      {currentPeriod === 'CUSTOM' && !isPointInTimeReport && (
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due (Unpaid)</option>
                </select>
              </div>
            </>
          )}

          {/* CUSTOMER RECEIVABLES FILTERS */}
          {currentTab === 'CUSTOMER_RECEIVABLES' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => updateQuery({ paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due (Unpaid)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Search Customer</label>
                <input
                  type="text"
                  placeholder="Filter name or phone..."
                  defaultValue={search}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ search: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ search: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due</option>
                </select>
              </div>
            </>
          )}

          {/* SUPPLIERS FILTERS */}
          {currentTab === 'SUPPLIERS' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Village</label>
                <input
                  type="text"
                  placeholder="Filter by village..."
                  defaultValue={village}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ village: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ village: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Search Supplier</label>
                <input
                  type="text"
                  placeholder="Filter name or phone..."
                  defaultValue={search}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ search: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ search: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>
            </>
          )}

          {/* RAW STOCK / PROCESSED STOCK / STOCK FILTERS */}
          {(currentTab === 'STOCK' || currentTab === 'RAW_STOCK' || currentTab === 'PROCESSED_STOCK' || currentTab === 'STOCK_MOVEMENT') && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Storage Godown</label>
                <select
                  value={storageLocationId}
                  onChange={(e) => updateQuery({ storageLocationId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Variety</label>
                <input
                  type="text"
                  placeholder="Filter variety..."
                  defaultValue={variety}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ variety: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ variety: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>
            </>
          )}

          {/* PROCESSING & PROCESSING OUTPUT FILTERS */}
          {(currentTab === 'PROCESSING' || currentTab === 'PROCESSING_OUTPUT') && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Milling Facility Type</label>
                <select
                  value={millType}
                  onChange={(e) => updateQuery({ millType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Mill Facilities</option>
                  <option value="OWN_MILL">Own Mill</option>
                  <option value="MONTHLY_RENTED_MILL">Monthly Rented Mill</option>
                  <option value="EXTERNAL_MILL">External Mill (Custom Job)</option>
                </select>
              </div>

              {currentTab === 'PROCESSING_OUTPUT' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#65705F] mb-1">Variety</label>
                  <input
                    type="text"
                    placeholder="Filter variety..."
                    defaultValue={variety}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        updateQuery({ variety: (e.target as HTMLInputElement).value || null })
                      }
                    }}
                    onBlur={(e) => updateQuery({ variety: e.target.value || null })}
                    className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                  />
                </div>
              )}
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due (Unpaid)</option>
                </select>
              </div>
            </>
          )}

          {/* PAYABLES FILTERS */}
          {currentTab === 'PAYABLES' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payable Type</label>
                <select
                  value={payableType}
                  onChange={(e) => updateQuery({ payableType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payables</option>
                  <option value="TRADE_SUPPLIER">Trade Suppliers</option>
                  <option value="EXTERNAL_MILL">External Mills</option>
                  <option value="OPERATING_EXPENSE">Operating Expenses</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => updateQuery({ paymentStatus: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Payment States</option>
                  <option value="PAID">Fully Paid</option>
                  <option value="PARTIAL">Partially Paid</option>
                  <option value="UNPAID">Payment Due</option>
                </select>
              </div>
            </>
          )}

          {/* PURCHASE PAYMENTS FILTERS */}
          {currentTab === 'PURCHASE_PAYMENTS' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Supplier</label>
                <select
                  value={supplierId}
                  onChange={(e) => updateQuery({ supplierId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => updateQuery({ paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Methods</option>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
            </>
          )}

          {/* SALES PAYMENTS FILTERS */}
          {currentTab === 'SALES_PAYMENTS' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Customer</label>
                <select
                  value={customerId}
                  onChange={(e) => updateQuery({ customerId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => updateQuery({ paymentMethod: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                >
                  <option value="ALL">All Methods</option>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
            </>
          )}

          {/* TRIP COSTS FILTERS */}
          {currentTab === 'TRIP_COSTS' && (
            <>
              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Village</label>
                <input
                  type="text"
                  placeholder="Filter by village..."
                  defaultValue={village}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ village: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ village: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Vehicle</label>
                <input
                  type="text"
                  placeholder="Filter by vehicle..."
                  defaultValue={vehicle}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ vehicle: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ vehicle: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Driver</label>
                <input
                  type="text"
                  placeholder="Filter by driver..."
                  defaultValue={driver}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ driver: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ driver: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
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
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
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
                <label className="block text-[11px] font-bold text-[#65705F] mb-1">Village</label>
                <input
                  type="text"
                  placeholder="Filter by village..."
                  defaultValue={village}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      updateQuery({ village: (e.target as HTMLInputElement).value || null })
                    }
                  }}
                  onBlur={(e) => updateQuery({ village: e.target.value || null })}
                  className="w-full px-3 py-2 text-xs bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
