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
import { getTranslations } from '@/lib/i18n/server'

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
  const { t } = await getTranslations()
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
            <span>{t('sales.b2bSalesOrders')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('sales.b2bSalesSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/sales/receivables"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-bold text-xs transition-colors shadow-xs"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{t('sales.toReceiveBtn')} (₹{receivablesSummary.totalReceivable.toLocaleString('en-IN')})</span>
          </Link>
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] font-bold text-xs transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('sales.recordNewSale')}</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('sales.totalSalesValue')}</span>
            <Tag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            ₹{receivablesSummary.totalSalesValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{t('sales.acrossAllOrders')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('sales.totalCollected')}</span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#3F6B3A] tracking-tight">
            ₹{receivablesSummary.totalReceivedValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{t('sales.receivedPaymentModes')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('sales.outstandingDueToReceive')}</span>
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
            {t('sales.pendingFromCustomers', { count: receivablesSummary.activeDebtorsCount })}
          </p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      {customerId && (
        <div className="flex items-center justify-between p-3.5 bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl text-xs">
          <span className="text-[#3F6B3A] font-bold flex items-center gap-1.5">
            <span>{t('sales.filteredByCustomer')}</span>
            <span className="font-extrabold">{sales.length > 0 ? sales[0].customer.name : 'Selected customer'}</span>
            <span className="text-[#65705F] font-normal">({sales.length} {t('sales.orders')})</span>
          </span>
          <Link
            href="/sales"
            className="px-2.5 py-1 bg-white border border-[#C6DCC3] rounded-lg text-xs font-bold text-[#3F6B3A] hover:bg-[#F7F4EA]"
          >
            {t('sales.clearFilter')}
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
            {t('sales.allSales')}
          </Link>
          <Link
            href="/sales?status=UNPAID"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              statusParam === 'UNPAID' ? 'bg-white text-[#B94A4A] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('sales.unpaidCredit')}
          </Link>
          <Link
            href="/sales?status=PARTIAL"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              statusParam === 'PARTIAL' ? 'bg-white text-[#C8943D] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('sales.partiallyPaid')}
          </Link>
          <Link
            href="/sales?status=PAID"
            className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
              statusParam === 'PAID' ? 'bg-white text-[#3F6B3A] shadow-xs font-bold' : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('sales.settledPaid')}
          </Link>
        </div>

        <form method="GET" className="relative min-w-[260px]">
          {statusParam && <input type="hidden" name="status" value={statusParam} />}
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder={t('sales.searchSalesPlaceholder')}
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
            <h3 className="text-base font-bold text-[#283128]">{t('sales.noSalesFound')}</h3>
            <p className="text-xs text-[#65705F] max-w-sm mx-auto">
              {search || statusParam
                ? t('sales.noSalesFilterMatch')
                : t('sales.noSalesYet')}
            </p>
            <div className="pt-2">
              <Link
                href="/sales/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold hover:bg-[#345830] transition-colors"
              >
                <Plus className="w-4 h-4" />
                {t('sales.recordFirstSale')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">{t('sales.saleNumberAndDateTh')}</th>
                  <th className="py-3.5 px-4">{t('sales.customerTh')}</th>
                  <th className="py-3.5 px-4">{t('sales.soldItemsTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('sales.totalAmountTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('sales.paidTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('sales.dueTh')}</th>
                  <th className="py-3.5 px-4 text-center">{t('sales.statusTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('sales.actionTh')}</th>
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
                        {sale.totalWeightKg.toLocaleString('en-IN')} kg ≈ {sale.totalBags} {t('common.bags')} (50kg)
                      </div>
                      {sale.hasReturns && (
                        <div className="text-[10px] font-bold text-[#8A5A32] mt-0.5">
                          {t('sales.lessReturned', { weight: sale.returnedWeightKg.toLocaleString('en-IN'), bags: sale.returnedBags })}
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="font-black text-[#283128]">
                        ₹{sale.totalAmount.toLocaleString('en-IN')}
                      </div>
                      {sale.hasReturns && (
                        <div className="text-[10px] font-semibold text-[#8A5A32]">
                          {t('sales.netLessReturned', { amount: sale.returnedAmount.toLocaleString('en-IN') })}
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
                        <span>{t('sales.pattiBtn')}</span>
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
