import Link from 'next/link'
import { getPurchases, getProcurementSummary } from '@/modules/procurement/queries'
import { StockState } from '@prisma/client'
import {
  ShoppingBag,
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Truck,
  Wheat,
  Layers,
  Boxes,
  MapPin,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import ProcurementSubnav from '@/components/procurement-subnav'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

const statusBadgeStyles: Record<string, string> = {
  UNPAID: 'bg-rose-50 text-rose-700 border-rose-200',
  PARTIAL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  PAID: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
}

interface PurchasesPageProps {
  searchParams: Promise<{
    search?: string
    status?: string
    type?: string
  }>
}

export default async function PurchasesPage({ searchParams }: PurchasesPageProps) {
  const { t } = await getTranslations()
  const params = await searchParams
  const search = params.search || ''
  const selectedStatus = params.status || 'ALL'
  const selectedType = (params.type?.toUpperCase() === 'RAW' || params.type?.toUpperCase() === 'PROCESSED'
    ? params.type.toUpperCase()
    : 'ALL') as 'ALL' | StockState

  const [purchases, summary] = await Promise.all([
    getPurchases({
      search,
      paymentStatus: selectedStatus,
      stockState: selectedType,
    }),
    getProcurementSummary({
      stockState: selectedType,
    }),
  ])

  // Classification Type Tabs with Lucide Icons
  const typeTabs = [
    {
      label: t('purchases.allPurchasesTab'),
      value: 'ALL',
      count: summary.totalPurchasesCount,
      icon: Boxes,
      description: t('purchases.allPurchasesTabDesc'),
    },
    {
      label: t('purchases.rawPodsTab'),
      value: 'RAW',
      count: summary.rawCount,
      icon: Wheat,
      description: t('purchases.rawPodsTabDesc'),
    },
    {
      label: t('purchases.processedKernelsTab'),
      value: 'PROCESSED',
      count: summary.processedCount,
      icon: Layers,
      description: t('purchases.processedKernelsTabDesc'),
    },
  ]

  // Status Filter Tabs
  const statusTabs = [
    { label: t('purchases.allStatuses'), value: 'ALL', count: summary.totalPurchasesCount },
    { label: t('purchases.unpaidStatus'), value: 'UNPAID', count: summary.unpaidCount },
    { label: t('purchases.partialStatus'), value: 'PARTIAL', count: summary.partialCount },
    { label: t('purchases.paidStatus'), value: 'PAID', count: summary.paidCount },
  ]

  return (
    <div className="space-y-6">
      {/* Subnavigation Bar */}
      <ProcurementSubnav />

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="w-7 h-7 text-[#3F6B3A]" />
            <span>
              {selectedType === 'RAW'
                ? t('purchases.rawGroundnutPurchasesTitle')
                : selectedType === 'PROCESSED'
                ? t('purchases.processedGroundnutPurchasesTitle')
                : t('purchases.allPurchasesTitle')}
            </span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {selectedType === 'RAW'
              ? t('purchases.rawPurchasesSubtitle')
              : selectedType === 'PROCESSED'
              ? t('purchases.processedPurchasesSubtitle')
              : t('purchases.allPurchasesSubtitle')}
          </p>
        </div>

        {/* Dual CTA: Raw vs Processed Purchase + Procurement Trips */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/purchases/trips"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Truck className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.trips')}</span>
          </Link>
          <Link
            href="/purchases/new?type=RAW"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('purchases.recordRaw43')}</span>
          </Link>
          <Link
            href="/purchases/new?type=PROCESSED"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-[#FAF4E6] hover:bg-[#F3E7C9] text-[#8A5A32] border border-[#E8D5AC] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#8A5A32]" />
            <span>{t('purchases.recordProcessed50')}</span>
          </Link>
        </div>
      </div>

      {/* Primary Classification Tabs: All vs Raw vs Processed */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-2 sm:p-2.5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {typeTabs.map((tab) => {
            const isActive = selectedType === tab.value
            const Icon = tab.icon
            return (
              <Link
                key={tab.value}
                href={`/purchases?${new URLSearchParams({
                  ...(search ? { search } : {}),
                  ...(tab.value !== 'ALL' ? { type: tab.value } : {}),
                  ...(selectedStatus !== 'ALL' ? { status: selectedStatus } : {}),
                }).toString()}`}
                className={cn(
                  'p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 group',
                  isActive
                    ? tab.value === 'PROCESSED'
                      ? 'bg-[#FAF4E6] border-[#C8943D] text-[#8A5A32] shadow-xs ring-1 ring-[#C8943D]'
                      : 'bg-[#EBF2E8] border-[#3F6B3A] text-[#283128] shadow-xs ring-1 ring-[#3F6B3A]'
                    : 'bg-[#FFFDF7] border-[#DDD8C9] text-[#65705F] hover:bg-[#F7F4EA] hover:border-[#DDD8C9]'
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#283128]">
                    <Icon className={cn('w-4 h-4 shrink-0', isActive ? (tab.value === 'PROCESSED' ? 'text-[#8A5A32]' : 'text-[#3F6B3A]') : 'text-[#65705F]')} />
                    <span className={cn(isActive && 'font-black')}>{tab.label}</span>
                  </div>
                  <p className="text-[11px] text-[#65705F] truncate mt-0.5">{tab.description}</p>
                </div>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-lg text-xs font-black shrink-0 border',
                    isActive
                      ? tab.value === 'PROCESSED'
                        ? 'bg-[#8A5A32] text-white border-[#8A5A32]'
                        : 'bg-[#3F6B3A] text-white border-[#3F6B3A]'
                      : 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
                  )}
                >
                  {tab.count}
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Procurement KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Purchased Stock */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>
              {selectedType === 'RAW'
                ? t('purchases.rawPodsStock')
                : selectedType === 'PROCESSED'
                ? t('purchases.processedKernelsStock')
                : t('purchases.stockPurchased')}
            </span>
            <Truck className="w-4 h-4 text-[#3F6B3A]" />
          </div>

          {selectedType === 'RAW' && (
            <>
              <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
                {summary.rawEquivalentBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })}{' '}
                <span className="text-xs font-bold text-[#3F6B3A]">{t('common.bags')} (43kg)</span>
              </p>
              <p className="text-xs text-[#65705F]">
                {summary.rawWeightKg.toLocaleString('en-IN')} kg {t('purchases.rawPodsLabel')}
              </p>
            </>
          )}

          {selectedType === 'PROCESSED' && (
            <>
              <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
                {summary.processedEquivalentBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })}{' '}
                <span className="text-xs font-bold text-[#8A5A32]">{t('common.bags')} (50kg)</span>
              </p>
              <p className="text-xs text-[#65705F]">
                {summary.processedWeightKg.toLocaleString('en-IN')} kg {t('purchases.cleanedKernelsLabel')}
              </p>
            </>
          )}

          {selectedType === 'ALL' && (
            <>
              <div className="space-y-1 py-0.5">
                <div className="text-xs font-bold text-[#283128] flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[#65705F]">
                    <Wheat className="w-3.5 h-3.5 text-[#3F6B3A]" /> {t('purchases.rawPodsTab')}:
                  </span>
                  <span className="text-[#3F6B3A] font-extrabold">{summary.rawEquivalentBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} {t('common.bags')} (43kg)</span>
                </div>
                <div className="text-xs font-bold text-[#283128] flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[#65705F]">
                    <Layers className="w-3.5 h-3.5 text-[#8A5A32]" /> {t('purchases.processedKernelsTab')}:
                  </span>
                  <span className="text-[#8A5A32] font-extrabold">{summary.processedEquivalentBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} {t('common.bags')} (50kg)</span>
                </div>
              </div>
              <p className="text-[11px] text-[#65705F] pt-0.5">
                {summary.totalWeightKg.toLocaleString('en-IN')} kg {t('purchases.totalWeightLabel')}
              </p>
            </>
          )}
        </div>

        {/* Total Purchase Amount */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>
              {selectedType === 'RAW'
                ? t('purchases.rawPurchaseValue')
                : selectedType === 'PROCESSED'
                ? t('purchases.processedValue')
                : t('purchases.totalValue')}
            </span>
            <Wallet className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            ₹{summary.totalAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{summary.totalPurchasesCount} {t('purchases.transactions')}</p>
        </div>

        {/* Total Amount Paid */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>{t('purchases.totalPaid')}</span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            ₹{summary.totalPaid.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{t('purchases.clearedSettlement')}</p>
        </div>

        {/* Total Outstanding Payables */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>{t('purchases.amountDuePayables')}</span>
            <AlertCircle className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p
            className={cn(
              'text-xl sm:text-2xl font-black tracking-tight',
              summary.totalDue > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'
            )}
          >
            ₹{summary.totalDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">
            {selectedType === 'RAW'
              ? t('purchases.owedToFarmersBrokers')
              : selectedType === 'PROCESSED'
              ? t('purchases.owedToTraders')
              : t('purchases.owedToSuppliers')}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-4">
        <form method="GET" action="/purchases" className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder={
              selectedType === 'RAW'
                ? t('purchases.searchRawPlaceholder')
                : selectedType === 'PROCESSED'
                ? t('purchases.searchProcessedPlaceholder')
                : t('purchases.searchAllPlaceholder')
            }
            className="w-full pl-11 pr-24 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          {selectedType !== 'ALL' && <input type="hidden" name="type" value={selectedType} />}
          {selectedStatus !== 'ALL' && <input type="hidden" name="status" value={selectedStatus} />}
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 px-3 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] font-bold rounded-lg text-xs transition-colors border border-[#DDD8C9] cursor-pointer"
          >
            {t('purchases.searchButton')}
          </button>
        </form>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-[#DDD8C9] pt-3">
          <Filter className="w-4 h-4 text-[#65705F] shrink-0 mr-1" />
          {statusTabs.map((tab) => {
            const isActive = selectedStatus === tab.value
            return (
              <Link
                key={tab.value}
                href={`/purchases?${new URLSearchParams({
                  ...(search ? { search } : {}),
                  ...(selectedType !== 'ALL' ? { type: selectedType } : {}),
                  ...(tab.value !== 'ALL' ? { status: tab.value } : {}),
                }).toString()}`}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5',
                  isActive
                    ? 'bg-[#3F6B3A] text-white shadow-xs'
                    : 'bg-[#F7F4EA] text-[#283128] hover:bg-[#EBF2E8] hover:text-[#3F6B3A] border border-[#DDD8C9]'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-md text-[10px] font-extrabold',
                    isActive ? 'bg-white/20 text-white' : 'bg-[#FFFDF7] text-[#65705F]'
                  )}
                >
                  {tab.count}
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Purchases Output List */}
      {purchases.length === 0 ? (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3">
          <ShoppingBag className="w-12 h-12 text-[#65705F]/60 mx-auto" />
          <h3 className="text-lg font-bold text-[#283128]">{t('purchases.noPurchasesTitle')}</h3>
          <p className="text-sm text-[#65705F] max-w-sm mx-auto">
            {search || selectedStatus !== 'ALL'
              ? t('purchases.noPurchasesFilterMatch')
              : selectedType === 'RAW'
              ? t('purchases.noRawPurchasesYet')
              : selectedType === 'PROCESSED'
              ? t('purchases.noProcessedPurchasesYet')
              : t('purchases.startFirstPurchase')}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <Link
              href={selectedType === 'PROCESSED' ? '/purchases/new?type=PROCESSED' : '/purchases/new?type=RAW'}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {selectedType === 'PROCESSED'
                  ? t('purchases.recordProcessed50')
                  : t('purchases.recordRaw43')}
              </span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile View: Cards */}
          <div className="grid grid-cols-1 gap-3.5 md:hidden">
            {purchases.map((purchase) => {
              const due = Number(purchase.amountDue)
              const total = Number(purchase.totalAmount)
              const paid = Number(purchase.amountPaid)
              const bags = Number(purchase.equivalentBags)
              const weightKg = Number(purchase.totalWeightKg)

              return (
                <Link
                  key={purchase.id}
                  href={`/purchases/${purchase.id}`}
                  className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl p-4 shadow-xs hover:border-[#3F6B3A] transition-all space-y-3 block group"
                >
                  <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#3F6B3A] text-sm">
                        {purchase.purchaseNumber}
                      </span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase',
                          statusBadgeStyles[purchase.paymentStatus]
                        )}
                      >
                        {purchase.paymentStatus}
                      </span>
                    </div>
                    <span className="text-xs text-[#65705F]">
                      {new Date(purchase.purchaseDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-[#283128]">
                          {purchase.supplier.name}
                        </span>
                        {purchase.procurementTrip && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-[#EBF2E8] text-[#3F6B3A] font-bold border border-[#C6DCC3]">
                            <Truck className="w-2.5 h-2.5" />
                            <span>{purchase.procurementTrip.tripNumber}</span>
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-bold text-[#283128]">
                        ₹{total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#65705F]">
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[#283128]">{purchase.variety}</span>
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border flex items-center gap-1',
                            purchase.stockState === 'PROCESSED'
                              ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                              : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                          )}
                        >
                          {purchase.stockState === 'PROCESSED' ? (
                            <>
                              <Layers className="w-3 h-3 text-[#8A5A32]" />
                              <span>Kernels • {purchase.quality || 'Standard'}{purchase.sizeGrade ? ` • ${purchase.sizeGrade}` : ''}</span>
                            </>
                          ) : (
                            <>
                              <Wheat className="w-3 h-3 text-[#3F6B3A]" />
                              <span>Raw Pods</span>
                            </>
                          )}
                        </span>
                        <span>• {weightKg.toLocaleString('en-IN')} kg ({bags} bags @ {Number(purchase.referenceBagWeightKg)}kg)</span>
                      </span>
                      <span>₹{Number(purchase.ratePerBag)} / bag</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-[#F7F4EA] rounded-lg p-2.5 text-xs font-semibold border border-[#DDD8C9]">
                    <div>
                      <span className="text-[#65705F]">Paid: </span>
                      <span className="text-[#3F6B3A] font-bold">
                        ₹{paid.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#65705F]">Due: </span>
                      <span
                        className={cn('font-bold', due > 0 ? 'text-[#C8943D]' : 'text-[#65705F]')}
                      >
                        ₹{due.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Desktop View: Full Table */}
          <div className="hidden md:block bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#283128] min-w-[860px]">
              <thead className="bg-[#F7F4EA] text-xs font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">{t('purchases.purchaseNumberTh')}</th>
                  <th className="py-3.5 px-4">{t('purchases.dateTh')}</th>
                  <th className="py-3.5 px-4">{t('purchases.supplierBrokerTh')}</th>
                  <th className="py-3.5 px-4">{t('purchases.varietyQuantityTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('purchases.totalTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('purchases.paidTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('purchases.dueTh')}</th>
                  <th className="py-3.5 px-4 text-center">{t('purchases.statusTh')}</th>
                  <th className="py-3.5 px-4 text-center">{t('purchases.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {purchases.map((purchase) => {
                  const due = Number(purchase.amountDue)
                  const total = Number(purchase.totalAmount)
                  const paid = Number(purchase.amountPaid)
                  const bags = Number(purchase.equivalentBags)
                  const weightKg = Number(purchase.totalWeightKg)

                  return (
                    <tr key={purchase.id} className="hover:bg-[#F7F4EA]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#3F6B3A]">
                        {purchase.purchaseNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#65705F] whitespace-nowrap">
                        {new Date(purchase.purchaseDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#283128]">{purchase.supplier.name}</div>
                        <div className="text-[11px] text-[#65705F] flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-[#C8943D] shrink-0" />
                          <span className="truncate max-w-[140px]">{purchase.village || purchase.supplier.location || t('purchases.unknownLocation')}</span>
                        </div>
                        {purchase.broker && (
                          <div className="text-xs text-[#C8943D] font-medium mt-0.5">{t('purchases.brokerPrefix')}: {purchase.broker.name}</div>
                        )}
                        {purchase.procurementTrip && (
                          <div className="mt-1">
                            <Link
                              href={`/purchases/trips/${purchase.procurementTrip.id}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-[#EBF2E8] hover:bg-[#3F6B3A] text-[#3F6B3A] hover:text-white font-bold border border-[#C6DCC3] transition-colors"
                              title={`View procurement trip ${purchase.procurementTrip.tripNumber}`}
                            >
                              <Truck className="w-2.5 h-2.5" />
                              <span>{purchase.procurementTrip.tripNumber}</span>
                            </Link>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#283128]">
                        <div className="font-medium text-[#283128] flex items-center gap-1.5 flex-wrap">
                          <span>{purchase.variety}</span>
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border flex items-center gap-1',
                              purchase.stockState === 'PROCESSED'
                                ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                                : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                            )}
                          >
                            {purchase.stockState === 'PROCESSED' ? (
                              <>
                                <Layers className="w-3 h-3 text-[#8A5A32]" />
                                <span>{t('purchases.kernelLabel')} • {purchase.quality || 'Standard'}{purchase.sizeGrade ? ` • ${purchase.sizeGrade}` : ''}</span>
                              </>
                            ) : (
                              <>
                                <Wheat className="w-3 h-3 text-[#3F6B3A]" />
                                <span>{t('purchases.rawPodsTab')}</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="text-xs text-[#65705F]">
                          {weightKg.toLocaleString('en-IN')} kg = <span className="text-[#3F6B3A] font-bold">{bags} {t('common.bags')}</span> ({Number(purchase.referenceBagWeightKg)}kg basis) @ ₹
                          {Number(purchase.ratePerBag)}
                        </div>
                        <div className="text-[11px] mt-0.5">
                          {purchase.sampleTested && purchase.kernelPercentage !== null ? (
                            <span className="text-[#3F6B3A] font-semibold">
                              {t('purchases.samplePrefix')}: {Number(purchase.kernelPercentage)}% {t('purchases.kernelLabel')} ({Number(purchase.kernelWeightGrams)}g/{Number(purchase.sampleWeightGrams)}g)
                            </span>
                          ) : (
                            <span className="text-[#65705F]/70">{t('contacts.noSampleRecorded')}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#283128]">
                        ₹{total.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-[#3F6B3A]">
                        ₹{paid.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={cn(
                            'font-bold',
                            due > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'
                          )}
                        >
                          ₹{due.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-md text-xs font-bold border uppercase inline-block',
                            statusBadgeStyles[purchase.paymentStatus]
                          )}
                        >
                          {purchase.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/purchases/${purchase.id}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6B3A] hover:text-[#2F562C]"
                        >
                          <span>{t('purchases.viewPatti')}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </>
      )}
    </div>
  )
}
