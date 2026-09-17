import Link from 'next/link'
import {
  Tag,
  Plus,
  Search,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowDownLeft,
  ChevronRight,
  FileText,
} from 'lucide-react'
import { getSales, getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { PaymentStatus } from '@prisma/client'

export const dynamic = 'force-dynamic'

interface SalesPageProps {
  searchParams: Promise<{
    status?: string
    search?: string
    customerId?: string
  }>
}

const statusBadgeStyles: Record<string, string> = {
  PAID: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  PARTIAL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  UNPAID: 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]',
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  const params = await searchParams
  const statusParam = params.status as PaymentStatus | undefined
  const search = params.search || ''
  const customerId = params.customerId

  const [sales, receivablesSummary] = await Promise.all([
    getSales({
      status: statusParam && ['UNPAID', 'PARTIAL', 'PAID'].includes(statusParam) ? statusParam : undefined,
      search,
      customerId,
    }),
    getCustomerReceivablesSummary(),
  ])

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Tag className="w-7 h-7 text-[#3F6B3A]" />
            <span>B2B Sales & Orders</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            Commercial groundnut kernel sales, credit accounts, customer digital pattis, and installment receipts
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/sales/receivables"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold text-xs transition-colors shadow-xs"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>To Receive (₹{receivablesSummary.totalReceivable.toLocaleString('en-IN')})</span>
          </Link>
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] font-bold text-xs transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record New Sale</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Total Sales Value</span>
            <Tag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            ₹{receivablesSummary.totalSalesValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Across all B2B orders</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Total Collected</span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#3F6B3A] tracking-tight">
            ₹{receivablesSummary.totalReceivedValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Received in Cash, UPI, and Bank</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>Outstanding Due (To Receive)</span>
            <AlertCircle className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p
            className={`text-2xl sm:text-3xl font-black tracking-tight ${
              receivablesSummary.totalReceivable > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'
            }`}
          >
            ₹{receivablesSummary.totalReceivable.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">
            Pending from {receivablesSummary.activeDebtorsCount} customer{receivablesSummary.activeDebtorsCount === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      {customerId && (
        <div className="flex items-center justify-between p-3.5 bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl text-xs">
          <span className="text-[#3F6B3A] font-bold flex items-center gap-1.5">
            <span>Filtered by customer:</span>
            <span className="font-extrabold">{sales.length > 0 ? sales[0].customer.name : 'Selected customer'}</span>
            <span className="text-[#65705F] font-normal">({sales.length} order{sales.length === 1 ? '' : 's'})</span>
          </span>
          <Link
            href="/sales"
            className="px-2.5 py-1 bg-white border border-[#C6DCC3] rounded-lg text-xs font-bold text-[#3F6B3A] hover:bg-[#F7F4EA]"
          >
            Clear Filter
          </Link>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#F7F4EA] p-1 rounded-xl border border-[#DDD8C9] text-xs font-semibold overflow-x-auto">
          <Link
            href="/sales"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              !statusParam ? 'bg-white text-[#283128] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            All Sales
          </Link>
          <Link
            href="/sales?status=UNPAID"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              statusParam === 'UNPAID' ? 'bg-white text-[#B94A4A] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            Unpaid Credit
          </Link>
          <Link
            href="/sales?status=PARTIAL"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              statusParam === 'PARTIAL' ? 'bg-white text-[#C8943D] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            Partially Paid
          </Link>
          <Link
            href="/sales?status=PAID"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              statusParam === 'PAID' ? 'bg-white text-[#3F6B3A] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            Settled (Paid)
          </Link>
        </div>

        <form method="GET" className="relative min-w-[260px]">
          {statusParam && <input type="hidden" name="status" value={statusParam} />}
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search by sale #, customer, phone..."
            className="w-full pl-9 pr-3.5 py-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-xs text-[#283128] placeholder-[#65705F]/60 focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] shadow-xs"
          />
          <Search className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-3" />
        </form>
      </div>

      {/* Sales List Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        {sales.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-[#65705F] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#283128]">No Sales Found</h3>
            <p className="text-xs text-[#65705F] max-w-sm mx-auto">
              {search || statusParam
                ? 'No commercial sale matched your current search filters.'
                : 'No sales recorded yet. Click below to record your first B2B groundnut sale.'}
            </p>
            <div className="pt-2">
              <Link
                href="/sales/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold hover:bg-[#345830] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Record First Sale
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">Sale # & Date</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Sold Items</th>
                  <th className="py-3.5 px-4 text-right">Total Amount</th>
                  <th className="py-3.5 px-4 text-right">Paid</th>
                  <th className="py-3.5 px-4 text-right">Due</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="font-black text-[#283128] hover:text-[#3F6B3A] text-sm hover:underline"
                      >
                        {sale.saleNumber}
                      </Link>
                      <div className="text-xs text-[#65705F] flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {new Date(sale.saleDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-bold text-[#283128]">{sale.customer.name}</div>
                      <div className="text-xs text-[#65705F]">
                        {sale.customer.location || sale.customer.phone || '—'}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <div className="text-xs font-semibold text-[#283128]">
                        {sale.items.map((it) => `${it.sizeGrade}`).join(', ')}
                      </div>
                      <div className="text-[11px] text-[#65705F]">
                        {sale.totalWeightKg.toLocaleString('en-IN')} kg ≈ {sale.totalBags} bags (50kg)
                      </div>
                      {sale.hasReturns && (
                        <div className="text-[10px] font-bold text-[#8A5A32] mt-0.5">
                          Less {sale.returnedWeightKg.toLocaleString('en-IN')} kg returned ({sale.returnedBags} bags)
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="font-black text-[#283128]">
                        ₹{sale.totalAmount.toLocaleString('en-IN')}
                      </div>
                      {sale.hasReturns && (
                        <div className="text-[10px] font-semibold text-[#8A5A32]">
                          Net (less ₹{sale.returnedAmount.toLocaleString('en-IN')} ret.)
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right font-bold text-[#3F6B3A] whitespace-nowrap">
                      ₹{sale.amountPaid.toLocaleString('en-IN')}
                    </td>

                    <td className="py-4 px-4 text-right font-bold whitespace-nowrap">
                      <span className={sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'}>
                        ₹{sale.amountDue.toLocaleString('en-IN')}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-bold border uppercase ${
                          statusBadgeStyles[sale.paymentStatus] || 'bg-[#F7F4EA] text-[#283128]'
                        }`}
                      >
                        {sale.paymentStatus}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] hover:text-[#3F6B3A] border border-[#DDD8C9] hover:border-[#C6DCC3] font-bold text-xs transition-colors"
                      >
                        <span>Patti</span>
                        <ChevronRight className="w-3.5 h-3.5" />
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
  )
}
