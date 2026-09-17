import Link from 'next/link'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wheat,
  Warehouse,
  Plus,
  Clock,
  AlertCircle,
  CheckCircle2,
  CalendarCheck,
  ShoppingBag,
  Tag,
  Layers,
  Truck,
  ChevronRight,
  Activity,
  BarChart3,
} from 'lucide-react'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { getPayablesSummary } from '@/modules/finance/queries'
import { getStockSummary } from '@/modules/inventory/queries'
import {
  getTaskCounts,
  getTasks,
  getDashboardOperations,
  getRecentActivity,
} from '@/modules/tasks/queries'
import { completeTaskAction } from '@/modules/tasks/actions'
import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  await requireAdmin()

  const [
    receivables,
    payables,
    stock,
    taskCounts,
    overdueTasks,
    todayTasks,
    operations,
    recentActivity,
  ] = await Promise.all([
    getCustomerReceivablesSummary(),
    getPayablesSummary(),
    getStockSummary(),
    getTaskCounts(),
    getTasks({ view: 'OVERDUE', limit: 4 }),
    getTasks({ view: 'TODAY', limit: 5 }),
    getDashboardOperations(),
    getRecentActivity(6),
  ])

  // Count items needing attention for Today's Priorities banner
  const hasOverdue = taskCounts.overdue > 0
  const totalCollectionsPending = receivables.activeDebtorsCount
  const totalPayablesPending = payables.suppliersCount + payables.millsCount + payables.workersCount
  const todayOperationsCount =
    operations.purchasesToday.length +
    operations.processingToday.length +
    operations.salesToday.length

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8943D] bg-[#FAF4E6] px-2.5 py-1 rounded-md border border-[#E8D5AC]">
            Daily Business Control Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#283128] tracking-tight mt-2">
            Operations & Cashflow
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F] mt-0.5">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Sale</span>
          </Link>

          <Link
            href="/purchases/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Purchase</span>
          </Link>

          <Link
            href="/tasks/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FFFDF7] text-[#283128] hover:bg-[#F7F4EA] border border-[#DDD8C9] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </Link>

          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FAF4E6] text-[#3F6B3A] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-[#3F6B3A]" />
            <span>View Reports</span>
          </Link>
        </div>
      </div>

      {/* 1. TODAY'S PRIORITIES (Actionable Attention Bar) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#283128]">
              Today&apos;s Priorities
            </span>
          </div>
          <span className="text-[11px] text-[#65705F]">
            {taskCounts.totalActive} active task{taskCounts.totalActive === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {/* Overdue Pill */}
          {hasOverdue ? (
            <Link
              href="/tasks?view=OVERDUE"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF2F2] border border-[#F4C7C7] text-xs font-bold text-[#B94A4A] hover:bg-[#FCEAE8] transition-colors"
            >
              <AlertCircle className="w-4 h-4" />
              <span>{taskCounts.overdue} Overdue Follow-up{taskCounts.overdue === 1 ? '' : 's'}</span>
            </Link>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-xs font-bold text-[#3F6B3A]">
              <CheckCircle2 className="w-4 h-4" />
              <span>0 Overdue</span>
            </div>
          )}

          {/* Today Tasks Pill */}
          <Link
            href="/tasks?view=TODAY"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-xs font-bold text-[#C8943D] hover:bg-[#F3E7C9] transition-colors"
          >
            <Clock className="w-4 h-4" />
            <span>{taskCounts.today} Task{taskCounts.today === 1 ? '' : 's'} Due Today</span>
          </Link>

          {/* Payments to Collect Pill */}
          <Link
            href="/sales/receivables"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-xs font-bold text-[#3F6B3A] hover:bg-[#DDECD9] transition-colors"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{totalCollectionsPending} Customer{totalCollectionsPending === 1 ? '' : 's'} to Collect From</span>
          </Link>

          {/* Payments to Pay Pill */}
          <Link
            href="/money"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>{totalPayablesPending} Obligation{totalPayablesPending === 1 ? '' : 's'} to Pay</span>
          </Link>
        </div>
      </div>

      {/* 2. MONEY SECTION (Financial Control - HIGHEST PRIORITY) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* TO RECEIVE */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs relative flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
                  <ArrowDownLeft className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider block">
                    To Receive
                  </span>
                  <span className="text-[11px] text-[#65705F]">Customer credit receivables</span>
                </div>
              </div>
              <Link
                href="/sales/receivables"
                className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
              >
                <span>Full Ledger</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4">
              <p className="text-3xl sm:text-4xl font-extrabold text-[#283128] tracking-tight">
                ₹{receivables.totalReceivable.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#65705F] mt-1.5">
                Outstanding across {receivables.activeDebtorsCount} customer{receivables.activeDebtorsCount === 1 ? '' : 's'}
              </p>
            </div>

            {/* Top Debtors Mini List */}
            {receivables.debtors.length === 0 ? (
              <div className="mt-4 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-xs text-[#65705F] text-center">
                Nothing to collect right now. All customer accounts are clear.
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#65705F] tracking-wider block">
                  Top Outstanding Dues
                </span>
                {receivables.debtors.slice(0, 3).map((d) => (
                  <div
                    key={d.customer.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#283128] block">{d.customer.name}</span>
                      <span className="text-[10px] text-[#65705F]">
                        {d.salesCount} sale{d.salesCount === 1 ? '' : 's'}
                        {d.customer.phone ? ` • ${d.customer.phone}` : ''}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-[#3F6B3A] block">
                        ₹{d.totalDue.toLocaleString('en-IN')}
                      </span>
                      <Link
                        href={`/tasks/new?type=COLLECT_PAYMENT&contactId=${d.customer.id}`}
                        className="text-[10px] text-[#C8943D] hover:underline font-bold"
                      >
                        + Follow-up
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F] flex items-center gap-1 text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
              Live Ledger Balance
            </span>
            <Link
              href="/sales/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              + Issue New Sale Patti
            </Link>
          </div>
        </div>

        {/* TO PAY */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs relative flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#FDF2F2] border border-[#F4C7C7] flex items-center justify-center text-[#B94A4A]">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#B94A4A] uppercase tracking-wider block">
                    To Pay
                  </span>
                  <span className="text-[11px] text-[#65705F]">Suppliers, mills & workforce</span>
                </div>
              </div>
              <Link
                href="/money"
                className="text-xs font-bold text-[#B94A4A] hover:underline flex items-center gap-1"
              >
                <span>Full Payables</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4">
              <p className="text-3xl sm:text-4xl font-extrabold text-[#283128] tracking-tight">
                ₹{payables.totalPayablesDue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#65705F] mt-1.5">
                Total outstanding business payables
              </p>
            </div>

            {/* Payables Breakdown Pills */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
                <span className="text-[10px] font-bold text-[#65705F] uppercase block">Suppliers</span>
                <span className="text-sm font-extrabold text-[#283128] block mt-0.5">
                  ₹{payables.totalSupplierDue.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-[#65705F]">{payables.suppliersCount} part{payables.suppliersCount === 1 ? 'y' : 'ies'}</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
                <span className="text-[10px] font-bold text-[#65705F] uppercase block">Mill Dues</span>
                <span className="text-sm font-extrabold text-[#283128] block mt-0.5">
                  ₹{payables.totalMillDue.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-[#65705F]">{payables.millsCount} mill{payables.millsCount === 1 ? '' : 's'}</span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
                <span className="text-[10px] font-bold text-[#65705F] uppercase block">Workers</span>
                <span className="text-sm font-extrabold text-[#283128] block mt-0.5">
                  {payables.workersCount} Staff
                </span>
                <span className="text-[10px] text-[#65705F]">active team</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F] flex items-center gap-1 text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
              Live Ledger Balance
            </span>
            <Link
              href="/purchases/new"
              className="text-xs font-bold text-[#C8943D] hover:underline"
            >
              + Record Purchase Patti
            </Link>
          </div>
        </div>
      </div>

      {/* 3. STOCK SECTION (Inventory Truth) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* RAW GROUNDNUT STOCK */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
                  <Wheat className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider block">
                    Raw Groundnut Stock
                  </span>
                  <span className="text-[11px] text-[#65705F]">Unprocessed pods in storage</span>
                </div>
              </div>
              <Link
                href="/stock?status=RAW"
                className="text-xs font-bold text-[#C8943D] hover:underline flex items-center gap-1"
              >
                <span>Stock Room</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-3xl font-extrabold text-[#283128]">
                  {stock.totalRawKg.toLocaleString('en-IN')} kg
                </p>
                <p className="text-xs text-[#65705F] mt-1">
                  Settlement unit: <span className="font-bold text-[#283128]">{stock.totalRawBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} equiv. bags</span> (43kg ref)
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[11px] text-[#65705F]">
              Organized across storage rooms
            </span>
            <Link
              href="/processing/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              Start Milling Run →
            </Link>
          </div>
        </div>

        {/* PROCESSED KERNELS STOCK */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
                  <Warehouse className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider block">
                    Processed Graded Stock
                  </span>
                  <span className="text-[11px] text-[#65705F]">Milled kernels ready for B2B dispatch</span>
                </div>
              </div>
              <Link
                href="/stock?status=PROCESSED"
                className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
              >
                <span>Graded Stock</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-3xl font-extrabold text-[#283128]">
                  {stock.totalProcessedKg.toLocaleString('en-IN')} kg
                </p>
                <p className="text-xs text-[#65705F] mt-1">
                  Trading unit: <span className="font-bold text-[#283128]">{stock.totalProcessedBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} equiv. bags</span> (50kg ref)
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[11px] text-[#65705F]">
              Ready for customer dispatch
            </span>
            <Link
              href="/sales/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              Sell Stock →
            </Link>
          </div>
        </div>
      </div>

      {/* 4. TODAY'S OPERATIONS & DAILY FOLLOW-UPS (Main Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Operations & Follow-ups */}
        <div className="lg:col-span-2 space-y-6">
          {/* Operations Card */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#3F6B3A]" />
                <h2 className="text-base font-bold text-[#283128]">Today&apos;s Operations</h2>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                {todayOperationsCount} Active Today
              </span>
            </div>

            {todayOperationsCount === 0 && operations.operationalTasks.length === 0 ? (
              <div className="py-6 text-center text-[#65705F] space-y-1">
                <CheckCircle2 className="w-7 h-7 mx-auto text-[#3F6B3A] opacity-60" />
                <p className="text-sm font-bold text-[#283128]">No processing or trips planned for today</p>
                <p className="text-xs text-[#65705F]">
                  Transactions recorded today will automatically show up here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Processing runs today */}
                {operations.processingToday.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F4EBF7] text-[#7A4287] flex items-center justify-center">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-[#283128] block">
                          Run {r.processingNumber} ({r.millType.replace(/_/g, ' ')})
                        </span>
                        <span className="text-[11px] text-[#65705F]">
                          Input: {r.inputQuantityKg} kg • Status: {r.status}
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/processing"
                      className="text-xs font-bold text-[#3F6B3A] hover:underline"
                    >
                      View Milling →
                    </Link>
                  </div>
                ))}

                {/* Purchases recorded today */}
                {operations.purchasesToday.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#FAF4E6] text-[#C8943D] flex items-center justify-center">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-[#283128] block">
                          Purchase {p.purchaseNumber} from {p.supplierName}
                        </span>
                        <span className="text-[11px] text-[#65705F]">
                          {p.totalWeightKg} kg {p.variety} • ₹{p.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/purchases/${p.id}`}
                      className="text-xs font-bold text-[#C8943D] hover:underline"
                    >
                      View Patti →
                    </Link>
                  </div>
                ))}

                {/* Sales recorded today */}
                {operations.salesToday.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center">
                        <Tag className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-[#283128] block">
                          Sale {s.saleNumber} to {s.customerName}
                        </span>
                        <span className="text-[11px] text-[#65705F]">
                          ₹{s.totalAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/sales/${s.id}`}
                      className="text-xs font-bold text-[#3F6B3A] hover:underline"
                    >
                      View Sale →
                    </Link>
                  </div>
                ))}

                {/* Operational tasks (trips, milling, deliveries) */}
                {operations.operationalTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F0F4F8] text-[#3B6B9B] flex items-center justify-center">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-[#283128] block">{t.title}</span>
                        <span className="text-[11px] text-[#65705F]">
                          {t.taskType.replace(/_/g, ' ')} • {t.priority} Priority
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/tasks/${t.id}`}
                      className="text-xs font-bold text-[#3F6B3A] hover:underline"
                    >
                      Details →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actionable Follow-ups Ledger */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#C8943D]" />
                <h2 className="text-base font-bold text-[#283128]">Daily Follow-ups</h2>
              </div>
              <Link href="/tasks" className="text-xs font-bold text-[#3F6B3A] hover:underline">
                View All Tasks ({taskCounts.total}) →
              </Link>
            </div>

            {overdueTasks.length === 0 && todayTasks.length === 0 ? (
              <div className="py-6 text-center text-[#65705F] space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-[#3F6B3A]" />
                <p className="text-sm font-bold text-[#283128]">No urgent follow-ups today</p>
                <p className="text-xs text-[#65705F] max-w-xs mx-auto">
                  Payment collections and supplier payables tasks are auto-generated when transactions with balances are saved.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Overdue tasks first */}
                {overdueTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#FFFDFB] border border-[#F4C7C7] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#B94A4A] bg-[#FDF2F2] px-1.5 py-0.5 rounded border border-[#F4C7C7]">
                          Overdue
                        </span>
                        <Link
                          href={`/tasks/${t.id}`}
                          className="text-xs font-bold text-[#283128] hover:underline truncate"
                        >
                          {t.title}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#65705F]">
                        <span>Due: {new Date(t.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                        {t.relatedContact && <span>• {t.relatedContact.name}</span>}
                      </div>
                    </div>

                    <form
                      action={async () => {
                        'use server'
                        await completeTaskAction(t.id)
                      }}
                    >
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[#DDD8C9] hover:border-[#3F6B3A] hover:bg-[#EBF2E8] hover:text-[#3F6B3A] text-[#283128] transition-colors cursor-pointer"
                        title="Mark Done"
                      >
                        Done
                      </button>
                    </form>
                  </div>
                ))}

                {/* Today tasks */}
                {todayTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#C8943D] bg-[#FAF4E6] px-1.5 py-0.5 rounded border border-[#E8D5AC]">
                          Today
                        </span>
                        <Link
                          href={`/tasks/${t.id}`}
                          className="text-xs font-bold text-[#283128] hover:underline truncate"
                        >
                          {t.title}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#65705F]">
                        <span>{t.taskType.replace(/_/g, ' ')}</span>
                        {t.relatedContact && <span>• {t.relatedContact.name}</span>}
                      </div>
                    </div>

                    <form
                      action={async () => {
                        'use server'
                        await completeTaskAction(t.id)
                      }}
                    >
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[#DDD8C9] hover:border-[#3F6B3A] hover:bg-[#EBF2E8] hover:text-[#3F6B3A] text-[#283128] transition-colors cursor-pointer"
                        title="Mark Done"
                      >
                        Done
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Recent Activity Stream */}
        <div className="space-y-6">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#65705F]" />
                <h2 className="text-base font-bold text-[#283128]">Recent Activity</h2>
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <div className="py-8 text-center text-[#65705F] text-xs">
                No recent activity recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((act) => (
                  <Link
                    key={act.id}
                    href={act.link}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:border-[#3F6B3A] transition-all block group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#283128] group-hover:text-[#3F6B3A] transition-colors">
                        {act.title}
                      </span>
                      {act.amount != null && (
                        <span className="text-xs font-extrabold text-[#283128]">
                          ₹{act.amount.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#65705F] mt-0.5">{act.subtitle}</p>
                    <span className="text-[10px] text-[#65705F]/80 mt-1 block">
                      {new Date(act.timestamp).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-[#DDD8C9] text-center">
              <Link href="/tasks" className="text-xs text-[#3F6B3A] hover:underline font-bold">
                View Calendar & Agenda →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
