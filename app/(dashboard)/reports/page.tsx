import { Suspense } from 'react'
import Link from 'next/link'
import {
  BarChart3,
  TrendingUp,
  ShoppingBag,
  Warehouse,
  Cog,
  AlertCircle,
  ExternalLink,
  Info,
  CheckCircle2,
  Scale,
  RotateCcw,
  Receipt,
  ArrowRight,
  Truck,
} from 'lucide-react'
import { db } from '@/lib/db'
import { formatCurrency, formatWeight, cn } from '@/lib/utils'
import { ReportPeriod } from '@/modules/reporting/types'
import {
  getProfitReport,
  getSalesReport,
  getPurchasesReport,
  getStockReport,
  getProcessingReport,
  getExpensesReport,
  getProcurementTripCostReport,
  getSupplierReport,
  getVillageProcurementReport,
  getCustomerReceivablesReport,
  getRawStockReport,
  getProcessedStockReport,
  getStockMovementReport,
  getProcessingOutputReport,
  getPayablesReport,
  getPurchasePaymentReport,
  getSalesPaymentReport,
  getUnsoldStockValuationReport,
} from '@/modules/reporting/queries'
import { getPurchaseProfitabilityReport } from '@/modules/procurement/profitability'
import { getAllStockTraceabilitySummary } from '@/modules/inventory/traceability'
import { SupplierReportView } from './components/supplier-report-view'
import { VillageReportView } from './components/village-report-view'
import { CustomerReceivablesView } from './components/customer-receivables-view'
import {
  RawStockView,
  ProcessedStockView,
  StockMovementView,
  StockTraceabilityView,
  UnsoldStockValuationView,
} from './components/stock-reports-view'
import { ProcessingOutputView } from './components/processing-output-view'
import {
  PayablesView,
  PurchasePaymentsView,
  SalesPaymentsView,
} from './components/finance-reports-view'
import ReportFilters from './report-filters'
import { requireAdmin } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

interface ReportsPageProps {
  searchParams: Promise<{
    tab?: string
    cat?: string
    period?: string
    startDate?: string
    endDate?: string
    customerId?: string
    supplierId?: string
    sourceType?: string
    stockState?: string
    storageLocationId?: string
    millType?: string
    paymentStatus?: string
    category?: string
    status?: string
    village?: string
    vehicle?: string
    driver?: string
    variety?: string
    quality?: string
    paymentMethod?: string
    payableType?: string
    search?: string
  }>
}

