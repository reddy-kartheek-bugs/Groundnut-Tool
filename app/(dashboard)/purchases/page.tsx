import Link from 'next/link'
import { getPurchases, getProcurementSummary } from '@/modules/procurement/queries'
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
} from 'lucide-react'
import { cn } from '@/lib/utils'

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
  }>
}

export default async function PurchasesPage({ searchParams }: PurchasesPageProps) {
  const params = await searchParams
  const search = params.search || ''
  const selectedStatus = params.status || 'ALL'

  const [purchases, summary] = await Promise.all([
    getPurchases({ search, paymentStatus: selectedStatus }),
    getProcurementSummary(),
  ])

  const tabs = [
    { label: 'All Purchases', value: 'ALL', count: summary.totalPurchasesCount },
    { label: 'Unpaid', value: 'UNPAID', count: summary.unpaidCount },
    { label: 'Partially Paid', value: 'PARTIAL', count: summary.partialCount },
    { label: 'Fully Paid', value: 'PAID', count: summary.paidCount },
  ]

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="w-7 h-7 text-[#3F6B3A]" />
            <span>Groundnut Purchases</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            Track farmer & broker raw stock purchases, weighment, and partial payments
          </p>
        </div>
        <Link
          href="/purchases/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Record New Purchase</span>
        </Link>
      </div>

      {/* Procurement KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Purchased Weight */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>Total Stock Purchased</span>
            <Truck className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            {summary.totalEquivalentBags.toLocaleString('en-IN', { maximumFractionDigits: 1 })}{' '}
            <span className="text-xs font-normal text-[#65705F]">Bags (43kg)</span>
          </p>
          <p className="text-xs text-[#65705F]">
            {summary.totalWeightKg.toLocaleString('en-IN')} kg total weight
          </p>
        </div>

        {/* Total Purchase Amount */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>Total Value</span>
            <Wallet className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
            ₹{summary.totalAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{summary.totalPurchasesCount} transactions</p>
        </div>

        {/* Total Amount Paid */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>Total Paid</span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-[#3F6B3A] tracking-tight">
            ₹{summary.totalPaid.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Cleared payments</p>
        </div>

        {/* Total Outstanding Payables */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold">
            <span>Amount Due (Payables)</span>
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
          <p className="text-xs text-[#65705F]">Owed to suppliers</p>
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
            placeholder="Search by purchase number (e.g. P-00001), supplier, broker, variety..."
            className="w-full pl-11 pr-24 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          {selectedStatus !== 'ALL' && <input type="hidden" name="status" value={selectedStatus} />}
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 px-3 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] font-bold rounded-lg text-xs transition-colors border border-[#DDD8C9] cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-[#DDD8C9] pt-3">
          <Filter className="w-4 h-4 text-[#65705F] shrink-0 mr-1" />
          {tabs.map((tab) => {
            const isActive = selectedStatus === tab.value
            return (
              <Link
                key={tab.value}
                href={`/purchases?${new URLSearchParams({
                  ...(search ? { search } : {}),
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
          <h3 className="text-lg font-bold text-[#283128]">No purchases found</h3>
          <p className="text-sm text-[#65705F] max-w-sm mx-auto">
            {search || selectedStatus !== 'ALL'
              ? 'No purchase records match your search or filter options.'
              : 'Start by recording your first groundnut purchase.'}
          </p>
          <div className="pt-2">
            <Link
              href="/purchases/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Record Purchase</span>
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
                      <span className="text-sm font-bold text-[#283128]">
                        {purchase.supplier.name}
                      </span>
                      <span className="text-sm font-bold text-[#283128]">
                        ₹{total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#65705F]">
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-[#283128]">{purchase.variety}</span>
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border',
                            purchase.stockState === 'PROCESSED'
                              ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                              : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                          )}
                        >
                          {purchase.stockState === 'PROCESSED'
                            ? `Kernels • ${(purchase as unknown as { quality?: string | null }).quality || 'Grade A'}`
                            : 'Raw Pods'}
                        </span>
                        <span>• {weightKg.toLocaleString('en-IN')} kg ({bags} bags)</span>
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
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-xs font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">Purchase #</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Supplier / Broker</th>
                  <th className="py-3.5 px-4">Variety & Quantity</th>
                  <th className="py-3.5 px-4 text-right">Total (₹)</th>
                  <th className="py-3.5 px-4 text-right">Paid (₹)</th>
                  <th className="py-3.5 px-4 text-right">Due (₹)</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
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
                        {purchase.broker && (
                          <div className="text-xs text-[#C8943D] font-medium">Broker: {purchase.broker.name}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#283128]">
                        <div className="font-medium text-[#283128] flex items-center gap-1.5 flex-wrap">
                          <span>{purchase.variety}</span>
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border',
                              purchase.stockState === 'PROCESSED'
                                ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                                : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                            )}
                          >
                            {purchase.stockState === 'PROCESSED'
                              ? `Kernels • ${(purchase as unknown as { quality?: string | null }).quality || 'Grade A'}`
                              : 'Raw Pods'}
                          </span>
                        </div>
                        <div className="text-xs text-[#65705F]">
                          {weightKg.toLocaleString('en-IN')} kg = <span className="text-[#3F6B3A] font-bold">{bags} bags</span> ({Number(purchase.referenceBagWeightKg)}kg basis) @ ₹
                          {Number(purchase.ratePerBag)}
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
                          <span>View Patti</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
