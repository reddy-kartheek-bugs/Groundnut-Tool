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
  Truck,
} from 'lucide-react'
import { getPayablesSummary } from '@/modules/finance/queries'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { getTranslations } from '@/lib/i18n/server'
import { requireRole } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { RecordMillPaymentModal } from './record-mill-payment-modal'
import { RecordExpensePaymentModal } from './record-expense-payment-modal'
import { SettleHamaliModal } from '@/components/settle-hamali-modal'
import { MoneySubnav } from '@/components/money-subnav'

export const dynamic = 'force-dynamic'

interface MoneyPageProps {
  searchParams: Promise<{
    tab?: string
    search?: string
  }>
}

export default async function MoneyPage({ searchParams }: MoneyPageProps) {
  await requireRole('ADMIN')
  const { t, locale } = await getTranslations()
  const params = await searchParams
  const search = params.search || ''
  const tab = params.tab || 'ALL'

  const [payables, receivablesSummary] = await Promise.all([
    getPayablesSummary({ search }),
    getCustomerReceivablesSummary(),
  ])

  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'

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
            <span>{t('money.moneyCashflowToPay')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('money.payablesLedgerSubtitle')}
          </p>
        </div>

        {/* Dual Cashflow Toggle */}
        <div className="flex items-center gap-1.5 p-1 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs font-bold">
          <span className="px-3.5 py-1.5 rounded-lg bg-white text-[#B94A4A] shadow-xs flex items-center gap-1.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
            {t('money.toPayPill', { amount: payables.totalPayablesDue.toLocaleString('en-IN') })}
          </span>
          <Link
            href="/sales/receivables"
            className="px-3.5 py-1.5 rounded-lg text-[#3F6B3A] hover:bg-[#EBF2E8] transition-colors flex items-center gap-1.5"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            {t('money.toReceivePill', { amount: receivablesSummary.totalReceivable.toLocaleString('en-IN') })}
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outstanding Payables */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.totalToPay')}</span>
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
            {t('money.payablesBreakdown', {
              suppliers: payables.suppliersCount,
              mills: payables.millsCount,
              expenses: payables.expensesCount,
            })}
          </p>
        </div>

        {/* Supplier Dues */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.farmerSupplierDues')}</span>
            <ShoppingBag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            ₹{payables.totalSupplierDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{t('money.procurementPurchasesDesc')}</p>
        </div>

        {/* External Mill Dues */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.externalMillDues')}</span>
            <Building2 className="w-4 h-4 text-[#8A5A32]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#8A5A32] tracking-tight">
            ₹{payables.totalMillDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{t('money.millingFeesDesc')}</p>
        </div>

        {/* Operating Expenses Dues */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.operatingExpensesDue')}</span>
            <Receipt className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#C8943D] tracking-tight">
            ₹{payables.totalExpensesDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{t('money.unpaidExpensesDesc')}</p>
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
            placeholder={t('money.searchPlaceholder')}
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
            {t('money.allPayablesTab')}
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'SUPPLIERS', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'SUPPLIERS'
                ? 'bg-white text-[#B94A4A] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('money.suppliersTab', { count: payables.suppliersCount })}
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'MILLS', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'MILLS'
                ? 'bg-white text-[#8A5A32] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('money.externalMillsTab', { count: payables.millsCount })}
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'EXPENSES', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'EXPENSES'
                ? 'bg-white text-[#C8943D] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('money.operatingExpensesTabCount', { count: payables.expensesCount })}
          </Link>
          <Link
            href={`/money?${new URLSearchParams({ tab: 'WORKERS', ...(search ? { search } : {}) }).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              tab === 'WORKERS'
                ? 'bg-white text-[#3F6B3A] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('money.workersTab', { count: payables.workersCount })}
          </Link>
        </div>
      </div>

      {/* SECTION 1: SUPPLIERS */}
      {(tab === 'ALL' || tab === 'SUPPLIERS') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#3F6B3A]" />
              <span>{t('money.supplierFarmerPayables')}</span>
              <span className="text-xs font-semibold text-[#65705F]">
                {t('money.partiesWithOutstanding', { count: payables.suppliersCount })}
              </span>
            </h2>
            <span className="text-xs font-black text-[#B94A4A]">
              {t('money.subtotal', { amount: payables.totalSupplierDue.toLocaleString('en-IN') })}
            </span>
          </div>

          {payables.suppliers.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              {t('money.noSupplierBalances')}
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
                        <span className="text-[10px] text-[#65705F] block">{t('money.totalBought')}</span>
                        <span className="font-bold text-[#283128]">
                          ₹{s.totalPurchased.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#65705F] block">{t('money.paid')}</span>
                        <span className="font-bold text-[#3F6B3A]">
                          ₹{s.totalPaid.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#B94A4A] font-bold block">{t('money.balanceDue')}</span>
                        <span className="font-black text-[#B94A4A]">
                          ₹{s.amountDue.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
                    <span className="text-[#65705F]">{t('money.purchasesCount', { count: s.purchasesCount })}</span>
                    <Link
                      href={`/purchases?search=${encodeURIComponent(s.name)}`}
                      className="font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
                    >
                      <span>{t('money.viewOrdersAndPay')}</span>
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
              <span>{t('money.externalMillPayables')}</span>
              <span className="text-xs font-semibold text-[#65705F]">
                {t('money.millsWithOutstanding', { count: payables.millsCount })}
              </span>
            </h2>
            <span className="text-xs font-black text-[#8A5A32]">
              {t('money.subtotal', { amount: payables.totalMillDue.toLocaleString('en-IN') })}
            </span>
          </div>

          {payables.mills.filter((m) => (tab === 'ALL' ? m.amountDue > 0 : true)).length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              {t('money.noMillBalances')}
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
                            {t('money.processingRuns', { count: m.runsCount })} • {m.totalBagsProcessed} {t('common.bags')}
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
                          {m.paymentStatus === 'PAID' ? t('common.statusPaid') : m.paymentStatus === 'PARTIAL' ? t('common.statusPartial') : t('common.statusUnpaid')}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-[#F7F4EA] p-2.5 rounded-xl text-center text-xs">
                        <div>
                          <span className="text-[10px] text-[#65705F] block">{t('money.incurred')}</span>
                          <span className="font-bold text-[#283128]">
                            ₹{m.totalCost.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#65705F] block">{t('money.paid')}</span>
                          <span className="font-bold text-[#3F6B3A]">
                            ₹{m.totalPaid.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#8A5A32] font-bold block">
                            {t('money.balanceDue')}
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
                        <span>{t('money.viewRuns')}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>

                      <RecordMillPaymentModal
                        millName={m.millName}
                        contactId={m.contactId || undefined}
                        amountDue={m.amountDue}
                        triggerText={m.amountDue > 0 ? t('money.payMillBtn') : t('money.recordAdditionalPayment')}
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
              <span>{t('money.operatingExpensePayables')}</span>
              <span className="text-xs font-semibold text-[#65705F]">
                {t('money.unpaidExpenseRecords', { count: payables.expensesCount })}
              </span>
            </h2>
            <Link
              href="/expenses/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
            >
              {t('money.recordExpenseLink')}
            </Link>
          </div>

          {payables.expenses.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              {t('money.noOperatingExpenseDues')}
            </div>
          ) : (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
                  <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                    <tr>
                      <th className="py-3.5 px-4">{t('money.dateIncurredTh')}</th>
                      <th className="py-3.5 px-4">{t('money.categoryTh')}</th>
                      <th className="py-3.5 px-4">{t('money.descriptionTh')}</th>
                      <th className="py-3.5 px-4 text-right">{t('money.amountIncurredTh')}</th>
                      <th className="py-3.5 px-4 text-right">{t('money.amountPaidTh')}</th>
                      <th className="py-3.5 px-4 text-right">{t('money.amountDueTh')}</th>
                      <th className="py-3.5 px-4">{t('money.statusTh')}</th>
                      <th className="py-3.5 px-4 text-right">{t('money.actionTh')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDD8C9]">
                    {payables.expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap text-[#65705F] font-medium">
                          {new Date(exp.expenseDate).toLocaleDateString(dateLocale, {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]">
                              {exp.category.replace('_', ' ')}
                            </span>
                            {exp.procurementTrip && (
                              <Link
                                href={`/purchases/trips/${exp.procurementTrip.id}`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] hover:underline"
                                title={`Linked to Trip #${exp.procurementTrip.tripNumber}`}
                              >
                                <Truck className="w-2.5 h-2.5" />
                                <span>Trip #{exp.procurementTrip.tripNumber}</span>
                              </Link>
                            )}
                          </div>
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
                            {exp.paymentStatus === 'UNPAID' ? t('common.statusUnpaid') : t('common.statusPartial')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {exp.category === 'LABOUR' && exp.procurementTripId ? (
                            <SettleHamaliModal
                              tripId={exp.procurementTripId}
                              tripNumber={exp.procurementTrip?.tripNumber}
                              expenseId={exp.id}
                              workerName={exp.description}
                              amountDue={exp.amountDue}
                              mode="SINGLE"
                              triggerIcon={true}
                              triggerText={t('money.settleHamaliBtn') || 'Settle Hamali'}
                              triggerClassName="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#3F6B3A] text-white hover:bg-[#2F562C] text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                            />
                          ) : (
                            <RecordExpensePaymentModal
                              expenseId={exp.id}
                              description={exp.description}
                              category={exp.category}
                              totalAmount={exp.amount}
                              amountPaid={exp.amountPaid}
                              amountDue={exp.amountDue}
                              triggerText={t('money.payBtn')}
                              triggerClassName="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#3F6B3A] text-white hover:bg-[#345830] text-xs font-bold transition-colors shadow-2xs cursor-pointer"
                            />
                          )}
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
              <span>{t('money.workforceCompensationLedger')}</span>
              <span className="text-xs font-semibold text-[#65705F]">
                ({payables.workersCount} {t('money.workersTab', { count: payables.workersCount })})
              </span>
            </h2>
            <Link
              href="/workers/new"
              className="text-xs font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
            >
              {t('money.addWorkerLink')}
            </Link>
          </div>

          {payables.workers.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 text-center text-xs text-[#65705F]">
              {t('money.noActiveWorkersRecorded')}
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
                        {w.workerType === 'DAILY' ? t('workers.daily') : t('workers.monthly')}
                      </span>
                    </div>

                    <div className="bg-[#F7F4EA] p-2 rounded-xl text-xs">
                      <span className="text-[10px] text-[#65705F] block">{t('money.compensationTh')}</span>
                      <span className="font-bold text-[#283128]">
                        {w.workerType === 'DAILY'
                          ? w.dailyWage ? `₹${w.dailyWage} / ${t('common.date')}` : t('money.variablePerDay')
                          : w.monthlySalary ? `₹${w.monthlySalary} / mo` : t('money.monthlySalaryUnit')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[#65705F]">{t('money.totalPaidLabel')}</span>
                      <span className="font-black text-[#3F6B3A]">
                        ₹{w.totalPaid.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#65705F]">
                      {w.lastPaymentDate
                        ? t('money.paidDateLabel', {
                            date: new Date(w.lastPaymentDate).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short' }),
                          })
                        : t('money.noPayments')}
                    </span>
                    <Link
                      href={`/workers/${w.id}`}
                      className="font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
                    >
                      <span>{t('money.payWorker')}</span>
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