const statusBadgeStyles: Record<string, string> = {
  PAID: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  PARTIAL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  UNPAID: 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]',
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  await requireAdmin()
  const { tenantId } = await getTenantContext()
  const { t, locale } = await getTranslations()
  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'
  const params = await searchParams
  const currentTab = params.tab || 'PROFIT'
  const currentPeriod = (params.period as ReportPeriod) || 'ALL_TIME'
  const startDate = params.startDate
  const endDate = params.endDate

  // Load contacts and storage locations for filter options
  const [contacts, locations] = await Promise.all([
    db.contact.findMany({
      where: { tenantId },
      select: { id: true, name: true, contactType: true },
      orderBy: { name: 'asc' },
    }),
    db.storageLocation.findMany({
      where: { tenantId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ])

  // Fetch report data for active tab
  let profitData = null
  let salesData = null
  let purchasesData = null
  let stockData = null
  let processingData = null
  let expensesData = null
  let purchaseProfitabilityData = null
  let tripCostData = null
  let supplierData = null
  let villageData = null
  let customerReceivablesData = null
  let rawStockData = null
  let processedStockData = null
  let stockMovementData = null
  let stockTraceabilityData = null
  let processingOutputData = null
  let payablesData = null
  let purchasePaymentData = null
  let salesPaymentData = null
  let unsoldValuationData = null

  if (currentTab === 'PURCHASE_PROFITABILITY') {
    purchaseProfitabilityData = await getPurchaseProfitabilityReport({
      startDate,
      endDate,
      supplierId: params.supplierId,
      village: params.village,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      sourceType: params.sourceType as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      stockState: params.stockState as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      status: params.status as any,
    })
  } else if (currentTab === 'TRIP_COSTS') {
    tripCostData = await getProcurementTripCostReport({
      period: currentPeriod,
      startDate,
      endDate,
      village: params.village,
      vehicle: params.vehicle,
      driver: params.driver,
    })
  } else if (currentTab === 'SUPPLIERS') {
    supplierData = await getSupplierReport({
      period: currentPeriod,
      startDate,
      endDate,
      village: params.village,
      supplierId: params.supplierId,
    })
  } else if (currentTab === 'VILLAGES') {
    villageData = await getVillageProcurementReport({
      period: currentPeriod,
      startDate,
      endDate,
    })
  } else if (currentTab === 'SALES') {
    salesData = await getSalesReport({
      period: currentPeriod,
      startDate,
      endDate,
      customerId: params.customerId,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      paymentStatus: params.paymentStatus as any,
      quality: params.quality,
    })
  } else if (currentTab === 'CUSTOMER_RECEIVABLES') {
    customerReceivablesData = await getCustomerReceivablesReport({
      customerId: params.customerId,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      paymentStatus: params.paymentStatus as any,
    })
  } else if (currentTab === 'PURCHASES') {
    purchasesData = await getPurchasesReport({
      period: currentPeriod,
      startDate,
      endDate,
      supplierId: params.supplierId,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      sourceType: params.sourceType as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      stockState: params.stockState as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      paymentStatus: params.paymentStatus as any,
    })
  } else if (currentTab === 'RAW_STOCK') {
    rawStockData = await getRawStockReport({
      storageLocationId: params.storageLocationId,
      variety: params.variety,
    })
  } else if (currentTab === 'PROCESSED_STOCK') {
    processedStockData = await getProcessedStockReport({
      storageLocationId: params.storageLocationId,
      variety: params.variety,
      quality: params.quality,
    })
  } else if (currentTab === 'STOCK_MOVEMENT') {
    stockMovementData = await getStockMovementReport({
      period: currentPeriod,
      startDate,
      endDate,
      storageLocationId: params.storageLocationId,
      variety: params.variety,
    })
  } else if (currentTab === 'STOCK_TRACEABILITY') {
    stockTraceabilityData = await getAllStockTraceabilitySummary()
  } else if (currentTab === 'STOCK') {
    stockData = await getStockReport({
      storageLocationId: params.storageLocationId,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      stockState: params.stockState as any,
    })
  } else if (currentTab === 'PROCESSING') {
    processingData = await getProcessingReport({
      period: currentPeriod,
      startDate,
      endDate,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      millType: params.millType as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      status: params.status as any,
    })
  } else if (currentTab === 'PROCESSING_OUTPUT') {
    processingOutputData = await getProcessingOutputReport({
      period: currentPeriod,
      startDate,
      endDate,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      millType: params.millType as any,
      variety: params.variety,
    })
  } else if (currentTab === 'EXPENSES') {
    expensesData = await getExpensesReport({
      period: currentPeriod,
      startDate,
      endDate,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      category: params.category as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      paymentStatus: params.paymentStatus as any,
    })
  } else if (currentTab === 'PAYABLES') {
    payablesData = await getPayablesReport({
      period: currentPeriod,
      startDate,
      endDate,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      type: params.payableType as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      paymentStatus: params.paymentStatus as any,
    })
  } else if (currentTab === 'PURCHASE_PAYMENTS') {
    purchasePaymentData = await getPurchasePaymentReport({
      period: currentPeriod,
      startDate,
      endDate,
      supplierId: params.supplierId,
      paymentMethod: params.paymentMethod,
    })
  } else if (currentTab === 'SALES_PAYMENTS') {
    salesPaymentData = await getSalesPaymentReport({
      period: currentPeriod,
      startDate,
      endDate,
      customerId: params.customerId,
      paymentMethod: params.paymentMethod,
    })
  } else if (currentTab === 'UNSOLD_VALUATION') {
    unsoldValuationData = await getUnsoldStockValuationReport()
  } else {
    // Default to PROFIT
    profitData = await getProfitReport({
      period: currentPeriod,
      startDate,
      endDate,
    })
  }

  // 6 Primary Domain Categories
  const categories = [
    {
      id: 'PROCUREMENT',
      label: t.reports.catProcurement,
      defaultTab: 'PURCHASES',
      tabs: [
        { id: 'PURCHASES', label: t.reports.repPurchases },
        { id: 'TRIP_COSTS', label: t.reports.repTripCosts },
        { id: 'SUPPLIERS', label: t.reports.repSuppliers },
        { id: 'VILLAGES', label: t.reports.repVillages },
      ],
    },
    {
      id: 'SALES',
      label: t.reports.catSales,
      defaultTab: 'SALES',
      tabs: [
        { id: 'SALES', label: t.reports.repSales },
        { id: 'CUSTOMER_RECEIVABLES', label: t.reports.repCustomerReceivables },
      ],
    },
    {
      id: 'STOCK',
      label: t.reports.catStock,
      defaultTab: 'RAW_STOCK',
      tabs: [
        { id: 'RAW_STOCK', label: t.reports.repRawStock },
        { id: 'PROCESSED_STOCK', label: t.reports.repProcessedStock },
        { id: 'STOCK_MOVEMENT', label: t.reports.repStockMovement },
        { id: 'STOCK_TRACEABILITY', label: t.reports.repStockTraceability },
        { id: 'STOCK', label: t.reports.tabStock },
      ],
    },
    {
      id: 'PROCESSING',
      label: t.reports.catProcessing,
      defaultTab: 'PROCESSING',
      tabs: [
        { id: 'PROCESSING', label: t.reports.repProcessing },
        { id: 'PROCESSING_OUTPUT', label: t.reports.repProcessingOutput },
      ],
    },
    {
      id: 'FINANCE',
      label: t.reports.catFinance,
      defaultTab: 'PROFIT',
      tabs: [
        { id: 'PROFIT', label: t.reports.repProfit },
        { id: 'PAYABLES', label: t.reports.repPayables },
        { id: 'EXPENSES', label: t.reports.repExpenses },
        { id: 'PURCHASE_PAYMENTS', label: t.reports.repPurchasePayments },
        { id: 'SALES_PAYMENTS', label: t.reports.repSalesPayments },
      ],
    },
    {
      id: 'INSIGHTS',
      label: t.reports.catInsights,
      defaultTab: 'PURCHASE_PROFITABILITY',
      tabs: [
        { id: 'PURCHASE_PROFITABILITY', label: t.reports.repPurchaseProfitability },
        { id: 'UNSOLD_VALUATION', label: t.reports.repUnsoldValuation },
      ],
    },
  ]

  const activeCategory =
    categories.find((cat) => cat.tabs.some((tb) => tb.id === currentTab)) ||
    categories.find((cat) => cat.id === 'FINANCE')!

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:pb-4 print:border-b print:border-[#DDD8C9]">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8943D] bg-[#FAF4E6] px-2.5 py-1 rounded-md border border-[#E8D5AC]">
              {t.reports.operationalIntelligence}
            </span>
            <span className="text-xs text-[#65705F] print:inline hidden">
              {t.reports.generatedAt.replace('{date}', new Date().toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' }))}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#283128] tracking-tight mt-2 flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-[#3F6B3A]" />
            <span>{t.reports.businessReportsTitle}</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F] mt-0.5">
            {t.reports.businessReportsSubtitle}
          </p>
        </div>
      </div>

      {/* Category Level Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none print:hidden">
        {categories.map((cat) => {
          const isCatActive = activeCategory.id === cat.id
          return (
            <Link
              key={cat.id}
              href={`/reports?tab=${cat.defaultTab}&period=${currentPeriod}${startDate ? `&startDate=${startDate}` : ''}${endDate ? `&endDate=${endDate}` : ''}`}
              className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border ${
                isCatActive
                  ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-xs'
                  : 'bg-[#FFFDF7] text-[#65705F] border-[#DDD8C9] hover:bg-[#F7F4EA] hover:text-[#283128]'
              }`}
            >
              {cat.label}
            </Link>
          )
        })}
      </div>

      {/* Sub-report Tabs within Active Category */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#DDD8C9] scrollbar-none print:hidden">
        {activeCategory.tabs.map((tab) => {
          const isActive = currentTab === tab.id
          return (
            <Link
              key={tab.id}
              href={`/reports?tab=${tab.id}&period=${currentPeriod}${startDate ? `&startDate=${startDate}` : ''}${endDate ? `&endDate=${endDate}` : ''}`}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all border-b-2 -mb-[2px] ${
                isActive
                  ? 'border-[#3F6B3A] text-[#3F6B3A] bg-[#FFFDF7]'
                  : 'border-transparent text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA]'
              }`}
            >
              <span>{tab.label}</span>
            </Link>
          )
        })}
      </div>

      {/* Filter Toolbar (Chips, Custom Date, Dropdowns, Print) */}
      <Suspense fallback={<div className="h-16 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl animate-pulse" />}>
        <ReportFilters
          currentTab={currentTab}
          currentPeriod={currentPeriod}
          currentStartDate={startDate}
          currentEndDate={endDate}
          contacts={contacts}
          locations={locations}
        />
      </Suspense>

      {/* ACTIVE TAB 1: PROFIT & OPERATIONAL MARGIN */}
      {currentTab === 'PROFIT' && profitData && (
        <div className="space-y-6">
          {/* Operational Margin Notice Banner */}
          <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-2xl p-4 sm:p-5 text-[#8A5A32] flex items-start gap-3 shadow-xs">
            <Info className="w-5 h-5 text-[#C8943D] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-bold text-[#283128]">
                Operational Business Margin Estimate ({profitData.dateRange.label})
              </p>
              <p className="text-[#65705F] leading-relaxed">
                Computed as <strong>Sales Revenue minus Procurement Costs, Milling Fees, Labour Wages, and Operating Expenses</strong> recorded in the system. As documented in PRD FR-5.5, this is an operational performance indicator for the business owner, not a formal tax/accounting P&L. Unsold stock valuation and processing loss cost treatments are pending confirmation.
              </p>
            </div>
          </div>

          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Net Sales Revenue</span>
                {profitData.sales.returnedDeduction > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] inline-flex items-center gap-1">
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>-₹{profitData.sales.returnedDeduction.toLocaleString('en-IN')} ret.</span>
                  </span>
                )}
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#3F6B3A] mt-1">
                {formatCurrency(profitData.sales.totalRevenue)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] flex items-center justify-between border-t border-[#DDD8C9] pt-2">
                <span>{profitData.sales.salesCount} Invoices</span>
                <span className="font-semibold text-[#283128]">{formatWeight(profitData.sales.totalKgSold)}</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Procurement Costs</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#8A5A32] mt-1">
                {formatCurrency(profitData.procurement.totalCost)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] flex items-center justify-between border-t border-[#DDD8C9] pt-2">
                <span>{profitData.procurement.purchasesCount} Purchases</span>
                <span className="font-semibold text-[#283128]">{formatWeight(profitData.procurement.totalKgPurchased)}</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Operating & Milling Costs</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#283128] mt-1">
                {formatCurrency(profitData.operations.totalExpenses)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] flex items-center justify-between border-t border-[#DDD8C9] pt-2">
                <span>Milling: {formatCurrency(profitData.operations.processingFees)}</span>
                <span>Labour: {formatCurrency(profitData.operations.labourWages)}</span>
              </div>
            </div>

            <div className={`border rounded-2xl p-4 sm:p-5 shadow-xs ${
              profitData.margins.netOperationalMargin >= 0
                ? 'bg-[#F4F8F3] border-[#C6DCC3]'
                : 'bg-[#FDF2F2] border-[#F4C7C7]'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Net Operational Margin</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  profitData.margins.netOperationalMargin >= 0
                    ? 'bg-[#EBF2E8] text-[#3F6B3A]'
                    : 'bg-[#FDF2F2] text-[#B94A4A]'
                }`}>
                  {profitData.margins.netOperationalMarginPercentage}%
                </span>
              </div>
              <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${
                profitData.margins.netOperationalMargin >= 0 ? 'text-[#3F6B3A]' : 'text-[#B94A4A]'
              }`}>
                {formatCurrency(profitData.margins.netOperationalMargin)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2">
                <span>Revenue minus all recorded expenses</span>
              </div>
            </div>
          </div>

          {/* Cash Realization vs Margin Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Cash Realized Analysis */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#3F6B3A]" />
                <span>Cash Realization Analysis</span>
              </h2>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex justify-between items-center py-2 border-b border-[#DDD8C9]">
                  <span className="text-[#65705F]">Cash Collected from Customers</span>
                  <span className="font-bold text-[#3F6B3A]">{formatCurrency(profitData.sales.cashCollected)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-[#DDD8C9]">
                  <span className="text-[#65705F]">Cash Paid to Suppliers</span>
                  <span className="font-semibold text-[#8A5A32]">{formatCurrency(profitData.procurement.cashPaid)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-[#DDD8C9]">
                  <span className="text-[#65705F]">Operating Cash Outflows (Milling, Labour, Paid Expenses)</span>
                  <span className="font-semibold text-[#65705F]">{formatCurrency(profitData.operations.totalCashOutflows - profitData.procurement.cashPaid)}</span>
                </div>
                <div className="flex justify-between items-center py-1 text-[11px] text-[#65705F]">
                  <span>Operating Expenses Incurred vs Paid:</span>
                  <span>{formatCurrency(profitData.operations.operatingExpensesIncurred)} incurred · {formatCurrency(profitData.operations.operatingExpensesPaid)} paid</span>
                </div>
                <div className="flex justify-between items-center pt-2 text-sm sm:text-base font-extrabold">
                  <span className="text-[#283128]">Net Cash Operational Inflow / (Outflow)</span>
                  <span className={profitData.margins.cashRealizedMargin >= 0 ? 'text-[#3F6B3A]' : 'text-[#B94A4A]'}>
                    {formatCurrency(profitData.margins.cashRealizedMargin)}
                  </span>
                </div>
              </div>

              <div className="pt-2 text-xs text-[#65705F] bg-[#F7F4EA] p-3 rounded-xl">
                <p>
                  <strong>Floating Balances:</strong> ₹{profitData.sales.floatingReceivables.toLocaleString('en-IN')} pending to receive · ₹{(profitData.procurement.floatingPayables + profitData.operations.operatingExpensesDue).toLocaleString('en-IN')} pending to pay (₹{profitData.procurement.floatingPayables.toLocaleString('en-IN')} to suppliers + ₹{profitData.operations.operatingExpensesDue.toLocaleString('en-IN')} operating expenses).
                </p>
              </div>
            </div>

            {/* Operating Expense Breakdown */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#C8943D]" />
                <span>Recorded Expense Breakdown</span>
              </h2>

              {profitData.expenseBreakdown.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#65705F]">
                  No operational expenses recorded for this period.
                </div>
              ) : (
                <div className="space-y-3">
                  {profitData.expenseBreakdown.map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between text-xs sm:text-sm">
                        <span className="font-semibold text-[#283128]">{item.label}</span>
                        <span className="font-bold text-[#65705F]">{formatCurrency(item.amount)}</span>
                      </div>
                      <div className="w-full bg-[#F7F4EA] rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-[#3F6B3A] h-2 rounded-full"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (item.amount /
                                  (profitData.procurement.totalCost + profitData.operations.totalExpenses || 1)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE TAB: PURCHASE-TO-SALE PROFITABILITY & TRACEABILITY REPORT */}
      {currentTab === 'PURCHASE_PROFITABILITY' && purchaseProfitabilityData && (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Lots Evaluated</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {purchaseProfitabilityData.summary.count}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Purchase lots</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A5A32]">Total Investment</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {formatCurrency(purchaseProfitabilityData.summary.totalInvestment)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Lot + Freight + Milling</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6B3A]">Realized Revenue</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#3F6B3A] mt-1">
                {formatCurrency(purchaseProfitabilityData.summary.totalRevenue)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Net of sales returns</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#283128]">Realized Profit</span>
              <p
                className={cn(
                  'text-xl sm:text-2xl font-extrabold mt-1',
                  purchaseProfitabilityData.summary.totalRealizedProfit >= 0 ? 'text-[#3F6B3A]' : 'text-rose-600'
                )}
              >
                {purchaseProfitabilityData.summary.totalRealizedProfit >= 0 ? '+' : ''}
                {formatCurrency(purchaseProfitabilityData.summary.totalRealizedProfit)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">From sold stock</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8943D]">Est. Unsold Stock</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#C8943D] mt-1">
                {formatCurrency(purchaseProfitabilityData.summary.totalEstimatedRemainingValue)}
              </p>
              <p className="text-[11px] text-[#8A5A32] mt-1 italic">At market price</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6B3A]">Projected Return</span>
              <p
                className={cn(
                  'text-xl sm:text-2xl font-extrabold mt-1',
                  purchaseProfitabilityData.summary.overallProjectedNetReturn >= 0 ? 'text-[#3F6B3A]' : 'text-rose-600'
                )}
              >
                {purchaseProfitabilityData.summary.overallProjectedNetReturn >= 0 ? '+' : ''}
                {formatCurrency(purchaseProfitabilityData.summary.overallProjectedNetReturn)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Realized + Est. Unsold</p>
            </div>
          </div>

          {/* Business & Accounting Principle Notice */}
          <div className="bg-[#FAF4E6]/50 border border-[#E8D5AC] rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-[#65705F]">
            <Info className="w-4 h-4 text-[#C8943D] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#283128]">Purchase Profitability &amp; Traceability Standards: </span>
              Realized profit strictly reflects completed sales minus the actual cost of the sold portion. Unsold stock valuation is an estimate calculated from current market price ranges and is NOT recognized as realized profit. Cash settlement statuses (farmer payables and customer receivables) track liquidity separately from business profit.
            </div>
          </div>

          {/* Detailed Purchases Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-3 mb-4">
              <div>
                <h2 className="text-sm font-bold text-[#283128]">Purchase Lots Profitability Analysis</h2>
                <p className="text-xs text-[#65705F] mt-0.5">
                  Showing {purchaseProfitabilityData.results.length} purchase records matching active filters.
                </p>
              </div>
            </div>

            {purchaseProfitabilityData.results.length === 0 ? (
              <div className="text-center py-12 text-[#65705F]">
                <Scale className="w-10 h-10 text-[#DDD8C9] mx-auto mb-3" />
                <p className="font-bold text-[#283128]">No purchase profitability records found</p>
                <p className="text-xs mt-1">Try selecting a different date range, supplier, or status filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF4E6] text-[#65705F] font-bold uppercase text-[10px] tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="p-3">Purchase #</th>
                      <th className="p-3">Date &amp; Village</th>
                      <th className="p-3">Supplier / Channel</th>
                      <th className="p-3 text-right">Volume (KG / Bags)</th>
                      <th className="p-3 text-right">Investment</th>
                      <th className="p-3 text-right">Revenue</th>
                      <th className="p-3 text-right">Realized Profit</th>
                      <th className="p-3 text-right">Est. Unsold</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60">
                    {purchaseProfitabilityData.results.map((r) => (
                      <tr key={r.purchase.id} className="hover:bg-[#FAF4E6]/20 transition-colors">
                        <td className="p-3 font-mono font-bold text-[#C8943D]">
                          <Link
                            href={`/purchases/${r.purchase.id}/profitability`}
                            className="hover:underline"
                          >
                            {r.purchase.purchaseNumber}
                          </Link>
                        </td>
                        <td className="p-3 text-[#65705F]">
                          {new Date(r.purchase.purchaseDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                          <span className="block text-[11px] text-[#283128] font-medium">
                            {r.purchase.village}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-[#283128] block">{r.purchase.supplierName}</span>
                          <span className="text-[10px] text-[#65705F] uppercase font-mono">
                            {r.purchase.sourceType.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <span className="font-bold text-[#283128] block">
                            {r.purchase.totalWeightKg.toLocaleString('en-IN')} KG
                          </span>
                          <span className="text-[11px] text-[#65705F]">
                            {r.purchase.equivalentBags} bags ({r.purchase.referenceBagWeightKg}kg ref)
                          </span>
                        </td>
                        <td className="p-3 text-right font-bold text-[#283128]">
                          {formatCurrency(r.investmentSummary.totalApplicableInvestment)}
                        </td>
                        <td className="p-3 text-right font-bold text-[#3F6B3A]">
                          {formatCurrency(r.salesSummary.totalRealizedRevenue)}
                        </td>
                        <td className="p-3 text-right font-black">
                          <span
                            className={
                              r.profitability.realizedProfit >= 0 ? 'text-[#3F6B3A]' : 'text-rose-600'
                            }
                          >
                            {r.profitability.realizedProfit >= 0 ? '+' : ''}
                            {formatCurrency(r.profitability.realizedProfit)}
                          </span>
                          {r.profitability.profitMarginPercent !== null && (
                            <span className="block text-[10px] text-[#65705F]">
                              ({r.profitability.profitMarginPercent}%)
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right font-bold text-[#C8943D]">
                          {r.profitability.estimatedRemainingStockValue > 0
                            ? `≈ ${formatCurrency(r.profitability.estimatedRemainingStockValue)}`
                            : '—'}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded text-[10px] font-bold border uppercase inline-block',
                              r.profitability.isFullySold
                                ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                                : r.profitability.isPartiallySold
                                ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                                : 'bg-gray-50 text-gray-700 border-gray-200'
                            )}
                          >
                            {r.profitability.statusLabel}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <Link
                            href={`/purchases/${r.purchase.id}/profitability`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FAF4E6] text-[#3F6B3A] border border-[#DDD8C9] hover:bg-[#F3E7C9] transition-all"
                          >
                            <span>Trace</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TAB: PROCUREMENT TRIP COST ANALYSIS REPORT */}
      {currentTab === 'TRIP_COSTS' && tripCostData && (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Trips Evaluated</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {tripCostData.totals.tripsCount}
              </p>
              <p className="text-xs text-[#65705F] mt-1">{tripCostData.totals.totalPurchasesCount} purchases</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Sourced Volume</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {formatWeight(tripCostData.totals.totalWeightKg)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">
                {tripCostData.totals.totalReferenceBags.toLocaleString('en-IN')} bags (43kg ref)
              </p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A5A32]">Total Purchase Value</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#8A5A32] mt-1">
                {formatCurrency(tripCostData.totals.totalPurchaseValue)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Raw groundnut cost</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#283128]">Trip Operating Costs</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {formatCurrency(tripCostData.totals.totalTripCost)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">
                Hire, fuel, driver, labour
              </p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6B3A]">Trip Cost / KG</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#3F6B3A] mt-1">
                ₹{tripCostData.totals.overallCostPerKg}
                <span className="text-xs font-semibold text-[#65705F]"> / KG</span>
              </p>
              <p className="text-xs text-[#65705F] mt-1">
                ₹{Math.round(tripCostData.totals.overallCostPerKg * 43)} / 43kg bag
              </p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B94A4A]">Unsettled Liabilities</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#B94A4A] mt-1">
                {formatCurrency(tripCostData.totals.totalOutstandingDue)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Due in Money / To Pay</p>
            </div>
          </div>

          {/* Business Policy Banner */}
          <div className="bg-[#FAF4E6]/60 border border-[#E8D5AC] rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-[#65705F]">
            <Info className="w-4 h-4 text-[#C8943D] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#283128]">Procurement Trip Cost Analysis Principles: </span>
              Shows the real operational overheads incurred to source groundnuts directly from villages (vehicle hire, fuel, driver bhatta, and hamali loading labour). Groundnut purchase price is strictly segregated from operating transport expenses. In trips with multiple farmer purchases, trip overheads are shown at the trip level rather than through artificial cost-allocation formulas. Unpaid operating expenses are tracked as liabilities in Money / To Pay.
            </div>
          </div>

          {/* Detailed Trips Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9] pb-3 mb-4">
              <div>
                <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                  Procurement Trips &amp; Transport Analysis ({tripCostData.trips.length})
                </h2>
                <p className="text-xs text-[#65705F] mt-0.5">
                  Period: {tripCostData.dateRange.label}
                </p>
              </div>
              <Link
                href="/purchases/trips"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#3F6B3A] bg-[#FAF4E6] border border-[#DDD8C9] rounded-xl hover:bg-[#F3E7C9] transition-colors"
              >
                <span>Manage Trips</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            {tripCostData.trips.length === 0 ? (
              <div className="text-center py-12 text-[#65705F]">
                <Truck className="w-10 h-10 text-[#DDD8C9] mx-auto mb-3" />
                <p className="font-bold text-[#283128]">No procurement trips found</p>
                <p className="text-xs mt-1">Try selecting a different date range or clearing village/vehicle filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#FAF4E6] text-[#65705F] font-bold uppercase text-[10px] tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="p-3">Trip # &amp; Date</th>
                      <th className="p-3">Village</th>
                      <th className="p-3">Vehicle &amp; Driver</th>
                      <th className="p-3 text-right">Volume (KG / 43kg Bags)</th>
                      <th className="p-3 text-right">Purchase Value</th>
                      <th className="p-3 text-right">Vehicle Cost</th>
                      <th className="p-3 text-right">Labour Hamali</th>
                      <th className="p-3 text-right">Other Costs</th>
                      <th className="p-3 text-right font-extrabold text-[#283128]">Total Trip Cost</th>
                      <th className="p-3 text-right text-[#3F6B3A]">Cost / KG</th>
                      <th className="p-3 text-right text-[#B94A4A]">Outstanding Due</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]/60">
                    {tripCostData.trips.map((r) => (
                      <tr key={r.id} className="hover:bg-[#FAF4E6]/20 transition-colors">
                        <td className="p-3 font-mono font-bold text-[#3F6B3A] whitespace-nowrap">
                          <Link href={`/purchases/trips/${r.id}`} className="hover:underline">
                            {r.tripNumber}
                          </Link>
                          <span className="block text-[11px] font-normal text-[#65705F]">
                            {new Date(r.tripDate).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-[#283128] whitespace-nowrap">
                          {r.village}
                        </td>
                        <td className="p-3 text-[#65705F]">
                          <span className="font-semibold text-[#283128] block">{r.vehicle || '—'}</span>
                          <span className="text-[11px] text-[#65705F]">Driver: {r.driver || '—'}</span>
                        </td>
                        <td className="p-3 text-right">
                          <span className="font-bold text-[#283128] block">
                            {r.totalWeightKg.toLocaleString('en-IN')} KG
                          </span>
                          <span className="text-[11px] text-[#65705F]">
                            {r.totalReferenceBags} bags (43kg)
                          </span>
                        </td>
                        <td className="p-3 text-right font-semibold text-[#8A5A32]">
                          {formatCurrency(r.totalPurchaseValue)}
                        </td>
                        <td className="p-3 text-right font-medium text-[#283128]">
                          {r.vehicleCost > 0 ? formatCurrency(r.vehicleCost) : '—'}
                        </td>
                        <td className="p-3 text-right font-medium text-[#283128]">
                          {r.workerCost > 0 ? formatCurrency(r.workerCost) : '—'}
                        </td>
                        <td className="p-3 text-right font-medium text-[#65705F]">
                          {r.otherCost > 0 ? formatCurrency(r.otherCost) : '—'}
                        </td>
                        <td className="p-3 text-right font-extrabold text-[#283128] whitespace-nowrap">
                          {formatCurrency(r.totalTripCost)}
                        </td>
                        <td className="p-3 text-right font-black text-[#3F6B3A] whitespace-nowrap">
                          ₹{r.costPerKg}
                          <span className="text-[10px] font-normal text-[#65705F] block">
                            ₹{Math.round(r.costPerKg * 43)}/bag
                          </span>
                        </td>
                        <td className="p-3 text-right font-bold text-[#B94A4A] whitespace-nowrap">
                          {r.outstandingDue > 0 ? formatCurrency(r.outstandingDue) : '—'}
                        </td>
                        <td className="p-3 text-center">
                          <Link
                            href={`/purchases/trips/${r.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FAF4E6] text-[#3F6B3A] border border-[#DDD8C9] hover:bg-[#F3E7C9] transition-all"
                          >
                            <span>View</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={3} className="p-3">TOTAL ({tripCostData.totals.tripsCount} trips)</td>
                      <td className="p-3 text-right">
                        <span>{formatWeight(tripCostData.totals.totalWeightKg)}</span>
                        <span className="block text-[10px] text-[#65705F] font-normal">{tripCostData.totals.totalReferenceBags} bags (43kg)</span>
                      </td>
                      <td className="p-3 text-right text-[#8A5A32]">{formatCurrency(tripCostData.totals.totalPurchaseValue)}</td>
                      <td className="p-3 text-right">{formatCurrency(tripCostData.totals.totalVehicleCost)}</td>
                      <td className="p-3 text-right">{formatCurrency(tripCostData.totals.totalWorkerCost)}</td>
                      <td className="p-3 text-right text-[#65705F]">{formatCurrency(tripCostData.totals.totalOtherCost)}</td>
                      <td className="p-3 text-right text-[#283128]">{formatCurrency(tripCostData.totals.totalTripCost)}</td>
                      <td className="p-3 text-right text-[#3F6B3A]">₹{tripCostData.totals.overallCostPerKg}/kg</td>
                      <td className="p-3 text-right text-[#B94A4A]">{formatCurrency(tripCostData.totals.totalOutstandingDue)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TAB 2: SALES REPORT */}
      {currentTab === 'SALES' && salesData && (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Gross Sales</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {formatCurrency(salesData.totals.grossAmount)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">{salesData.totals.salesCount} Invoices</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Returned Deductions</span>
              <p className={`text-xl sm:text-2xl font-extrabold mt-1 ${salesData.totals.returnedAmount > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
                {salesData.totals.returnedAmount > 0 ? `-${formatCurrency(salesData.totals.returnedAmount)}` : '₹0'}
              </p>
              <p className="text-xs text-[#65705F] mt-1">
                {salesData.returns.length} Returns · {salesData.totals.returnedBags} Bags
              </p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Net Billable Sales</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#3F6B3A] mt-1">
                {formatCurrency(salesData.totals.totalAmount)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Settlement Total</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Amount Received</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#3F6B3A] mt-1">
                {formatCurrency(salesData.totals.amountReceived)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Cash Inflow</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Outstanding Due</span>
              <p className={`text-xl sm:text-2xl font-extrabold mt-1 ${salesData.totals.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
                {formatCurrency(salesData.totals.amountDue)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">To Receive</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Net Volume</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {formatWeight(salesData.totals.totalKg)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">{salesData.totals.totalBags.toLocaleString('en-IN')} Bags (50kg)</p>
            </div>
          </div>

          {/* Breakdowns: Customers & Grades */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* By Customer */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider flex items-center justify-between">
                <span>Top Customers by Sales Value</span>
                <span className="text-[11px] text-[#65705F] font-normal">{salesData.customerBreakdown.length} active</span>
              </h2>
              {salesData.customerBreakdown.length === 0 ? (
                <p className="text-xs text-[#65705F] py-4 text-center">No sales records in this period.</p>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {salesData.customerBreakdown.slice(0, 6).map((c) => (
                    <div key={c.customerId} className="flex items-center justify-between p-2.5 bg-[#F7F4EA] rounded-xl text-xs">
                      <div>
                        <p className="font-bold text-[#283128]">{c.customerName}</p>
                        <p className="text-[10px] text-[#65705F]">{c.salesCount} sales · {formatWeight(c.totalKg)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-[#3F6B3A]">{formatCurrency(c.totalAmount)}</p>
                        {c.amountDue > 0 && (
                          <p className="text-[10px] font-semibold text-[#B94A4A]">Due: {formatCurrency(c.amountDue)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* By Quality Grade */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider flex items-center justify-between">
                <span>Sales by Quality & Size Grade</span>
                <span className="text-[11px] text-[#65705F] font-normal">{salesData.gradeBreakdown.length} grades</span>
              </h2>
              {salesData.gradeBreakdown.length === 0 ? (
                <p className="text-xs text-[#65705F] py-4 text-center">No grade data in this period.</p>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {salesData.gradeBreakdown.map((g) => (
                    <div key={g.gradeKey} className="flex items-center justify-between p-2.5 bg-[#F7F4EA] rounded-xl text-xs">
                      <div>
                        <p className="font-bold text-[#283128]">{g.quality} ({g.sizeGrade})</p>
                        <p className="text-[10px] text-[#65705F]">{g.totalBags.toLocaleString('en-IN')} Bags</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#283128]">{formatWeight(g.totalKg)}</p>
                        <p className="text-[10px] text-[#3F6B3A] font-semibold">{formatCurrency(g.totalAmount)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* DEDICATED SECTION: RETURNED STOCK & DEDUCTIONS LEDGER */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
                    <span>Returned Stock & Deductions Ledger</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                      {salesData.returns.length} {salesData.returns.length === 1 ? 'Record' : 'Records'}
                    </span>
                  </h2>
                  <p className="text-xs text-[#65705F]">
                    Audit trail of returned stock, restocked godown locations, and monetary bill deductions
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block">Total Return Deductions</span>
                <span className="text-base font-extrabold text-[#B94A4A]">
                  {salesData.totals.returnedAmount > 0 ? `-${formatCurrency(salesData.totals.returnedAmount)}` : '₹0'}
                </span>
              </div>
            </div>

            {salesData.returns.length === 0 ? (
              <div className="p-8 text-center text-[#65705F] space-y-1">
                <CheckCircle2 className="w-6 h-6 text-[#3F6B3A] mx-auto opacity-70" />
                <p className="text-xs font-semibold text-[#283128]">No sales returns recorded for this period.</p>
                <p className="text-[11px] text-[#65705F]">All customer dispatches were accepted without return deductions.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Return #</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Sale Invoice</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Variety / Quality / Grade</th>
                      <th className="p-3 text-right">Returned Weight</th>
                      <th className="p-3 text-right">Eq. Bags</th>
                      <th className="p-3 text-right">Sold Rate / Bag</th>
                      <th className="p-3 text-right">Deducted Amount</th>
                      <th className="p-3">Restocked In</th>
                      <th className="p-3">Reason & User</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {salesData.returns.map((ret) => (
                      <tr key={ret.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 font-bold text-[#283128] whitespace-nowrap">
                          {ret.returnNumber}
                        </td>
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          {new Date(ret.returnDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                        <td className="p-3 font-bold text-[#3F6B3A] whitespace-nowrap">
                          <Link href={`/sales/${ret.saleId}`} className="hover:underline flex items-center gap-1">
                            <span>{ret.saleNumber}</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </Link>
                        </td>
                        <td className="p-3 font-semibold text-[#283128]">{ret.customerName}</td>
                        <td className="p-3 text-[#65705F]">
                          <span className="font-medium text-[#283128]">{ret.quality}</span> · {ret.sizeGrade} ({ret.variety})
                        </td>
                        <td className="p-3 text-right font-semibold text-[#283128]">
                          {formatWeight(ret.quantityKg)}
                        </td>
                        <td className="p-3 text-right text-[#C8943D] font-bold">
                          {ret.equivalentBags}
                        </td>
                        <td className="p-3 text-right text-[#65705F]">
                          {formatCurrency(ret.ratePerBag)}
                        </td>
                        <td className="p-3 text-right font-extrabold text-[#B94A4A] whitespace-nowrap">
                          -{formatCurrency(ret.deductedAmount)}
                        </td>
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F4EA] border border-[#DDD8C9] text-[11px] font-medium text-[#283128]">
                            <Warehouse className="w-3 h-3 text-[#3F6B3A]" />
                            <span>{ret.destinationLocationName}</span>
                          </span>
                        </td>
                        <td className="p-3 text-[#65705F]">
                          <p className="font-medium text-[#283128] line-clamp-1">{ret.reason}</p>
                          <p className="text-[10px] text-[#65705F]">By {ret.userName}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={5} className="p-3">TOTAL RETURN DEDUCTIONS</td>
                      <td className="p-3 text-right">{formatWeight(salesData.totals.returnedKg)}</td>
                      <td className="p-3 text-right text-[#C8943D]">{salesData.totals.returnedBags.toLocaleString('en-IN')}</td>
                      <td></td>
                      <td className="p-3 text-right text-[#B94A4A]">-{formatCurrency(salesData.totals.returnedAmount)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Detailed Sales Data Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                Sales Transaction Records ({salesData.sales.length})
              </h2>
              <span className="text-xs text-[#65705F]">Period: {salesData.dateRange.label}</span>
            </div>

            {salesData.sales.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <AlertCircle className="w-8 h-8 text-[#C8943D] mx-auto opacity-70" />
                <p className="text-sm font-semibold">No sales found for this period or filter.</p>
                <p className="text-xs">Adjust your date range or clear customer filters above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Invoice #</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Grades</th>
                      <th className="p-3 text-right">Net KG</th>
                      <th className="p-3 text-right">Bags</th>
                      <th className="p-3 text-right">Net Amount</th>
                      <th className="p-3 text-right">Received</th>
                      <th className="p-3 text-right">Due</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {salesData.sales.map((row) => (
                      <tr key={row.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 font-bold text-[#3F6B3A]">
                          <Link href={`/sales/${row.id}`} className="hover:underline flex items-center gap-1">
                            <span>{row.saleNumber}</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </Link>
                        </td>
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          {new Date(row.saleDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                        <td className="p-3 font-semibold text-[#283128]">{row.customerName}</td>
                        <td className="p-3 text-[#65705F]">{row.gradesSummary}</td>
                        <td className="p-3 text-right font-semibold text-[#283128]">{formatWeight(row.totalWeightKg)}</td>
                        <td className="p-3 text-right text-[#65705F]">{row.totalBags}</td>
                        <td className="p-3 text-right font-bold text-[#283128]">
                          <div>{formatCurrency(row.totalAmount)}</div>
                          {row.hasReturns && (
                            <div className="text-[10px] font-normal text-[#65705F] whitespace-nowrap mt-0.5">
                              <span className="line-through">₹{row.grossAmount.toLocaleString('en-IN')}</span>{' '}
                              <span className="text-[#B94A4A] font-bold">-₹{row.returnedAmount.toLocaleString('en-IN')} ret.</span>
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-right text-[#3F6B3A] font-semibold">{formatCurrency(row.amountPaid)}</td>
                        <td className="p-3 text-right">
                          <span className={row.amountDue > 0 ? 'font-bold text-[#B94A4A]' : 'text-[#65705F]'}>
                            {formatCurrency(row.amountDue)}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyles[row.paymentStatus] || 'bg-stone-100 text-stone-600'}`}>
                            {row.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={4} className="p-3">TOTAL ({salesData.totals.salesCount} sales)</td>
                      <td className="p-3 text-right">{formatWeight(salesData.totals.totalKg)}</td>
                      <td className="p-3 text-right">{salesData.totals.totalBags.toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right">
                        <div>{formatCurrency(salesData.totals.totalAmount)}</div>
                        {salesData.totals.returnedAmount > 0 && (
                          <div className="text-[10px] font-normal text-[#65705F]">
                            Net (-₹{salesData.totals.returnedAmount.toLocaleString('en-IN')})
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-right text-[#3F6B3A]">{formatCurrency(salesData.totals.amountReceived)}</td>
                      <td className="p-3 text-right text-[#B94A4A]">{formatCurrency(salesData.totals.amountDue)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TAB 3: PURCHASES REPORT */}
      {currentTab === 'PURCHASES' && purchasesData && (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Total Purchases</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#8A5A32] mt-1">
                {formatCurrency(purchasesData.totals.totalAmount)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">{purchasesData.totals.purchasesCount} Transactions</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Amount Paid</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#3F6B3A] mt-1">
                {formatCurrency(purchasesData.totals.amountPaid)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Paid to Suppliers</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Outstanding Due</span>
              <p className={`text-xl sm:text-2xl font-extrabold mt-1 ${purchasesData.totals.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
                {formatCurrency(purchasesData.totals.amountDue)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Supplier Payables</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Total Weight</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
                {formatWeight(purchasesData.totals.totalKg)}
              </p>
              <p className="text-xs text-[#65705F] mt-1">Physical Inflow</p>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Equivalent Bags</span>
              <p className="text-xl sm:text-2xl font-extrabold text-[#C8943D] mt-1">
                {purchasesData.totals.totalBags.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#65705F] mt-1">43kg (Raw) / 50kg (Proc)</p>
            </div>
          </div>

          {/* Breakdowns: Sources & Stock Types */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* By Procurement Source */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider">
                Procurement by Sourcing Channel
              </h2>
              <div className="space-y-2.5">
                {purchasesData.sourceBreakdown.map((s) => (
                  <div key={s.sourceType} className="flex items-center justify-between p-3 bg-[#F7F4EA] rounded-xl text-xs">
                    <div>
                      <p className="font-bold text-[#283128]">{s.label}</p>
                      <p className="text-[10px] text-[#65705F]">{s.purchasesCount} purchases · {formatWeight(s.totalKg)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-[#8A5A32]">{formatCurrency(s.totalAmount)}</p>
                      <p className="text-[10px] text-[#65705F]">{s.totalBags.toLocaleString('en-IN')} Bags</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* By Stock State (Raw vs Processed) */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
              <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider">
                Purchases by Stock Classification
              </h2>
              <div className="space-y-2.5">
                {purchasesData.stateBreakdown.map((st) => (
                  <div key={st.stockState} className="flex items-center justify-between p-3 bg-[#F7F4EA] rounded-xl text-xs">
                    <div>
                      <p className="font-bold text-[#283128]">{st.label}</p>
                      <p className="text-[10px] text-[#65705F]">{st.purchasesCount} lots · {formatWeight(st.totalKg)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-[#3F6B3A]">{formatCurrency(st.totalAmount)}</p>
                      <p className="text-[10px] text-[#C8943D] font-bold">
                        {st.totalBags.toLocaleString('en-IN')} Bags ({st.stockState === 'RAW' ? '43kg basis' : '50kg basis'})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Detailed Purchases Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                Procurement Patti Records ({purchasesData.purchases.length})
              </h2>
              <span className="text-xs text-[#65705F]">Period: {purchasesData.dateRange.label}</span>
            </div>

            {purchasesData.purchases.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <AlertCircle className="w-8 h-8 text-[#C8943D] mx-auto opacity-70" />
                <p className="text-sm font-semibold">No purchases found for this period or filter.</p>
                <p className="text-xs">Adjust your date range or supplier filters above.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Patti #</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Supplier / Party</th>
                      <th className="p-3">Type</th>
                      <th className="p-3 text-right">Net KG</th>
                      <th className="p-3 text-right">Ref Basis</th>
                      <th className="p-3 text-right">Equiv Bags</th>
                      <th className="p-3 text-right">Rate / Bag</th>
                      <th className="p-3 text-right">Total Amount</th>
                      <th className="p-3 text-right">Paid</th>
                      <th className="p-3 text-right">Due</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {purchasesData.purchases.map((row) => (
                      <tr key={row.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 font-bold text-[#3F6B3A]">
                          <Link href={`/purchases/${row.id}`} className="hover:underline flex items-center gap-1">
                            <span>{row.purchaseNumber}</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </Link>
                        </td>
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          {new Date(row.purchaseDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-[#283128]">{row.supplierName}</p>
                          {row.brokerName && (
                            <p className="text-[10px] text-[#65705F]">via {row.brokerName}</p>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            row.stockState === 'PROCESSED'
                              ? 'bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]'
                              : 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                          }`}>
                            {row.stockState === 'PROCESSED' ? 'Processed' : 'Raw Pods'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-semibold text-[#283128]">{formatWeight(row.totalWeightKg)}</td>
                        <td className="p-3 text-right text-[#65705F]">{row.referenceBagWeightKg} kg</td>
                        <td className="p-3 text-right font-bold text-[#C8943D]">{row.equivalentBags}</td>
                        <td className="p-3 text-right text-[#65705F]">{formatCurrency(row.ratePerBag)}</td>
                        <td className="p-3 text-right font-bold text-[#283128]">{formatCurrency(row.totalAmount)}</td>
                        <td className="p-3 text-right text-[#3F6B3A] font-semibold">{formatCurrency(row.amountPaid)}</td>
                        <td className="p-3 text-right">
                          <span className={row.amountDue > 0 ? 'font-bold text-[#B94A4A]' : 'text-[#65705F]'}>
                            {formatCurrency(row.amountDue)}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyles[row.paymentStatus] || 'bg-stone-100 text-stone-600'}`}>
                            {row.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={4} className="p-3">TOTAL ({purchasesData.totals.purchasesCount} purchases)</td>
                      <td className="p-3 text-right">{formatWeight(purchasesData.totals.totalKg)}</td>
                      <td></td>
                      <td className="p-3 text-right">{purchasesData.totals.totalBags.toLocaleString('en-IN')}</td>
                      <td></td>
                      <td className="p-3 text-right">{formatCurrency(purchasesData.totals.totalAmount)}</td>
                      <td className="p-3 text-right text-[#3F6B3A]">{formatCurrency(purchasesData.totals.amountPaid)}</td>
                      <td className="p-3 text-right text-[#B94A4A]">{formatCurrency(purchasesData.totals.amountDue)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TAB 4: CURRENT STOCK REPORT */}
      {currentTab === 'STOCK' && stockData && (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6B3A]">Raw Groundnuts (Pods)</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#283128] mt-1">
                {formatWeight(stockData.totals.totalRawKg)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Equivalent Units</span>
                <span className="font-bold text-[#C8943D]">{stockData.totals.totalRawBags.toLocaleString('en-IN')} bags (43kg)</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8943D]">Processed Kernels (Seeds)</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#283128] mt-1">
                {formatWeight(stockData.totals.totalProcessedKg)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Equivalent Units</span>
                <span className="font-bold text-[#3F6B3A]">{stockData.totals.totalProcessedBags.toLocaleString('en-IN')} bags (50kg)</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Total Physical Stock</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#3F6B3A] mt-1">
                {formatWeight(stockData.totals.totalCombinedKg)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2">
                <span>Authoritative weight in kilograms</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Active Storage Godowns</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#8A5A32] mt-1">
                {stockData.totals.locationsCount} Rooms
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2">
                <span>{stockData.totals.totalActiveLots} distinct stock lots</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8943D]">Est. Market Valuation</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                  Unsold Only
                </span>
              </div>
              <p className="text-lg sm:text-xl font-extrabold text-[#283128] mt-1 truncate">
                {stockData.totals.totalMinValuation && stockData.totals.totalMaxValuation ? (
                  `₹${(stockData.totals.totalMinValuation / 100000).toFixed(2)}L – ₹${(stockData.totals.totalMaxValuation / 100000).toFixed(2)}L`
                ) : (
                  'Price Pending'
                )}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Priced Lots</span>
                <span className="font-bold text-[#3F6B3A]">
                  {stockData.totals.valuedLotsCount || 0} / {stockData.totals.totalActiveLots} lots
                </span>
              </div>
            </div>
          </div>

          {/* Godown / Storage Room Distribution */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider flex items-center gap-2">
              <Warehouse className="w-4 h-4 text-[#3F6B3A]" />
              <span>Current Stock by Storage Godown / Room</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {stockData.locationBreakdown.map((loc) => (
                <div key={loc.locationId} className="p-3.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-[#283128] text-sm">{loc.locationName}</p>
                    <span className="font-extrabold text-[#3F6B3A] text-xs">{formatWeight(loc.totalKg)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] border-t border-[#E8D5AC] pt-2">
                    <div>
                      <span className="text-[#65705F] block">Raw Pods</span>
                      <span className="font-semibold text-[#283128]">{formatWeight(loc.rawKg)}</span>
                      <span className="text-[10px] text-[#C8943D] block">({loc.rawBags} b)</span>
                    </div>
                    <div>
                      <span className="text-[#65705F] block">Processed</span>
                      <span className="font-semibold text-[#283128]">{formatWeight(loc.processedKg)}</span>
                      <span className="text-[10px] text-[#3F6B3A] block">({loc.processedBags} b)</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Stock Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                Live Inventory Breakdown ({stockData.stockItems.length} active lots)
              </h2>
              <span className="text-xs text-[#65705F]">Authoritative Physical KG</span>
            </div>

            {stockData.stockItems.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <Warehouse className="w-8 h-8 text-[#3F6B3A] mx-auto opacity-70" />
                <p className="text-sm font-semibold">No active inventory records found.</p>
                <p className="text-xs">Purchased or processed groundnuts will appear here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Storage Location</th>
                      <th className="p-3">Classification</th>
                      <th className="p-3">Variety</th>
                      <th className="p-3">Quality / Size Grade</th>
                      <th className="p-3 text-right">Physical Quantity</th>
                      <th className="p-3 text-right">Equivalent Bags</th>
                      <th className="p-3 text-right">Market Price / Bag</th>
                      <th className="p-3 text-right">Estimated Value (₹)</th>
                      <th className="p-3">Traceability / Source</th>
                      <th className="p-3 text-right">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {stockData.stockItems.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 font-semibold text-[#283128]">{item.locationName}</td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                            item.status === 'PROCESSED'
                              ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                              : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                          }`}>
                            {item.status === 'PROCESSED' ? 'Processed Kernels' : 'Raw Pods'}
                          </span>
                        </td>
                        <td className="p-3 text-[#283128]">{item.variety}</td>
                        <td className="p-3 text-[#65705F]">
                          {item.quality || item.sizeGrade
                            ? `${item.quality || ''} ${item.sizeGrade ? `(${item.sizeGrade})` : ''}`
                            : 'Standard Unprocessed'}
                        </td>
                        <td className="p-3 text-right font-extrabold text-[#283128]">{formatWeight(item.quantityKg)}</td>
                        <td className="p-3 text-right font-bold text-[#C8943D]">
                          {item.equivalentBags} {item.status === 'RAW' ? '(43kg)' : '(50kg)'}
                        </td>
                        <td className="p-3 text-right font-medium text-[#283128] whitespace-nowrap">
                          {item.marketPriceRange ? (
                            <span>₹{item.marketPriceRange.min.toLocaleString('en-IN')} – ₹{item.marketPriceRange.max.toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-[11px] text-[#8A5A32] italic">Unavailable</span>
                          )}
                        </td>
                        <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                          {item.estimatedValuation ? (
                            <span>₹{item.estimatedValuation.min.toLocaleString('en-IN')} – ₹{item.estimatedValuation.max.toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-[#8A5A32]">—</span>
                          )}
                        </td>
                        <td className="p-3 text-[#65705F] max-w-xs truncate" title={item.sourceInfo}>
                          {item.sourceInfo}
                        </td>
                        <td className="p-3 text-right text-[#65705F] whitespace-nowrap">
                          {new Date(item.lastUpdated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={4} className="p-3">TOTAL ACTIVE STOCK</td>
                      <td className="p-3 text-right text-[#3F6B3A]">{formatWeight(stockData.totals.totalCombinedKg)}</td>
                      <td className="p-3 text-right text-[#C8943D]">
                        {(stockData.totals.totalRawBags + stockData.totals.totalProcessedBags).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 text-right text-[11px] text-[#65705F]">Est. Range:</td>
                      <td className="p-3 text-right text-[#3F6B3A] whitespace-nowrap">
                        {stockData.totals.totalMinValuation && stockData.totals.totalMaxValuation ? (
                          <span>₹{stockData.totals.totalMinValuation.toLocaleString('en-IN')} – ₹{stockData.totals.totalMaxValuation.toLocaleString('en-IN')}</span>
                        ) : '—'}
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TAB 5: PROCESSING REPORT */}
      {currentTab === 'PROCESSING' && processingData && (
        <div className="space-y-6">
          {/* Business Rule Notice */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 text-[#283128] flex items-start gap-3 shadow-xs">
            <Scale className="w-5 h-5 text-[#3F6B3A] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-bold text-[#283128]">
                Recorded Milling Operations ({processingData.dateRange.label})
              </p>
              <p className="text-[#65705F] leading-relaxed">
                Inputs (Raw pods) and outputs (Graded kernels) are presented exactly as weighed and recorded by the operator. In accordance with Groundnut Business rules, speculative yield and loss percentages are not artificially computed.
              </p>
            </div>
          </div>

          {/* Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Milling Runs</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#3F6B3A] mt-1">
                {processingData.totals.runsCount}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2">
                <span>Completed milling batches</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A5A32]">Input Raw Pods</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#283128] mt-1">
                {formatWeight(processingData.totals.totalInputKg)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Equivalent Bags</span>
                <span className="font-bold text-[#C8943D]">{processingData.totals.totalInputBags.toLocaleString('en-IN')} (43kg)</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6B3A]">Output Graded Kernels</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#3F6B3A] mt-1">
                {formatWeight(processingData.totals.totalKernelKg)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Equivalent Bags</span>
                <span className="font-bold text-[#3F6B3A]">{processingData.totals.totalKernelBags.toLocaleString('en-IN')} (50kg)</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8943D]">Husk By-Product</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#C8943D] mt-1">
                {formatWeight(processingData.totals.totalHuskKg)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Equivalent Bags</span>
                <span className="font-bold text-[#8A5A32]">{processingData.totals.totalHuskBags.toLocaleString('en-IN')} (50kg)</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Recorded Milling Fees</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#8A5A32] mt-1">
                {formatCurrency(processingData.totals.totalProcessingCost)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2">
                <span>External custom milling fees</span>
              </div>
            </div>
          </div>

          {/* Mill Facility Breakdown */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider">
              Processing by Facility Type
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {processingData.millTypeBreakdown.map((m) => (
                <div key={m.millType} className="p-3.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-[#283128] text-sm">{m.label}</p>
                    <span className="text-xs text-[#65705F]">{m.runsCount} runs</span>
                  </div>
                  <div className="text-xs space-y-1 text-[#65705F] border-t border-[#E8D5AC] pt-2">
                    <div className="flex justify-between">
                      <span>Input Pods:</span>
                      <span className="font-semibold text-[#283128]">{formatWeight(m.inputKg)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Output Kernels:</span>
                      <span className="font-semibold text-[#3F6B3A]">{formatWeight(m.kernelKg)}</span>
                    </div>
                    {m.millType === 'OWN_MILL' ? (
                      <div className="flex justify-between">
                        <span>Husk Retained:</span>
                        <span className="font-semibold text-[#C8943D]">{formatWeight(m.huskKg)}</span>
                      </div>
                    ) : (
                      <div className="flex justify-between text-[11px] italic text-[#8A5A32]">
                        <span>Husk:</span>
                        <span>Retained by Mill Operator</span>
                      </div>
                    )}
                    {m.cost > 0 && (
                      <div className="flex justify-between font-bold text-[#8A5A32]">
                        <span>Fee Recorded:</span>
                        <span>{formatCurrency(m.cost)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Runs Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                Milling Run Logs ({processingData.runs.length})
              </h2>
              <span className="text-xs text-[#65705F]">Period: {processingData.dateRange.label}</span>
            </div>

            {processingData.runs.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <Cog className="w-8 h-8 text-[#C8943D] mx-auto opacity-70" />
                <p className="text-sm font-semibold">No processing runs found for this period.</p>
                <p className="text-xs">Runs created in the Processing module will be catalogued here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Run #</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Facility</th>
                      <th className="p-3">Variety</th>
                      <th className="p-3 text-right">Input Raw Pods</th>
                      <th className="p-3 text-right">Output Kernels</th>
                      <th className="p-3 text-right">Output Husk</th>
                      <th className="p-3">Output Breakdown</th>
                      <th className="p-3 text-right">Milling Fee</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {processingData.runs.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 font-bold text-[#3F6B3A]">
                          <Link href={`/processing/${r.id}`} className="hover:underline flex items-center gap-1">
                            <span>{r.processingNumber}</span>
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </Link>
                        </td>
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          {new Date(r.processingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                        <td className="p-3 font-semibold text-[#283128]">
                          {r.millType === 'EXTERNAL_MILL' ? r.externalMillName || 'External Mill' : r.millType.replace(/_/g, ' ')}
                        </td>
                        <td className="p-3 text-[#65705F]">{r.inputVariety}</td>
                        <td className="p-3 text-right font-semibold text-[#283128]">
                          {formatWeight(r.inputKg)}
                          <span className="block text-[10px] text-[#65705F]">({r.inputBags} b)</span>
                        </td>
                        <td className="p-3 text-right font-bold text-[#3F6B3A]">
                          {formatWeight(r.kernelKg)}
                          <span className="block text-[10px] text-[#3F6B3A]">({r.kernelBags} b)</span>
                        </td>
                        <td className="p-3 text-right font-semibold text-[#C8943D]">
                          {r.huskKg > 0 ? (
                            <>
                              {formatWeight(r.huskKg)}
                              <span className="block text-[10px] text-[#8A5A32]">({r.huskBags} b)</span>
                            </>
                          ) : (
                            <span className="text-[#65705F] italic">—</span>
                          )}
                        </td>
                        <td className="p-3 text-[#65705F] max-w-xs truncate" title={r.outputsSummary}>
                          {r.outputsSummary}
                        </td>
                        <td className="p-3 text-right font-semibold text-[#8A5A32]">
                          {r.processingCost ? formatCurrency(r.processingCost) : '—'}
                        </td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{r.status}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={4} className="p-3">TOTAL ({processingData.totals.runsCount} runs)</td>
                      <td className="p-3 text-right">{formatWeight(processingData.totals.totalInputKg)}</td>
                      <td className="p-3 text-right text-[#3F6B3A]">{formatWeight(processingData.totals.totalKernelKg)}</td>
                      <td className="p-3 text-right text-[#C8943D]">{formatWeight(processingData.totals.totalHuskKg)}</td>
                      <td></td>
                      <td className="p-3 text-right text-[#8A5A32]">{formatCurrency(processingData.totals.totalProcessingCost)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE TAB 6: EXPENSES & OPERATING PAYABLES REPORT */}
      {currentTab === 'EXPENSES' && expensesData && (
        <div className="space-y-6">
          {/* Business Rule Notice */}
          <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-2xl p-4 sm:p-5 text-[#8A5A32] flex items-start gap-3 shadow-xs">
            <Info className="w-5 h-5 text-[#C8943D] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-bold text-[#283128]">
                Operating Expenses & Payables Ledger ({expensesData.dateRange.label})
              </p>
              <p className="text-[#65705F] leading-relaxed">
                Tracks operating overheads on an accrual basis with additive historical payments. Incurred amounts reflect obligations created, paid amounts reflect cash disbursed, and outstanding amounts form operational payables that appear in the <strong>Money / To Pay</strong> ledger.
              </p>
            </div>
          </div>

          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F]">Total Incurred Overheads</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#283128] mt-1">
                {formatCurrency(expensesData.totals.totalIncurred)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Total Bills:</span>
                <span className="font-bold text-[#283128]">{expensesData.totals.expensesCount}</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6B3A]">Total Cash Paid</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#3F6B3A] mt-1">
                {formatCurrency(expensesData.totals.totalPaid)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Fully Settled:</span>
                <span className="font-bold text-[#3F6B3A]">{expensesData.totals.paidCount} bills</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B94A4A]">Outstanding Payables</span>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#B94A4A] mt-1">
                {formatCurrency(expensesData.totals.totalOutstanding)}
              </p>
              <div className="mt-2 text-xs text-[#65705F] border-t border-[#DDD8C9] pt-2 flex items-center justify-between">
                <span>Pending Bills:</span>
                <span className="font-bold text-[#B94A4A]">{expensesData.totals.unpaidCount + expensesData.totals.partialCount}</span>
              </div>
            </div>

            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A5A32]">Settlement Status</span>
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#3F6B3A] font-semibold">{expensesData.totals.paidCount} Paid</span>
                  <span className="text-[#C8943D] font-semibold">{expensesData.totals.partialCount} Partial</span>
                  <span className="text-[#B94A4A] font-semibold">{expensesData.totals.unpaidCount} Due</span>
                </div>
                <div className="w-full bg-[#EAE4D2] h-2 rounded-full overflow-hidden flex">
                  {expensesData.totals.totalIncurred > 0 && (
                    <>
                      <div
                        className="bg-[#3F6B3A] h-full"
                        style={{ width: `${Math.round((expensesData.totals.totalPaid / expensesData.totals.totalIncurred) * 100)}%` }}
                        title={`Paid: ${Math.round((expensesData.totals.totalPaid / expensesData.totals.totalIncurred) * 100)}%`}
                      />
                      <div
                        className="bg-[#B94A4A] h-full"
                        style={{ width: `${Math.round((expensesData.totals.totalOutstanding / expensesData.totals.totalIncurred) * 100)}%` }}
                        title={`Due: ${Math.round((expensesData.totals.totalOutstanding / expensesData.totals.totalIncurred) * 100)}%`}
                      />
                    </>
                  )}
                </div>
              </div>
              <div className="mt-3 border-t border-[#DDD8C9] pt-2">
                <Link href="/money?tab=EXPENSES" className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1">
                  <span>Manage & Pay Dues</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>

          {/* Category Breakdown Cards */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold text-[#283128] uppercase tracking-wider">
              Breakdown by Expense Category
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {expensesData.categoryBreakdown.map((cat) => (
                <div key={cat.category} className="p-3.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-[#283128] text-sm">{cat.label}</p>
                    <span className="text-xs text-[#65705F]">{cat.count} bills</span>
                  </div>
                  <div className="text-xs space-y-1 text-[#65705F] border-t border-[#E8D5AC] pt-2">
                    <div className="flex justify-between">
                      <span>Incurred:</span>
                      <span className="font-semibold text-[#283128]">{formatCurrency(cat.amountIncurred)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Paid:</span>
                      <span className="font-semibold text-[#3F6B3A]">{formatCurrency(cat.amountPaid)}</span>
                    </div>
                    {cat.amountDue > 0 && (
                      <div className="flex justify-between font-bold text-[#B94A4A]">
                        <span>Due:</span>
                        <span>{formatCurrency(cat.amountDue)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Expenses Ledger Table */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                  Operating Expenses Ledger ({expensesData.expenses.length})
                </h2>
                <span className="text-xs text-[#65705F]">Period: {expensesData.dateRange.label}</span>
              </div>
              <Link
                href="/expenses/new"
                className="px-3 py-1.5 bg-[#3F6B3A] text-white rounded-xl text-xs font-bold hover:bg-[#2F562C] transition-colors"
              >
                + Record Expense
              </Link>
            </div>

            {expensesData.expenses.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <Receipt className="w-8 h-8 text-[#C8943D] mx-auto opacity-70" />
                <p className="text-sm font-semibold">No operating expenses found for this period.</p>
                <p className="text-xs">Incurred expenses and payables will be catalogued here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Date</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Description</th>
                      <th className="p-3 text-right">Incurred</th>
                      <th className="p-3 text-right">Paid</th>
                      <th className="p-3 text-right">Due</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-center">Payments</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {expensesData.expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          {new Date(exp.expenseDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="p-3 font-semibold text-[#283128]">
                          {exp.categoryLabel}
                        </td>
                        <td className="p-3 text-[#65705F] max-w-xs truncate" title={exp.description}>
                          {exp.description}
                        </td>
                        <td className="p-3 text-right font-bold text-[#283128]">
                          {formatCurrency(exp.amount)}
                        </td>
                        <td className="p-3 text-right font-semibold text-[#3F6B3A]">
                          {formatCurrency(exp.amountPaid)}
                        </td>
                        <td className="p-3 text-right font-bold text-[#B94A4A]">
                          {exp.amountDue > 0 ? formatCurrency(exp.amountDue) : '—'}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyles[exp.paymentStatus] || 'bg-[#F7F4EA]'}`}>
                            {exp.paymentStatus}
                          </span>
                        </td>
                        <td className="p-3 text-center text-[#65705F]">
                          {exp.payments.length} {exp.payments.length === 1 ? 'record' : 'records'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#FAF4E6] font-extrabold text-[#283128] border-t-2 border-[#DDD8C9]">
                      <td colSpan={3} className="p-3">TOTAL ({expensesData.totals.expensesCount} bills)</td>
                      <td className="p-3 text-right text-[#283128]">{formatCurrency(expensesData.totals.totalIncurred)}</td>
                      <td className="p-3 text-right text-[#3F6B3A]">{formatCurrency(expensesData.totals.totalPaid)}</td>
                      <td className="p-3 text-right text-[#B94A4A]">{formatCurrency(expensesData.totals.totalOutstanding)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Recent Payment Ledger */}
          {expensesData.recentPayments.length > 0 && (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
              <div className="p-4 border-b border-[#DDD8C9]">
                <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider">
                  Payment History Activity ({expensesData.recentPayments.length})
                </h2>
                <p className="text-xs text-[#65705F]">Chronological record of expense disbursements</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                      <th className="p-3">Payment Date</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Payment Method</th>
                      <th className="p-3">Reference</th>
                      <th className="p-3 text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {expensesData.recentPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F7F4EA] transition-colors">
                        <td className="p-3 text-[#65705F] whitespace-nowrap">
                          {new Date(p.paymentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="p-3 font-semibold text-[#283128]">
                          {p.category.replace(/_/g, ' ')}
                        </td>
                        <td className="p-3 text-[#65705F] max-w-xs truncate">
                          {p.description}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                            {p.paymentMethod}
                          </span>
                        </td>
                        <td className="p-3 text-[#65705F]">
                          {p.reference || '—'}
                        </td>
                        <td className="p-3 text-right font-bold text-[#3F6B3A]">
                          {formatCurrency(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUPPLIER REPORT VIEW */}
      {currentTab === 'SUPPLIERS' && supplierData && (
        <SupplierReportView data={supplierData} dateLocale={dateLocale} t={t} />
      )}

      {/* VILLAGE REPORT VIEW */}
      {currentTab === 'VILLAGES' && villageData && (
        <VillageReportView data={villageData} dateLocale={dateLocale} t={t} />
      )}

      {/* CUSTOMER RECEIVABLES VIEW */}
      {currentTab === 'CUSTOMER_RECEIVABLES' && customerReceivablesData && (
        <CustomerReceivablesView data={customerReceivablesData} dateLocale={dateLocale} t={t} />
      )}

      {/* RAW STOCK VIEW */}
      {currentTab === 'RAW_STOCK' && rawStockData && (
        <RawStockView data={rawStockData} t={t} />
      )}

      {/* PROCESSED STOCK VIEW */}
      {currentTab === 'PROCESSED_STOCK' && processedStockData && (
        <ProcessedStockView data={processedStockData} t={t} />
      )}

      {/* STOCK MOVEMENT VIEW */}
      {currentTab === 'STOCK_MOVEMENT' && stockMovementData && (
        <StockMovementView data={stockMovementData} t={t} dateLocale={dateLocale} />
      )}

      {/* STOCK TRACEABILITY VIEW */}
      {currentTab === 'STOCK_TRACEABILITY' && stockTraceabilityData && (
        <StockTraceabilityView data={stockTraceabilityData} t={t} />
      )}

      {/* PROCESSING OUTPUT VIEW */}
      {currentTab === 'PROCESSING_OUTPUT' && processingOutputData && (
        <ProcessingOutputView data={processingOutputData} dateLocale={dateLocale} t={t} />
      )}

      {/* PAYABLES VIEW */}
      {currentTab === 'PAYABLES' && payablesData && (
        <PayablesView data={payablesData} t={t} dateLocale={dateLocale} />
      )}

      {/* PURCHASE PAYMENTS VIEW */}
      {currentTab === 'PURCHASE_PAYMENTS' && purchasePaymentData && (
        <PurchasePaymentsView data={purchasePaymentData} t={t} dateLocale={dateLocale} />
      )}

      {/* SALES PAYMENTS VIEW */}
      {currentTab === 'SALES_PAYMENTS' && salesPaymentData && (
        <SalesPaymentsView data={salesPaymentData} t={t} dateLocale={dateLocale} />
      )}

      {/* UNSOLD STOCK VALUATION VIEW */}
      {currentTab === 'UNSOLD_VALUATION' && unsoldValuationData && (
        <UnsoldStockValuationView data={unsoldValuationData} t={t} />
      )}
    </div>
  )
}
