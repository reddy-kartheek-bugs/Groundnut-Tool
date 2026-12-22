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
  CalendarClock,
  Receipt,
  Scale,
  Bell,
} from 'lucide-react'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { getPayablesSummary } from '@/modules/finance/queries'
import { getStockSummary, getInventoryValuation } from '@/modules/inventory/queries'
import { getPaymentFollowUpSummary } from '@/modules/finance/follow-up-queries'
import {
  getTaskCounts,
  getTasks,
  getDashboardOperations,
  getRecentActivity,
} from '@/modules/tasks/queries'
import { completeTaskAction } from '@/modules/tasks/actions'
import { requireAdmin } from '@/lib/auth'
import { getTranslations } from '@/lib/i18n/server'
import { getAlertSummary } from '@/modules/alerts/queries'
import { syncUserAlerts } from '@/modules/alerts/engine'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await requireAdmin()
  const { t, locale } = await getTranslations()

  try {
    await syncUserAlerts(session.userId, undefined, session.tenantId)
  } catch {
    // Non-blocking sync
  }

  const [receivables, payables, stock, taskCounts, valuation, alertSummary] = await Promise.all([
    getCustomerReceivablesSummary(),
    getPayablesSummary(),
    getStockSummary(),
    getTaskCounts(),
    getInventoryValuation(),
    getAlertSummary(session.userId, session.tenantId),
  ])

  const [
    overdueTasks,
    todayTasks,
    operations,
    recentActivity,
    followUpSummary,
  ] = await Promise.all([
    getTasks({ view: 'OVERDUE', limit: 4 }),
    getTasks({ view: 'TODAY', limit: 5 }),
    getDashboardOperations(),
    getRecentActivity(6),
    getPaymentFollowUpSummary(),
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
            {t('dashboard.title')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#283128] tracking-tight mt-2">
            {t('navigation.activeOperations')}
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F] mt-0.5">
            {new Date().toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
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
            <span>{t('dashboard.newSale')}</span>
          </Link>

          <Link
            href="/purchases/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('dashboard.newPurchase')}</span>
          </Link>

          <Link
            href="/tasks/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FFFDF7] text-[#283128] hover:bg-[#F7F4EA] border border-[#DDD8C9] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('tasks.newTask')}</span>
          </Link>

          <Link
            href="/reports?tab=PURCHASE_PROFITABILITY"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FFFDF7] text-[#3F6B3A] hover:bg-[#F7F4EA] border border-[#DDD8C9] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Scale className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.tabProfitability')}</span>
          </Link>

          <Link
            href="/purchases/trips"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-[#FFFDF7] text-[#3F6B3A] hover:bg-[#F7F4EA] border border-[#DDD8C9] font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Truck className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.tabTrips')}</span>
          </Link>
        </div>
      </div>

      {/* 1. TODAY'S PRIORITIES (Actionable Attention Bar) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#283128]">
              {t('dashboard.todaysPriorities')}
            </span>
          </div>
          <span className="text-[11px] text-[#65705F]">
            {t('dashboard.activeTasks', { count: taskCounts.totalActive })}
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
              <span>
                {taskCounts.overdue === 1
                  ? t('dashboard.overdueFollowUpPill', { count: 1 })
                  : t('dashboard.overdueFollowUpPillPlural', { count: taskCounts.overdue })}
              </span>
            </Link>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-xs font-bold text-[#3F6B3A]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('dashboard.zeroOverdue')}</span>
            </div>
          )}

          {/* Active Business Alerts Pill */}
          {alertSummary.unreadCount > 0 && (
            <Link
              href="/alerts"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                alertSummary.urgentCount > 0
                  ? 'bg-red-50 border border-red-200 text-red-800 hover:bg-red-100'
                  : 'bg-[#FAF4E6] border border-[#E8D5AC] text-[#C8943D] hover:bg-[#F3E7C9]'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>
                {alertSummary.unreadCount} {t('navigation.alerts')}
                {alertSummary.urgentCount > 0 ? ` (${alertSummary.urgentCount} ${t('alerts.priorities.URGENT')})` : ''}
              </span>
            </Link>
          )}

          {/* Today Tasks Pill */}
          <Link
            href="/tasks?view=TODAY"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-xs font-bold text-[#C8943D] hover:bg-[#F3E7C9] transition-colors"
          >
            <Clock className="w-4 h-4" />
            <span>
              {taskCounts.today === 1
                ? t('dashboard.tasksDueTodayPill', { count: 1 })
                : t('dashboard.tasksDueTodayPillPlural', { count: taskCounts.today })}
            </span>
          </Link>

          {/* Payments to Collect Pill */}
          <Link
            href="/sales/receivables"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-xs font-bold text-[#3F6B3A] hover:bg-[#DDECD9] transition-colors"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>
              {totalCollectionsPending === 1
                ? t('dashboard.customersToCollectPill', { count: 1 })
                : t('dashboard.customersToCollectPillPlural', { count: totalCollectionsPending })}
            </span>
          </Link>

          {/* Payments to Pay Pill */}
          <Link
            href="/money"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>
              {totalPayablesPending === 1
                ? t('dashboard.obligationsToPayPill', { count: 1 })
                : t('dashboard.obligationsToPayPillPlural', { count: totalPayablesPending })}
            </span>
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
                    {t('dashboard.toReceive')}
                  </span>
                  <span className="text-[11px] text-[#65705F]">
                    {t('dashboard.customerCreditReceivables')}
                  </span>
                </div>
              </div>
              <Link
                href="/sales/receivables"
                className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
              >
                <span>{t('dashboard.fullLedger')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4">
              <p className="text-3xl sm:text-4xl font-extrabold text-[#283128] tracking-tight">
                ₹{receivables.totalReceivable.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#65705F] mt-1.5">
                {receivables.activeDebtorsCount === 1
                  ? t('dashboard.outstandingAcrossSingle')
                  : t('dashboard.outstandingAcross', { count: receivables.activeDebtorsCount })}
              </p>
            </div>

            {/* Top Debtors Mini List */}
            {receivables.debtors.length === 0 ? (
              <div className="mt-4 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-xs text-[#65705F] text-center">
                {t('dashboard.nothingToCollect')}
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#65705F] tracking-wider block">
                  {t('dashboard.topOutstandingDues')}
                </span>
                {receivables.debtors.slice(0, 3).map((d) => (
                  <div
                    key={d.customer.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#283128] block">{d.customer.name}</span>
                      <span className="text-[10px] text-[#65705F]">
                        {d.salesCount === 1
                          ? t('dashboard.salesCountLabelSingle')
                          : t('dashboard.salesCountLabel', { count: d.salesCount })}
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
                        {t('dashboard.followUpAdd')}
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
              {t('dashboard.liveLedgerBalance')}
            </span>
            <Link
              href="/sales/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              {t('dashboard.issueNewSalePatti')}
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
                    {t('dashboard.toPay')}
                  </span>
                  <span className="text-[11px] text-[#65705F]">
                    {t('dashboard.suppliersMillsWorkforce')}
                  </span>
                </div>
              </div>
              <Link
                href="/money"
                className="text-xs font-bold text-[#B94A4A] hover:underline flex items-center gap-1"
              >
                <span>{t('dashboard.fullPayables')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4">
              <p className="text-3xl sm:text-4xl font-extrabold text-[#283128] tracking-tight">
                ₹{payables.totalPayablesDue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#65705F] mt-1.5">
                {t('dashboard.totalOutstandingPayables')}
              </p>
            </div>

            {/* Payables Breakdown Pills */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
                <span className="text-[10px] font-bold text-[#65705F] uppercase block">
                  {t('dashboard.suppliers')}
                </span>
                <span className="text-sm font-extrabold text-[#283128] block mt-0.5">
                  ₹{payables.totalSupplierDue.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-[#65705F]">
                  {payables.suppliersCount === 1
                    ? t('dashboard.partiesCountSingle')
                    : t('dashboard.partiesCount', { count: payables.suppliersCount })}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
                <span className="text-[10px] font-bold text-[#65705F] uppercase block">
                  {t('dashboard.millDues')}
                </span>
                <span className="text-sm font-extrabold text-[#283128] block mt-0.5">
                  ₹{payables.totalMillDue.toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-[#65705F]">
                  {payables.millsCount === 1
                    ? t('dashboard.millsCountSingle')
                    : t('dashboard.millsCount', { count: payables.millsCount })}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
                <span className="text-[10px] font-bold text-[#65705F] uppercase block">
                  {t('dashboard.workersStaff')}
                </span>
                <span className="text-sm font-extrabold text-[#283128] block mt-0.5">
                  {t('dashboard.staffCount', { count: payables.workersCount })}
                </span>
                <span className="text-[10px] text-[#65705F]">{t('dashboard.activeTeam')}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F] flex items-center gap-1 text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3F6B3A]" />
              {t('dashboard.liveLedgerBalance')}
            </span>
            <Link
              href="/purchases/new"
              className="text-xs font-bold text-[#C8943D] hover:underline"
            >
              {t('dashboard.recordPurchasePatti')}
            </Link>
          </div>
        </div>
      </div>

      {/* 2.5 PAYMENT FOLLOW-UPS & DUE DATES SUMMARY */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-[#283128] uppercase tracking-wider block">
                {t('dashboard.paymentFollowUpsDueDates')}
              </span>
              <span className="text-[11px] text-[#65705F]">
                {t('dashboard.followUpsHeaderDesc')}
              </span>
            </div>
          </div>
          <Link
            href="/money/follow-ups"
            className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
          >
            <span>{t('dashboard.openFollowUpsWorkspace')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* TO RECEIVE */}
          <Link
            href="/money/follow-ups?tab=RECEIVE"
            className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#EBF2E8] transition-colors block space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-[#3F6B3A]">
              <span>{t('dashboard.toReceiveUpper')}</span>
              <ArrowDownLeft className="w-3.5 h-3.5" />
            </div>
            <p className="text-lg font-black text-[#283128]">
              ₹{followUpSummary.toReceive.totalOutstanding.toLocaleString('en-IN')}
            </p>
            <div className="space-y-0.5 text-[11px]">
              {followUpSummary.toReceive.overdueCount > 0 && (
                <p className="text-[#B94A4A] font-bold">
                  {followUpSummary.toReceive.overdueCount === 1
                    ? t('dashboard.customersOverdueCountSingle')
                    : t('dashboard.customersOverdueCount', { count: followUpSummary.toReceive.overdueCount })}
                </p>
              )}
              {followUpSummary.toReceive.dueTodayCount > 0 && (
                <p className="text-[#C8943D] font-bold">
                  {t('dashboard.dueTodayCount', { count: followUpSummary.toReceive.dueTodayCount })}
                </p>
              )}
              {followUpSummary.toReceive.dueSoonCount > 0 && (
                <p className="text-[#8A5A32] font-semibold">
                  {t('dashboard.dueSoonCount', { count: followUpSummary.toReceive.dueSoonCount })}
                </p>
              )}
              {followUpSummary.toReceive.overdueCount === 0 &&
                followUpSummary.toReceive.dueTodayCount === 0 &&
                followUpSummary.toReceive.dueSoonCount === 0 && (
                  <p className="text-[#65705F]">{t('dashboard.allPaymentsOnSchedule')}</p>
                )}
            </div>
          </Link>

          {/* TO PAY */}
          <Link
            href="/money/follow-ups?tab=PAY"
            className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FDF2F2]/40 transition-colors block space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-[#B94A4A]">
              <span>{t('dashboard.toPaySuppliersUpper')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <p className="text-lg font-black text-[#283128]">
              ₹{followUpSummary.toPay.totalSupplierOutstanding.toLocaleString('en-IN')}
            </p>
            <div className="space-y-0.5 text-[11px]">
              {followUpSummary.toPay.overdueCount > 0 && (
                <p className="text-[#B94A4A] font-bold">
                  {followUpSummary.toPay.overdueCount === 1
                    ? t('dashboard.suppliersOverdueCountSingle')
                    : t('dashboard.suppliersOverdueCount', { count: followUpSummary.toPay.overdueCount })}
                </p>
              )}
              {followUpSummary.toPay.dueTodayCount > 0 && (
                <p className="text-[#C8943D] font-bold">
                  {t('dashboard.dueTodayCount', { count: followUpSummary.toPay.dueTodayCount })}
                </p>
              )}
              {followUpSummary.toPay.dueSoonCount > 0 && (
                <p className="text-[#8A5A32] font-semibold">
                  {t('dashboard.dueSoonCount', { count: followUpSummary.toPay.dueSoonCount })}
                </p>
              )}
              {followUpSummary.toPay.overdueCount === 0 &&
                followUpSummary.toPay.dueTodayCount === 0 &&
                followUpSummary.toPay.dueSoonCount === 0 && (
                  <p className="text-[#65705F]">{t('dashboard.noUrgentSupplierDues')}</p>
                )}
            </div>
          </Link>

          {/* EXPENSES */}
          <Link
            href="/money/follow-ups?tab=EXPENSES"
            className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF0E6] transition-colors block space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-[#8A5A32]">
              <span>{t('dashboard.operatingExpensesUpper')}</span>
              <Receipt className="w-3.5 h-3.5" />
            </div>
            <p className="text-lg font-black text-[#283128]">
              ₹{followUpSummary.expenses.totalOutstanding.toLocaleString('en-IN')}
            </p>
            <div className="space-y-0.5 text-[11px]">
              <p className="text-[#65705F]">
                {followUpSummary.expenses.count === 1
                  ? t('dashboard.unpaidPartialBillsSingle')
                  : t('dashboard.unpaidPartialBills', { count: followUpSummary.expenses.count })}
              </p>
              {followUpSummary.expenses.overdueCount > 0 && (
                <p className="text-[#B94A4A] font-bold">
                  {t('dashboard.overdueCount', { count: followUpSummary.expenses.overdueCount })}
                </p>
              )}
            </div>
          </Link>

          {/* FOLLOW-UP TASKS */}
          <Link
            href="/tasks"
            className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#EBF2E8] transition-colors block space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-[#283128]">
              <span>{t('dashboard.callTaskRemindersUpper')}</span>
              <CalendarCheck className="w-3.5 h-3.5 text-[#3F6B3A]" />
            </div>
            <p className="text-lg font-black text-[#283128]">
              {t('dashboard.pendingCount', { count: followUpSummary.followUpTasks.totalPending })}
            </p>
            <div className="space-y-0.5 text-[11px]">
              {followUpSummary.followUpTasks.overdueCount > 0 && (
                <p className="text-[#B94A4A] font-bold">
                  {t('dashboard.overdueCalls', { count: followUpSummary.followUpTasks.overdueCount })}
                </p>
              )}
              {followUpSummary.followUpTasks.todayCount > 0 && (
                <p className="text-[#3F6B3A] font-bold">
                  {t('dashboard.scheduledToday', { count: followUpSummary.followUpTasks.todayCount })}
                </p>
              )}
              <p className="text-[#65705F]">
                {t('dashboard.upcomingReminders', { count: followUpSummary.followUpTasks.upcomingCount })}
              </p>
            </div>
          </Link>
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
                    {t('dashboard.rawGroundnutStock')}
                  </span>
                  <span className="text-[11px] text-[#65705F]">
                    {t('dashboard.unprocessedPodsStorage')}
                  </span>
                </div>
              </div>
              <Link
                href="/stock?status=RAW"
                className="text-xs font-bold text-[#C8943D] hover:underline flex items-center gap-1"
              >
                <span>{t('dashboard.stockRoom')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-3xl font-extrabold text-[#283128]">
                  {stock.totalRawKg.toLocaleString('en-IN')} kg
                </p>
                <p className="text-xs text-[#65705F] mt-1">
                  {t('dashboard.settlementUnit')}{' '}
                  <span className="font-bold text-[#283128]">
                    {t('dashboard.equivBags43kg', {
                      count: stock.totalRawBags.toLocaleString('en-IN', { maximumFractionDigits: 1 }),
                    })}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[11px] text-[#65705F]">
              {t('dashboard.organizedAcrossRooms')}
            </span>
            <Link
              href="/processing/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              {t('dashboard.startMillingRun')}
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
                    {t('dashboard.processedGradedStock')}
                  </span>
                  <span className="text-[11px] text-[#65705F]">
                    {t('dashboard.milledKernelsDispatch')}
                  </span>
                </div>
              </div>
              <Link
                href="/stock?status=PROCESSED"
                className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
              >
                <span>{t('dashboard.gradedStock')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-3xl font-extrabold text-[#283128]">
                  {stock.totalProcessedKg.toLocaleString('en-IN')} kg
                </p>
                <p className="text-xs text-[#65705F] mt-1">
                  {t('dashboard.tradingUnit')}{' '}
                  <span className="font-bold text-[#283128]">
                    {t('dashboard.equivBags50kg', {
                      count: stock.totalProcessedBags.toLocaleString('en-IN', { maximumFractionDigits: 1 }),
                    })}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[11px] text-[#65705F]">
              {t('dashboard.readyForDispatch')}
            </span>
            <Link
              href="/sales/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline"
            >
              {t('dashboard.sellStock')}
            </Link>
          </div>
        </div>
      </div>

      {/* 3b. UNSOLD INVENTORY ESTIMATED VALUATION (Market Price Benchmark) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#DDD8C9] gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider block">
                  {t('stock.unsoldValuationRange')}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                  Unsold Valuation • Not Realized Profit
                </span>
              </div>
              <span className="text-[11px] text-[#65705F]">
                {t('stock.marketPricesSubtitle')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/settings/market-prices"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF4E6] hover:bg-[#F3E7C9] text-[#C8943D] border border-[#E8D5AC] font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer"
            >
              <span>{t('stock.marketPricesManagement')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
            <span className="text-[11px] font-bold text-[#65705F] uppercase block">
              Estimated Market Value Range
            </span>
            <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
              ₹{valuation.totalMinValuation.toLocaleString('en-IN')} – ₹{valuation.totalMaxValuation.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#65705F] mt-1">
              Midpoint: <span className="font-bold text-[#283128]">~₹{valuation.totalAvgValuation.toLocaleString('en-IN')}</span>
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
            <span className="text-[11px] font-bold text-[#65705F] uppercase block">
              Valued Stock Volume
            </span>
            <p className="text-xl sm:text-2xl font-extrabold text-[#3F6B3A] mt-1">
              {valuation.valuedBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} Bags
            </p>
            <p className="text-[11px] text-[#65705F] mt-1">
              Across <span className="font-bold text-[#283128]">{valuation.valuedLotsCount} lot(s)</span> with market prices
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9]">
            <span className="text-[11px] font-bold text-[#65705F] uppercase block">
              Unvalued Stock Lots
            </span>
            <p className={`text-xl sm:text-2xl font-extrabold mt-1 ${valuation.unvaluedLotsCount > 0 ? 'text-[#8A5A32]' : 'text-[#65705F]'}`}>
              {valuation.unvaluedLotsCount} Lot(s)
            </p>
            <p className="text-[11px] text-[#65705F] mt-1">
              {valuation.unvaluedLotsCount > 0 ? (
                <span className="text-[#8A5A32] font-semibold">{valuation.unvaluedBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} bags missing prices</span>
              ) : (
                <span className="text-[#3F6B3A] font-semibold">100% stock priced</span>
              )}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex flex-col justify-between">
            <span className="text-[11px] font-bold text-[#65705F] uppercase block">
              Profit Separation Guarantee
            </span>
            <p className="text-[11px] text-[#65705F] mt-1 leading-relaxed">
              Unsold stock valuation is an operational benchmark. Realized profit and customer receivables remain strictly based on signed sales and cash collections.
            </p>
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
                <h2 className="text-base font-bold text-[#283128]">{t('dashboard.todaysOperations')}</h2>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                {t('dashboard.activeToday', { count: todayOperationsCount })}
              </span>
            </div>

            {todayOperationsCount === 0 && operations.operationalTasks.length === 0 ? (
              <div className="py-6 text-center text-[#65705F] space-y-1">
                <CheckCircle2 className="w-7 h-7 mx-auto text-[#3F6B3A] opacity-60" />
                <p className="text-sm font-bold text-[#283128]">{t('dashboard.noOperationsToday')}</p>
                <p className="text-xs text-[#65705F]">
                  {t('dashboard.transactionsRecordedHere')}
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
                          {t('dashboard.runLabel')} {r.processingNumber} ({r.millType.replace(/_/g, ' ')})
                        </span>
                        <span className="text-[11px] text-[#65705F]">
                          {t('dashboard.inputLabel')} {r.inputQuantityKg} kg • {t('dashboard.statusLabel')} {r.status}
                        </span>
                      </div>
                    </div>
                    <Link
                      href="/processing"
                      className="text-xs font-bold text-[#3F6B3A] hover:underline"
                    >
                      {t('dashboard.viewMilling')}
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
                          {t('dashboard.purchaseFrom', { num: p.purchaseNumber, name: p.supplierName })}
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
                      {t('dashboard.viewPatti')}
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
                          {t('dashboard.saleTo', { num: s.saleNumber, name: s.customerName })}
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
                      {t('dashboard.viewSale')}
                    </Link>
                  </div>
                ))}

                {/* Operational tasks (trips, milling, deliveries) */}
                {operations.operationalTasks.map((tItem) => (
                  <div
                    key={tItem.id}
                    className="p-3 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#F0F4F8] text-[#3B6B9B] flex items-center justify-center">
                        <Truck className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-[#283128] block">{tItem.title}</span>
                        <span className="text-[11px] text-[#65705F]">
                          {tItem.taskType.replace(/_/g, ' ')} • {tItem.priority} {t('dashboard.priorityLabel')}
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/tasks/${tItem.id}`}
                      className="text-xs font-bold text-[#3F6B3A] hover:underline"
                    >
                      {t('dashboard.details')}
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
                <h2 className="text-base font-bold text-[#283128]">{t('dashboard.dailyFollowUps')}</h2>
              </div>
              <Link href="/tasks" className="text-xs font-bold text-[#3F6B3A] hover:underline">
                {t('dashboard.viewAllTasks', { count: taskCounts.total })}
              </Link>
            </div>

            {overdueTasks.length === 0 && todayTasks.length === 0 ? (
              <div className="py-6 text-center text-[#65705F] space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-[#3F6B3A]" />
                <p className="text-sm font-bold text-[#283128]">{t('dashboard.noUrgentFollowUps')}</p>
                <p className="text-xs text-[#65705F] max-w-xs mx-auto">
                  {t('dashboard.tasksAutoGeneratedNote')}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Overdue tasks first */}
                {overdueTasks.map((tItem) => (
                  <div
                    key={tItem.id}
                    className="p-3 rounded-xl bg-[#FFFDFB] border border-[#F4C7C7] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#B94A4A] bg-[#FDF2F2] px-1.5 py-0.5 rounded border border-[#F4C7C7]">
                          {t('dashboard.overdueBadge')}
                        </span>
                        <Link
                          href={`/tasks/${tItem.id}`}
                          className="text-xs font-bold text-[#283128] hover:underline truncate"
                        >
                          {tItem.title}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#65705F]">
                        <span>
                          {t('dashboard.dueLabel')}{' '}
                          {new Date(tItem.dueDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        {tItem.relatedContact && <span>• {tItem.relatedContact.name}</span>}
                      </div>
                    </div>

                    <form
                      action={async () => {
                        'use server'
                        await completeTaskAction(tItem.id)
                      }}
                    >
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[#DDD8C9] hover:border-[#3F6B3A] hover:bg-[#EBF2E8] hover:text-[#3F6B3A] text-[#283128] transition-colors cursor-pointer"
                        title={t('dashboard.markDone')}
                      >
                        {t('dashboard.markDone')}
                      </button>
                    </form>
                  </div>
                ))}

                {/* Today tasks */}
                {todayTasks.map((tItem) => (
                  <div
                    key={tItem.id}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-[#C8943D] bg-[#FAF4E6] px-1.5 py-0.5 rounded border border-[#E8D5AC]">
                          {t('dashboard.todayBadge')}
                        </span>
                        <Link
                          href={`/tasks/${tItem.id}`}
                          className="text-xs font-bold text-[#283128] hover:underline truncate"
                        >
                          {tItem.title}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#65705F]">
                        <span>{tItem.taskType.replace(/_/g, ' ')}</span>
                        {tItem.relatedContact && <span>• {tItem.relatedContact.name}</span>}
                      </div>
                    </div>

                    <form
                      action={async () => {
                        'use server'
                        await completeTaskAction(tItem.id)
                      }}
                    >
                      <button
                        type="submit"
                        className="px-2.5 py-1 text-xs font-bold rounded-lg border border-[#DDD8C9] hover:border-[#3F6B3A] hover:bg-[#EBF2E8] hover:text-[#3F6B3A] text-[#283128] transition-colors cursor-pointer"
                        title={t('dashboard.markDone')}
                      >
                        {t('dashboard.markDone')}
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
                <h2 className="text-base font-bold text-[#283128]">{t('dashboard.recentActivity')}</h2>
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <div className="py-8 text-center text-[#65705F] text-xs">
                {t('dashboard.noRecentActivity')}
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
                      {new Date(act.timestamp).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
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
                {t('dashboard.viewCalendarAgenda')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
