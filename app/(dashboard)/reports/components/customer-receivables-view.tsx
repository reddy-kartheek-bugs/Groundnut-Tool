import { Users, DollarSign, AlertCircle, Phone, MapPin, CheckCircle2 } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { CustomerReceivablesReportData } from '@/modules/reporting/types'

interface CustomerReceivablesViewProps {
  data: CustomerReceivablesReportData
  dateLocale: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t?: (key: string, params?: any) => string
  locale?: string
}

export function CustomerReceivablesView({ data, t = (k: string) => k, locale = 'en' }: CustomerReceivablesViewProps) {
  const { totals, customers } = data
  const isTe = locale === 'te'

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.activeDebtors')}
          </span>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.customersCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalSalesValue')}
          </span>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#283128]" />
            <span className="text-lg sm:text-xl font-black text-[#283128]">
              {formatCurrency(totals.netAmount)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalCollected')}
          </span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              {formatCurrency(totals.amountPaid)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalOutstanding')}
          </span>
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-5 h-5 ${totals.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`} />
            <span className={`text-lg sm:text-xl font-black ${totals.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
              {formatCurrency(totals.amountDue)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.overdueReceivable')}
          </span>
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-5 h-5 ${totals.overdueAmount > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'}`} />
            <span className={`text-lg sm:text-xl font-black ${totals.overdueAmount > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'}`}>
              {formatCurrency(totals.overdueAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{t('reports.customerLedgerTitle')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('reports.customerLedgerSubtitle')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {customers.length} {isTe ? 'కస్టమర్లు' : 'Customers'}
          </span>
        </div>

        {customers.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{t('reports.noCustomerReceivablesFound')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{t('reports.thCustomerName')}</th>
                  <th className="p-3">{t('reports.thVillageLocation')}</th>
                  <th className="p-3 text-center">{t('reports.thSalesCount')}</th>
                  <th className="p-3 text-right">{t('reports.thTotalInvoiced')}</th>
                  <th className="p-3 text-right">{t('reports.thAmountCollected')}</th>
                  <th className="p-3 text-right">{t('reports.thOutstandingReceivable')}</th>
                  <th className="p-3 text-right">{t('reports.thOverdue')}</th>
                  <th className="p-3 text-center">{t('reports.thPaymentStatus')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {customers.map((c) => (
                  <tr key={c.customerId} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">
                      <div>{c.customerName}</div>
                      {c.phone && (
                        <div className="text-[11px] text-[#65705F] flex items-center gap-1 mt-0.5 font-normal">
                          <Phone className="w-3 h-3 text-[#3F6B3A]" />
                          <span>{c.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-[#65705F]">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#C8943D]" />
                        <span>{c.village || '—'}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center font-bold text-[#283128]">{c.salesCount}</td>
                    <td className="p-3 text-right font-bold text-[#283128] whitespace-nowrap">
                      {formatCurrency(c.netAmount)}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#3F6B3A] whitespace-nowrap">
                      {formatCurrency(c.amountPaid)}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <span className={`font-bold ${c.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
                        {formatCurrency(c.amountDue)}
                      </span>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {c.overdueAmount > 0 ? (
                        <span className="font-bold text-[#C8943D] bg-[#FAF4E6] px-2 py-0.5 rounded text-[11px] border border-[#E8D5AC]">
                          {formatCurrency(c.overdueAmount)}
                        </span>
                      ) : (
                        <span className="text-[#65705F]">—</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          c.paymentStatus === 'PAID'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                            : c.paymentStatus === 'PARTIAL'
                            ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                            : 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]'
                        }`}
                      >
                        {c.paymentStatus === 'PAID'
                          ? t('reports.statusFullyPaid')
                          : c.paymentStatus === 'PARTIAL'
                          ? t('reports.statusPartiallyPaid')
                          : t('reports.statusPaymentDue')}
                      </span>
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
