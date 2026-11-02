import {
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Receipt,
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import {
  PayablesReportData,
  PurchasePaymentReportData,
  SalesPaymentReportData,
} from '@/modules/reporting/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TranslationFn = (key: string, params?: any) => string

// 1. COMBINED PAYABLES VIEW
export function PayablesView({
  data,
  t = (k: string) => k,
  locale = 'en',
  dateLocale,
}: {
  data: PayablesReportData
  t?: TranslationFn
  locale?: string
  dateLocale?: string
}) {
  const { totals, payables } = data
  const isTe = locale === 'te'
  const activeDateLocale = dateLocale || (isTe ? 'te-IN' : 'en-IN')

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalIncurredLiabilities')}
          </span>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#283128]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">
              {formatCurrency(totals.totalIncurred)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalPaidOut')}
          </span>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#3F6B3A]">
              {formatCurrency(totals.totalPaid)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalOutstanding')}
          </span>
          <div className="flex items-center gap-2">
            <AlertCircle className={`w-5 h-5 ${totals.totalDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`} />
            <span className={`text-xl sm:text-2xl font-black ${totals.totalDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
              {formatCurrency(totals.totalDue)}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.tradeVsOperationalDue')}
          </span>
          <div className="text-xs space-y-0.5 mt-1 font-semibold text-[#65705F]">
            <div>{t('reports.trade')}: <span className="text-[#B94A4A] font-bold">{formatCurrency(totals.tradeDue)}</span></div>
            <div>{t('reports.externalMill')}: <span className="text-[#C8943D] font-bold">{formatCurrency(totals.externalMillDue)}</span></div>
            <div>{t('reports.operating')}: <span className="text-[#8A5A32] font-bold">{formatCurrency(totals.operatingExpenseDue)}</span></div>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{t('reports.combinedPayablesLedger')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('reports.combinedPayablesSubtitle')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {payables.length} {isTe ? 'బాకీలు' : 'Payables'}
          </span>
        </div>

        {payables.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{t('reports.noPayablesFound')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{t('reports.thPartyPayee')}</th>
                  <th className="p-3">{t('reports.thSourceObligation')}</th>
                  <th className="p-3">{t('reports.thRefDescription')}</th>
                  <th className="p-3">{t('reports.thIncurredDate')}</th>
                  <th className="p-3 text-right">{t('reports.thIncurredAmount')}</th>
                  <th className="p-3 text-right">{t('reports.thSettledAmount')}</th>
                  <th className="p-3 text-right">{t('reports.thBalanceDue')}</th>
                  <th className="p-3 text-center">{t('reports.thPaymentStatus')}</th>
                  <th className="p-3">{t('reports.thDueDate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {payables.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 font-semibold text-[#283128]">{p.partyName}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {p.type}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-[#65705F]">{p.reference}</td>
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {new Date(p.incurredDate).toLocaleDateString(activeDateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-3 text-right font-medium text-[#65705F] whitespace-nowrap">
                      {formatCurrency(p.amountIncurred)}
                    </td>
                    <td className="p-3 text-right font-semibold text-[#3F6B3A] whitespace-nowrap">
                      {formatCurrency(p.amountPaid)}
                    </td>
                    <td className="p-3 text-right whitespace-nowrap">
                      <span className={`font-bold ${p.amountDue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}`}>
                        {formatCurrency(p.amountDue)}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          p.paymentStatus === 'PAID'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                            : p.paymentStatus === 'PARTIAL'
                            ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                            : 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]'
                        }`}
                      >
                        {p.paymentStatus === 'PAID'
                          ? t('reports.statusFullyPaid')
                          : p.paymentStatus === 'PARTIAL'
                          ? t('reports.statusPartiallyPaid')
                          : t('reports.statusPaymentDue')}
                      </span>
                    </td>
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {p.dueDate
                        ? new Date(p.dueDate).toLocaleDateString(dateLocale, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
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

// 2. PURCHASE PAYMENT REPORT VIEW
export function PurchasePaymentsView({
  data,
  t = (k: string) => k,
  locale = 'en',
  dateLocale,
}: {
  data: PurchasePaymentReportData
  t?: TranslationFn
  locale?: string
  dateLocale?: string
}) {
  const { totals, payments } = data
  const isTe = locale === 'te'
  const activeDateLocale = dateLocale || (isTe ? 'te-IN' : 'en-IN')

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalPaymentsMade')}
          </span>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.paymentsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalAmountDisbursed')}
          </span>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#3F6B3A]">
              {formatCurrency(totals.totalAmountPaid)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{t('reports.purchasePaymentDisbursementRegister')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('reports.purchasePaymentDisbursementSubtitle')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {payments.length} {isTe ? 'చెల్లింపులు' : 'Payments'}
          </span>
        </div>

        {payments.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{t('reports.noPurchasePaymentsFound')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{t('purchases.paymentDateLabel')}</th>
                  <th className="p-3">{t('purchases.purchaseNumberTh')}</th>
                  <th className="p-3">{t('reports.thSupplierName')}</th>
                  <th className="p-3 text-right">{t('purchases.totalPurchaseAmount')}</th>
                  <th className="p-3 text-right">{t('purchases.paymentAmountLabel')}</th>
                  <th className="p-3">{t('purchases.paymentMethodTh')}</th>
                  <th className="p-3 text-right">{t('reports.thRemainingPayable')}</th>
                  <th className="p-3">{t('purchases.notesRemarks')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {new Date(p.paymentDate).toLocaleDateString(activeDateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-3 font-mono font-bold text-[#283128]">{p.purchaseNumber}</td>
                    <td className="p-3 font-semibold text-[#283128]">{p.supplierName}</td>
                    <td className="p-3 text-right font-medium text-[#65705F] whitespace-nowrap">
                      {formatCurrency(p.purchaseTotalAmount)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#3F6B3A] whitespace-nowrap">
                      {formatCurrency(p.paymentAmount)}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold whitespace-nowrap">
                      <span className={p.remainingPayable > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}>
                        {formatCurrency(p.remainingPayable)}
                      </span>
                    </td>
                    <td className="p-3 text-[#65705F] max-w-xs truncate">{p.notes || '—'}</td>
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

// 3. SALES PAYMENT REPORT VIEW
export function SalesPaymentsView({
  data,
  t = (k: string) => k,
  locale = 'en',
  dateLocale,
}: {
  data: SalesPaymentReportData
  t?: TranslationFn
  locale?: string
  dateLocale?: string
}) {
  const { totals, payments } = data
  const isTe = locale === 'te'
  const activeDateLocale = dateLocale || (isTe ? 'te-IN' : 'en-IN')

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalCollectionsRecorded')}
          </span>
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#283128]">{totals.paymentsCount}</span>
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#65705F] block mb-1">
            {t('reports.totalCashCollected')}
          </span>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#3F6B3A]" />
            <span className="text-xl sm:text-2xl font-black text-[#3F6B3A]">
              {formatCurrency(totals.totalAmountReceived)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#283128]">{t('reports.salesCollectionInflowRegister')}</h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('reports.salesCollectionInflowSubtitle')}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF4E6] text-[#8A5A32] rounded-full border border-[#E8D5AC]">
            {payments.length} {isTe ? 'వసూళ్లు' : 'Payments'}
          </span>
        </div>

        {payments.length === 0 ? (
          <div className="p-12 text-center text-[#65705F]">
            <p className="font-semibold text-sm">{t('reports.noSalesCollectionsFound')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF4E6] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="p-3">{t('purchases.paymentDateLabel')}</th>
                  <th className="p-3">{t('sales.saleNumberTh')}</th>
                  <th className="p-3">{t('reports.thCustomerName')}</th>
                  <th className="p-3 text-right">{t('sales.billAmountTh')}</th>
                  <th className="p-3 text-right">{t('reports.thAmountCollected')}</th>
                  <th className="p-3">{t('purchases.paymentMethodTh')}</th>
                  <th className="p-3 text-right">{t('reports.thRemainingReceivable')}</th>
                  <th className="p-3">{t('purchases.notesRemarks')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA] transition-colors">
                    <td className="p-3 text-[#65705F] whitespace-nowrap">
                      {new Date(p.paymentDate).toLocaleDateString(activeDateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="p-3 font-mono font-bold text-[#283128]">{p.saleNumber}</td>
                    <td className="p-3 font-semibold text-[#283128]">{p.customerName}</td>
                    <td className="p-3 text-right font-medium text-[#65705F] whitespace-nowrap">
                      {formatCurrency(p.saleTotalAmount)}
                    </td>
                    <td className="p-3 text-right font-bold text-[#3F6B3A] whitespace-nowrap">
                      {formatCurrency(p.paymentAmount)}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC]">
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold whitespace-nowrap">
                      <span className={p.remainingReceivable > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'}>
                        {formatCurrency(p.remainingReceivable)}
                      </span>
                    </td>
                    <td className="p-3 text-[#65705F] max-w-xs truncate">{p.notes || '—'}</td>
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
