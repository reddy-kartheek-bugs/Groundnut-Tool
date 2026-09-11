import Link from 'next/link'
import {
  Warehouse,
  ShoppingBag,
  UserPlus,
  ArrowUpRight,
  ArrowDownLeft,
  CalendarCheck,
  Users,
  Plus,
  Clock,
  CheckCircle2,
  Wheat,
  Layers,
  Tag,
} from 'lucide-react'
import { getContactCounts } from '@/modules/contacts/queries'
import { getPayablesSummary } from '@/modules/finance/queries'
import { getStockSummary } from '@/modules/inventory/queries'
import { getPendingTasks } from '@/modules/tasks/queries'
import { completeTaskAction } from '@/modules/tasks/actions'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const [contactCounts, payablesSummary, stockSummary, pendingTasks, receivablesSummary] =
    await Promise.all([
      getContactCounts(),
      getPayablesSummary(),
      getStockSummary(),
      getPendingTasks(4),
      getCustomerReceivablesSummary(),
    ])

  const totalPayablesDue = payablesSummary.totalPayablesDue
  const activePayablesCount = payablesSummary.suppliersCount + payablesSummary.millsCount

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight">Business Overview</h1>
          <p className="text-sm text-[#65705F] mt-1">Groundnut procurement, processing & credit tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Sale</span>
          </Link>
          <Link
            href="/purchases/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Purchase</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Receivables KPI (Live Data from Phase 4) */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">To Receive</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">
              ₹{receivablesSummary.totalReceivable.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-[#65705F] mt-1">
              Owed by {receivablesSummary.activeDebtorsCount} customer{receivablesSummary.activeDebtorsCount === 1 ? '' : 's'}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Live Balance
            </span>
            <Link href="/sales/receivables" className="text-[#3F6B3A] hover:underline font-bold">To Receive →</Link>
          </div>
        </div>

        {/* Payables KPI (Live Data from Phase 2) */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#B94A4A] uppercase tracking-wider">To Pay</span>
            <div className="w-10 h-10 rounded-xl bg-[#FDF2F2] border border-[#F4C7C7] flex items-center justify-center text-[#B94A4A]">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">
              ₹{totalPayablesDue.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-[#65705F] mt-1">
              Owed to {activePayablesCount} payable part{activePayablesCount === 1 ? 'y' : 'ies'}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Live Balance
            </span>
            <Link href="/money" className="text-[#B94A4A] hover:underline font-bold">Payables →</Link>
          </div>
        </div>

        {/* Raw Stock KPI (Live Data from Phase 3) */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider">Raw Stock</span>
            <div className="w-10 h-10 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
              <Wheat className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">
              {stockSummary.totalRawKg.toLocaleString('en-IN')} kg
            </p>
            <p className="text-xs text-[#65705F] mt-1">
              {stockSummary.totalRawBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} equiv. bags (43kg ref)
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              In Storage
            </span>
            <Link href="/stock" className="text-[#C8943D] hover:underline font-bold">Check Storage →</Link>
          </div>
        </div>

        {/* Processed Stock KPI (Live Data from Phase 3) */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">Processed Stock</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
              <Warehouse className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">
              {stockSummary.totalProcessedKg.toLocaleString('en-IN')} kg
            </p>
            <p className="text-xs text-[#65705F] mt-1">
              {stockSummary.totalProcessedBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })} equiv. bags (50kg ref)
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Graded Kernels
            </span>
            <Link href="/stock?status=PROCESSED" className="text-[#3F6B3A] hover:underline font-bold">View Stock →</Link>
          </div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs">
        <h2 className="text-xs font-bold text-[#65705F] uppercase tracking-wider mb-4">Quick Shortcuts</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <Link
            href="/sales/new"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#EBF2E8] hover:border-[#3F6B3A] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#3F6B3A] text-white flex items-center justify-center group-hover:bg-[#2F562C] transition-colors">
              <Tag className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">New Sale</p>
              <p className="text-[10px] text-[#65705F]">Issue B2B patti</p>
            </div>
          </Link>

          <Link
            href="/purchases/new"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF4E6] hover:border-[#C8943D] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">New Purchase</p>
              <p className="text-[10px] text-[#65705F]">Farmer lot patti</p>
            </div>
          </Link>

          <Link
            href="/processing/new"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF4E6] hover:border-[#C8943D] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">Mill Pods</p>
              <p className="text-[10px] text-[#65705F]">Start run</p>
            </div>
          </Link>

          <Link
            href="/contacts/new"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF4E6] hover:border-[#C8943D] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#65705F] border border-[#DDD8C9] flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">New Contact</p>
              <p className="text-[10px] text-[#65705F]">Party / Customer</p>
            </div>
          </Link>

          <Link
            href="/sales/receivables"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF4E6] hover:border-[#C8943D] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">To Receive</p>
              <p className="text-[10px] text-[#65705F]">Customer dues</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Main Grid: Directory Contacts & Daily Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contacts Directory Summary */}
        <div className="lg:col-span-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#3F6B3A]" />
              <h2 className="text-base font-bold text-[#283128]">Directory Contacts</h2>
            </div>
            <Link href="/contacts" className="text-xs text-[#3F6B3A] hover:underline font-bold">
              Manage Contacts ({contactCounts.ALL}) →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Farmers</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.FARMER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Brokers</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.BROKER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Traders</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.TRADER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Customers</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.CUSTOMER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Both (Buy & Sell)</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.BOTH}</p>
            </div>
            <div className="bg-[#EBF2E8] p-3 rounded-xl border border-[#C6DCC3]">
              <p className="text-[10px] uppercase font-bold text-[#3F6B3A]">Total Active</p>
              <p className="text-xl font-extrabold text-[#3F6B3A] mt-1">{contactCounts.ALL}</p>
            </div>
          </div>

          <p className="text-xs text-[#65705F] pt-2">
            Unified contact database active. Contact records link to purchases, payments, and sales transactions.
          </p>
        </div>

        {/* Tasks & Follow-ups Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-[#C8943D]" />
                <h2 className="text-base font-bold text-[#283128]">Daily Follow-ups</h2>
              </div>
              <span className="text-xs font-bold text-[#C8943D] bg-[#FAF4E6] px-2 py-0.5 rounded-md border border-[#E8D5AC]">
                {pendingTasks.length} Pending
              </span>
            </div>

            {pendingTasks.length === 0 ? (
              <div className="mt-4 text-center py-6 text-[#65705F] space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-[#3F6B3A]" />
                <p className="text-sm font-bold text-[#283128]">No urgent follow-ups today</p>
                <p className="text-xs text-[#65705F] max-w-xs mx-auto">
                  Payment collection & supplier payables tasks are auto-generated when transactions with balances are saved.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {pendingTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-start justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[#283128] line-clamp-1">{t.title}</p>
                      <div className="flex items-center gap-2 text-[11px] text-[#65705F]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#65705F]" />
                          {new Date(t.dueDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        {t.isOverdue && (
                          <span className="text-[10px] font-bold text-[#B94A4A] bg-[#FDF2F2] px-1.5 py-0.2 rounded border border-[#F4C7C7]">
                            Overdue
                          </span>
                        )}
                        {t.relatedPurchase && (
                          <Link
                            href={`/purchases/${t.relatedPurchase.id}`}
                            className="font-bold text-[#3F6B3A] hover:underline"
                          >
                            {t.relatedPurchase.purchaseNumber}
                          </Link>
                        )}
                        {t.relatedSale && (
                          <Link
                            href={`/sales/${t.relatedSale.id}`}
                            className="font-bold text-[#3F6B3A] hover:underline"
                          >
                            {t.relatedSale.saleNumber}
                          </Link>
                        )}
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
                        className="p-1.5 text-[#65705F] hover:text-[#3F6B3A] hover:bg-[#EBF2E8] rounded-lg transition-colors cursor-pointer"
                        title="Mark Done"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="pt-3 border-t border-[#DDD8C9] text-center">
            <Link href="/money" className="text-xs text-[#3F6B3A] hover:underline font-bold">
              View All Payables & Follow-ups →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
