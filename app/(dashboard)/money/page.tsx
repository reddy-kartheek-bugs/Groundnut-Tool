import Link from 'next/link'
import { getSupplierBalances } from '@/modules/procurement/queries'
import {
  Wallet,
  Search,
  Phone,
  MapPin,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  ShoppingBag,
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

  const supplierBalances = await getSupplierBalances({ search })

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
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-amber-400" />
            <span>Supplier Payables & Balances</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track money owed to farmers, brokers, and traders across all groundnut purchases
          </p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Outstanding Payables</span>
            <AlertCircle className="w-4 h-4 text-amber-400" />
          </div>
          <p
            className={cn(
              'text-2xl sm:text-3xl font-black tracking-tight',
              totalPayablesDue > 0 ? 'text-amber-400' : 'text-slate-400'
            )}
          >
            ₹{totalPayablesDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-400">
            Across {activePayableSuppliersCount} supplier{activePayableSuppliersCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Value Purchased</span>
            <ShoppingBag className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-50 tracking-tight">
            ₹{totalPurchasedValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-400">All-time procurement</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Cleared Payments</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight">
            ₹{totalPaidValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-400">Total paid out</p>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <form method="GET" action="/money" className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search supplier by name, phone, or village location..."
            className="w-full pl-11 pr-24 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm transition-all"
          />
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg text-xs transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {/* Supplier Balances Output */}
      {supplierBalances.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
          <Wallet className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-slate-200">No supplier balances found</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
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
                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-md space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <div>
                      <span className="font-bold text-slate-100 text-base">
                        {item.supplierName}
                      </span>
                      <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 uppercase">
                        {item.contactType}
                      </span>
                    </div>
                    <Link
                      href={`/purchases?search=${encodeURIComponent(item.supplierName)}`}
                      className="text-xs font-bold text-amber-400 hover:underline"
                    >
                      View Purchases ({item.totalPurchasesCount})
                    </Link>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {item.phone && (
                      <p className="text-slate-300 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-amber-400" />
                        <span>{item.phone}</span>
                      </p>
                    )}
                    {item.location && (
                      <p className="text-slate-400 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>{item.location}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Total</span>
                      <span className="font-bold text-slate-200">
                        ₹{total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Paid</span>
                      <span className="font-bold text-emerald-400">
                        ₹{paid.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Due</span>
                      <span
                        className={cn('font-bold', due > 0 ? 'text-amber-400' : 'text-slate-400')}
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
          <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            <table className="w-full text-left text-sm text-slate-200">
              <thead className="bg-slate-950/80 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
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
              <tbody className="divide-y divide-slate-800/80">
                {supplierBalances.map((item) => {
                  const due = item.totalAmountDue
                  const total = item.totalPurchasedAmount
                  const paid = item.totalAmountPaid

                  return (
                    <tr key={item.supplierId} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-100">{item.supplierName}</div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 uppercase inline-block mt-0.5">
                          {item.contactType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        {item.phone ? (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-amber-400" />
                            <span>{item.phone}</span>
                          </div>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                        {item.location && (
                          <div className="text-slate-400 text-[11px] mt-0.5">
                            {item.location}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-300">
                        {item.totalPurchasesCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-200">
                        ₹{total.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-emerald-400">
                        ₹{paid.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={cn(
                            'font-black text-base',
                            due > 0 ? 'text-amber-400' : 'text-slate-500'
                          )}
                        >
                          ₹{due.toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/purchases?search=${encodeURIComponent(item.supplierName)}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300"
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
