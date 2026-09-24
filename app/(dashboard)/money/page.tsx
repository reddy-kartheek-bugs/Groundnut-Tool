import Link from 'next/link'
import {
  Wallet,
  Search,
  Phone,
  MapPin,
  AlertCircle,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  HardHat,
  ChevronRight,
  Receipt,
} from 'lucide-react'
import { getPayablesSummary } from '@/modules/finance/queries'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { cn } from '@/lib/utils'
import { RecordMillPaymentModal } from './record-mill-payment-modal'
import { RecordExpensePaymentModal } from './record-expense-payment-modal'
import { MoneySubnav } from '@/components/money-subnav'

export const dynamic = 'force-dynamic'

interface MoneyPageProps {
  searchParams: Promise<{
    tab?: string
    search?: string
  }>
}

export default async function MoneyPage({ searchParams }: MoneyPageProps) {
  const params = await searchParams
  const search = params.search || ''
  const tab = params.tab || 'ALL'

  const [payables, receivablesSummary] = await Promise.all([
    getPayablesSummary({ search }),
    getCustomerReceivablesSummary(),
  ])

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <MoneySubnav
        toPayDue={payables.totalPayablesDue}
        toReceiveDue={receivablesSummary.totalReceivable}
      />
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-[#C8943D]" />
            <span>Money & Cashflow (To Pay)</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            Complete payables ledger: amounts owed to farmers, brokers, external mills, and workforce
          </p>
        </div>

        {/* Dual Cashflow Toggle */}
        <div className="flex items-center gap-1.5 p-1 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs font-bold">
          <span className="px-3.5 py-1.5 rounded-lg bg-white text-[#B94A4A] shadow-xs flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
            To Pay: ₹{payables.totalPayablesDue.toLocaleString('en-IN')}
          </span>
          <Link
            href="/sales/receivables"
            className="px-3.5 py-1.5 rounded-lg text-[#3F6B3A] hover:bg-[#EBF2E8] transition-colors flex items-center gap-1.5"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            To Receive: ₹{receivablesSummary.totalReceivable.toLocaleString('en-IN')}
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outstanding Payables */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Total To Pay (Payables)</span>
            <AlertCircle className="w-4 h-4 text-[#B94A4A]" />
          </div>
          <p
            className={cn(
              'text-2xl sm:text-3xl font-black tracking-tight',
              payables.totalPayablesDue > 0 ? 'text-[#B94A4A]' : 'text-[#3F6B3A]'
            )}
          >
            ₹{payables.totalPayablesDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">
            {payables.suppliersCount} suppliers · {payables.millsCount} mills · {payables.expensesCount} expenses
          </p>
        </div>

        {/* Supplier Dues */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Farmer & Supplier Dues</span>
            <ShoppingBag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            ₹{payables.totalSupplierDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Groundnut procurement purchases</p>
        </div>

        {/* External Mill Dues */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>External Mill Dues</span>
            <Building2 className="w-4 h-4 text-[#8A5A32]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#8A5A32] tracking-tight">
            ₹{payables.totalMillDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Milling fees for processed pods</p>
        </div>

        {/* Operating Expenses Dues */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Operating Expenses Due</span>
            <Receipt className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#C8943D] tracking-tight">
            ₹{payables.totalExpensesDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Unpaid & partial rent, fuel, transport</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <form method="GET" action="/money" className="w-full sm:w-80 relative">
          <Search className="w-4 h-4 text-[#65705F] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search party, supplier, or mill name..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
          />
          {tab !== 'ALL' && <input type="hidden" name="tab" value={tab} />}
        </form>

        {/* Section Tabs */}
        <div className="flex items-center rounded-xl bg-[#F7F4EA] p-1 border border-[#DDD8C9] text-xs font-bold w-full sm:w-auto overflow-x-auto">
          <Link
            href={`/money?${new URLSearchParams({ tab: 'ALL', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'ALL' ? 'bg-white text-[#283128] shadow-xs' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            All Payables
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'SUPPLIERS', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'SUPPLIERS'
                ? 'bg-white text-[#B94A4A] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            Suppliers ({payables.suppliersCount})
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'MILLS', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'MILLS'
                ? 'bg-white text-[#8A5A32] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            External Mills ({payables.millsCount})
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'EXPENSES', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'EXPENSES'
                ? 'bg-white text-[#C8943D] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            Operating Expenses ({payables.expensesCount})
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'WORKERS', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'WORKERS'
                ? 'bg-white text-[#3F6B3A] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            Workers ({payables.workersCount})
          </Link>
        </div>
      </div>

      {/* SECTION 1: SUPPLIERS */}
      {(tab === 'ALL' || tab === 'SUPPLIERS') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#3F6B3A]" />
              <span>Supplier & Farmer Payables</span>
              <span className="text-xs font-semibold text-[#65705F]">
                ({payables.suppliersCount} parties with outstanding balance)
              </span>
            </h2>
            <span className="text-xs font-black text-[#B94A4A]">
              Subtotal: ₹{payables.totalSupplierDue.toLocaleString('en-IN')}
            </span>
          </div>

          {payables.suppliers.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              No outstanding supplier balances. All purchase payments are settled!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {payables.suppliers.map((s) => (
                <div
                  key={s.id}
                  className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col justify-between hover:border-[#3F6B3A]/40 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-[#283128] text-base">{s.name}</h3>
                        <div className="flex items-center gap-2 text-xs text-[#65705F] mt-0.5">
                          {s.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-[#3F6B3A]" />
                              {s.phone}
                            </span>
                          )}
                          {s.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#65705F]" />
                              {s.location}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] uppercase">
                        {s.contactType}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-[#F7F4EA] p-2.5 rounded-xl text-center text-xs">
                      <div>
                        <span className="text-[10px] text-[#65705F] block">Purchased</span>
                        <span className="font-bold text-[#283128]">
                          ₹{s.totalPurchased.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#65705F] block">Paid</span>
                        <span className="font-bold text-[#3F6B3A]">
                          ₹{s.totalPaid.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#B94A4A] font-bold block">Balance Due</span>
                        <span className="font-black text-[#B94A4A]">
                          ₹{s.amountDue.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
                    <span className="text-[#65705F]">{s.purchasesCount} purchase orders</span>
                    <Link
                      href={`/purchases?search=${encodeURIComponent(s.name)}`}
                      className="font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
                    >
                      <span>View Orders & Pay</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: EXTERNAL MILLS */}
      {(tab === 'ALL' || tab === 'MILLS') && (payables.millsCount > 0 || tab === 'MILLS') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#8A5A32]" />
              <span>External Mill Processing Fees</span>
              <span className="text-xs font-semibold text-[#65705F]">
                ({payables.millsCount} with balance due)
              </span>
            </h2>
            <span className="text-xs font-black text-[#8A5A32]">
              Subtotal: ₹{payables.totalMillDue.toLocaleString('en-IN')}
            </span>
          </div>

          {payables.mills.filter((m) => (tab === 'ALL' ? m.amountDue > 0 : true)).length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              No outstanding external mill fees. All processing payments are settled!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {payables.mills
                .filter((m) => (tab === 'ALL' ? m.amountDue > 0 : true))
                .map((m) => (
                  <div
                    key={m.id}
                    className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col justify-between hover:border-[#8A5A32]/40 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-[#283128] text-base">{m.millName}</h3>
                          <span className="text-[11px] text-[#65705F]">
                            {m.runsCount} run{m.runsCount === 1 ? '' : 's'} • {m.totalBagsProcessed} bags processed
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                            m.paymentStatus === 'PAID'
                              ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                              : m.paymentStatus === 'PARTIAL'
                              ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                              : 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                          }`}
                        >
                          {m.paymentStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-[#F7F4EA] p-2.5 rounded-xl text-center text-xs">
                        <div>
                          <span className="text-[10px] text-[#65705F] block">Incurred</span>
                          <span className="font-bold text-[#283128]">
                            ₹{m.totalCost.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#65705F] block">Paid</span>
                          <span className="font-bold text-[#3F6B3A]">
                            ₹{m.totalPaid.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#8A5A32] font-bold block">
                            Balance Due
                          </span>
                          <span className="font-black text-[#8A5A32]">
                            ₹{m.amountDue.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
                      <Link
                        href="/processing"
                        className="font-bold text-[#65705F] hover:text-[#283128] hover:underline flex items-center gap-1"
                      >
                        <span>View Runs</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>

                      <RecordMillPaymentModal
                        millName={m.millName}
                        amountDue={m.amountDue}
                        triggerText={m.amountDue > 0 ? 'Pay Mill' : 'Record Addl Payment'}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: OPERATING EXPENSES */}
      {(tab === 'ALL' || tab === 'EXPENSES') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#C8943D]" />
              <span>Operating Expenses Payables</span>
              <span className="text-xs font-semibold text-[#65705F]">
                ({payables.expensesCount} pending obligation{payables.expensesCount === 1 ? '' : 's'})
              </span>
            </h2>
            <Link
              href="/expenses/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
            >
              + Record Expense
            </Link>
          </div>

          {payables.expenses.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              No outstanding operating expense dues.
            </div>
          ) : (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
                  <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Description</th>
                      <th className="py-3.5 px-4 text-right">Incurred</th>
                      <th className="py-3.5 px-4 text-right">Paid</th>
                      <th className="py-3.5 px-4 text-right">Due</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {payables.expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap text-[#65705F] font-medium">
                          {new Date(exp.expenseDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]">
                            {exp.category.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#283128]">
                          <div>{exp.description}</div>
                          {exp.notes && (
                            <div className="text-[11px] text-[#65705F] font-normal truncate max-w-xs">
                              {exp.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#283128] whitespace-nowrap">
                          ₹{exp.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-[#3F6B3A] whitespace-nowrap">
                          ₹{exp.amountPaid.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-[#B94A4A] whitespace-nowrap">
                          ₹{exp.amountDue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                              exp.paymentStatus === 'UNPAID'
                                ? 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]'
                                : 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                            }`}
                          >
                            {exp.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <RecordExpensePaymentModal
                            expenseId={exp.id}
                            description={exp.description}
                            category={exp.category}
                            totalAmount={exp.amount}
                            amountPaid={exp.amountPaid}
                            amountDue={exp.amountDue}
                            triggerText="Pay"
                            triggerClassName="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#3F6B3A] text-white hover:bg-[#345830] text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                          />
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

      {/* SECTION 4: WORKERS */}
      {(tab === 'ALL' || tab === 'WORKERS') && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
              <HardHat className="w-5 h-5 text-[#3F6B3A]" />
              <span>Workforce Compensation Ledger</span>
              <span className="text-xs font-semibold text-[#65705F]">
                ({payables.workersCount} active worker{payables.workersCount === 1 ? '' : 's'})
              </span>
            </h2>
            <Link
              href="/workers/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
            >
              + Add Worker
            </Link>
          </div>

          {payables.workers.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              No active workers recorded.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {payables.workers.map((w) => (
                <div
                  key={w.id}
                  className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-[#283128] text-sm">{w.name}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                          w.workerType === 'DAILY'
                            ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                            : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                        }`}
                      >
                        {w.workerType}
                      </span>
                    </div>

                    <div className="bg-[#F7F4EA] p-2 rounded-xl text-xs">
                      <span className="text-[10px] text-[#65705F] block">Compensation:</span>
                      <span className="font-bold text-[#283128]">
                        {w.workerType === 'DAILY'
                          ? w.dailyWage ? `₹${w.dailyWage} / day` : 'Variable per day'
                          : w.monthlySalary ? `₹${w.monthlySalary} / mo` : 'Monthly salary'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[#65705F]">Total Paid:</span>
                      <span className="font-black text-[#3F6B3A]">
                        ₹{w.totalPaid.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#65705F]">
                      {w.lastPaymentDate
                        ? `Paid ${new Date(w.lastPaymentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                        : 'No payments'}
                    </span>
                    <Link
                      href={`/workers/${w.id}`}
                      className="font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
                    >
                      <span>Pay Worker</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
