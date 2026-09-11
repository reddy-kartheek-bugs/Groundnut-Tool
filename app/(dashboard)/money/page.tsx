import Link from 'next/link'
import { getSupplierBalances } from '@/modules/procurement/queries'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import {
  Wallet,
  Search,
  Phone,
  MapPin,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface MoneyPageProps {
  searchParams: Promise<{
    search?: string
  }>
}

export default async function MoneyPage({ searchParams }: MoneyPageProps) {
  const params = await searchParams
  const search = params.search || ''

  const [supplierBalances, receivablesSummary] = await Promise.all([
    getSupplierBalances({ search }),
    getCustomerReceivablesSummary(),
  ])

  // Summary Metrics
  const totalPayablesDue = supplierBalances.reduce(
    (acc, item) => acc + item.totalAmountDue,
    0
  )
  const totalPurchasedValue = supplierBalances.reduce(
    (acc, item) => acc + item.totalPurchasedAmount,
    0
  )
  const totalPaidValue = supplierBalances.reduce(
    (acc, item) => acc + item.totalAmountPaid,
    0
  )
  const activePayableSuppliersCount = supplierBalances.filter(
    (item) => item.totalAmountDue > 0
  ).length

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-[#C8943D]" />
            <span>Money & Cashflow Balances</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            Track money owed to suppliers and money to receive from B2B customers
          </p>
        </div>

        {/* Dual Cashflow Toggle */}
        <div className="flex items-center gap-1.5 p-1 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs font-bold">
          <span className="px-3.5 py-1.5 rounded-lg bg-white text-[#B94A4A] shadow-xs flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
            To Pay: ₹{totalPayablesDue.toLocaleString('en-IN')}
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Outstanding Payables */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Total Outstanding Payables</span>
            <AlertCircle className="w-4 h-4 text-[#B94A4A]" />
          </div>
          <p
            className={cn(
              'text-2xl sm:text-3xl font-black tracking-tight',
              totalPayablesDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'
            )}
          >
            ₹{totalPayablesDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">
            Across {activePayableSuppliersCount} supplier{activePayableSuppliersCount === 1 ? '' : 's'}
          </p>
        </div>

        {/* Total Value Purchased */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Total Value Purchased</span>
            <ShoppingBag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            ₹{totalPurchasedValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">All-time procurement</p>
        </div>

        {/* Total Cleared Payments */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Total Cleared Payments</span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#3F6B3A] tracking-tight">
            ₹{totalPaidValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Total paid out</p>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
        <form method="GET" action="/money" className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search supplier by name, phone, or village location..."
            className="w-full pl-11 pr-24 py-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 px-3 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-lg text-xs transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {/* Supplier Balances Output */}
      {supplierBalances.length === 0 ? (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <Wallet className="w-12 h-12 text-[#65705F]/60 mx-auto" />
          <h3 className="text-lg font-bold text-[#283128]">No supplier balances found</h3>
          <p className="text-sm text-[#65705F] max-w-sm mx-auto">
            {search
              ? 'No suppliers match your search query.'
              : 'Record purchases to begin tracking supplier payables.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="grid grid-cols-1 gap-3.5 md:hidden">
            {supplierBalances.map((item) => {
              const due = item.totalAmountDue
              const total = item.totalPurchasedAmount
              const paid = item.totalAmountPaid

              return (
                <div
                  key={item.supplierId}
                  className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-2.5">
                    <div>
                      <span className="font-bold text-[#283128] text-base">
                        {item.supplierName}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] uppercase">
                        {item.contactType}
                      </span>
                    </div>
                    <Link
                      href={`/purchases?search=${encodeURIComponent(item.supplierName)}`}
                      className="text-xs font-bold text-[#3F6B3A] hover:underline"
                    >
                      Purchases ({item.totalPurchasesCount}) →
                    </Link>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {item.phone && (
                      <p className="text-[#283128] flex items-center gap-1.5 font-medium">
                        <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                        <span>{item.phone}</span>
                      </p>
                    )}
                    {item.location && (
                      <p className="text-[#65705F] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#65705F]" />
                        <span>{item.location}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9] text-center text-xs">
                    <div>
                      <span className="text-[10px] text-[#65705F] block font-semibold">Total</span>
                      <span className="font-bold text-[#283128]">
                        ₹{total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#65705F] block font-semibold">Paid</span>
                      <span className="font-bold text-[#3F6B3A]">
                        ₹{paid.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#65705F] block font-semibold">Due</span>
                      <span
                        className={cn('font-bold', due > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]')}
                      >
                        ₹{due.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-xs font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">Supplier Party</th>
                  <th className="py-3.5 px-4">Phone / Location</th>
                  <th className="py-3.5 px-4 text-center">Purchases</th>
                  <th className="py-3.5 px-4 text-right">Total Purchased</th>
                  <th className="py-3.5 px-4 text-right">Total Paid</th>
                  <th className="py-3.5 px-4 text-right">Outstanding Due</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {supplierBalances.map((item) => {
                  const due = item.totalAmountDue
                  const total = item.totalPurchasedAmount
                  const paid = item.totalAmountPaid

                  return (
                    <tr key={item.supplierId} className="hover:bg-[#F7F4EA]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#283128]">{item.supplierName}</div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] uppercase inline-block mt-0.5">
                          {item.contactType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {item.phone ? (
                          <div className="flex items-center gap-1.5 font-medium text-[#283128]">
                            <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                            <span>{item.phone}</span>
                          </div>
                        ) : (
                          <span className="text-[#65705F]">—</span>
                        )}
                        {item.location && (
                          <div className="text-[#65705F] text-[11px] mt-0.5">
                            {item.location}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-[#283128]">
                        {item.totalPurchasesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-[#283128]">
                        ₹{total.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-[#3F6B3A]">
                        ₹{paid.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={cn(
                            'font-black text-base',
                            due > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'
                          )}
                        >
                          ₹{due.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/purchases?search=${encodeURIComponent(item.supplierName)}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6B3A] hover:text-[#2F562C]"
                        >
                          <span>Purchases</span>
                          <ChevronRight className="w-4 h-4" />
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
