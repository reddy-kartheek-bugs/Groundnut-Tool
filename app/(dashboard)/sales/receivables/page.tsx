import Link from 'next/link'
import {
  ArrowLeft,
  ArrowDownLeft,
  Search,
  Phone,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Tag,
  ChevronRight,
  TrendingUp,
} from 'lucide-react'
import { getCustomerReceivablesSummary } from '@/modules/sales/queries'
import { MoneySubnav } from '@/components/money-subnav'
import { getTranslations } from '@/lib/i18n/server'
import { requireRole } from '@/lib/auth'
import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { WhatsAppReminderButton } from '@/components/money/whatsapp-reminder-button'

export const dynamic = 'force-dynamic'

interface ReceivablesPageProps {
  searchParams: Promise<{
    search?: string
  }>
}

export default async function ReceivablesPage({ searchParams }: ReceivablesPageProps) {
  await requireRole('ADMIN')
  const { t } = await getTranslations()
  const params = await searchParams
  const search = params.search || ''

  const { tenantId } = await getTenantContext()
  const [summary, tenant] = await Promise.all([
    getCustomerReceivablesSummary({ search }),
    tenantId
      ? db.tenant.findUnique({
          where: { id: tenantId },
          select: { name: true, upiId: true },
        })
      : null,
  ])

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <MoneySubnav
        toReceiveDue={summary.totalReceivable}
      />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/sales"
            className="p-2.5 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
              <ArrowDownLeft className="w-7 h-7 text-[#3F6B3A]" />
              <span>{t('sales.receivablesTitle')}</span>
            </h1>
            <p className="text-sm text-[#65705F] mt-0.5">
              {t('sales.receivablesSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/money"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FFFDF7] hover:bg-[#F7F4EA] border border-[#DDD8C9] text-xs font-bold text-[#65705F] transition-colors"
          >
            <span>{t('money.toPayTab')} →</span>
          </Link>
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold shadow-xs hover:bg-[#345830] transition-colors"
          >
            + {t('sales.newSale')}
          </Link>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center justify-between">
            <span>Total To Receive</span>
            <AlertCircle className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p
            className={`text-2xl sm:text-3xl font-black tracking-tight ${
              summary.totalReceivable > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'
            }`}
          >
            ₹{summary.totalReceivable.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">
            From {summary.activeDebtorsCount} customer{summary.activeDebtorsCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center justify-between">
            <span>Total Sales Value</span>
            <Tag className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            ₹{summary.totalSalesValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">All-time commercial sales</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center justify-between">
            <span>Payments Collected</span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#3F6B3A] tracking-tight">
            ₹{summary.totalReceivedValue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">Recovered from customers</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center justify-between">
            <span>Recovery Ratio</span>
            <TrendingUp className="w-4 h-4 text-[#65705F]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            {summary.totalSalesValue > 0
              ? `${Math.round((summary.totalReceivedValue / summary.totalSalesValue) * 100)}%`
              : '100%'}
          </p>
          <p className="text-xs text-[#65705F]">Settlement completion rate</p>
        </div>
      </div>

      {summary.totalCustomerCredit > 0 && (
        <div className="p-4 bg-[#FAF4E6] border border-[#D9AD55] rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#F4E9CD] text-[#8C6418]">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#8C6418]">Customer Credit / Advance Balance on File</p>
              <p className="text-xs text-[#65705F]">Total unapplied advance credits from returned goods or overpayments across customer accounts.</p>
            </div>
          </div>
          <span className="text-lg font-black text-[#8C6418]">
            ₹{summary.totalCustomerCredit.toLocaleString('en-IN')}
          </span>
        </div>
      )}

      {/* Search Bar */}
      <form method="GET" className="relative">
        <input
          type="text"
          name="search"
          defaultValue={search}
          placeholder="Search by customer name, phone number, or town/mandi location..."
          className="w-full pl-11 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl text-sm text-[#283128] placeholder-[#65705F]/60 focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] shadow-xs"
        />
        <Search className="w-5 h-5 text-[#65705F] absolute left-4 top-3.5" />
      </form>

      {/* Debtors List */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#283128] flex items-center justify-between">
          <span>Customers With Outstanding Balance ({summary.debtors.length})</span>
          <span className="text-xs font-semibold text-[#65705F]">
            Prioritized by highest balance due
          </span>
        </h2>

        {summary.debtors.length === 0 ? (
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] text-[#3F6B3A] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#283128]">
              {search ? 'No Matching Customers Found' : 'No Outstanding Receivables!'}
            </h3>
            <p className="text-xs text-[#65705F] max-w-sm mx-auto">
              {search
                ? `No debtor customer matches "${search}". Try another keyword.`
                : 'All customers have fully settled their accounts. There are currently zero pending dues.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.debtors.map((debtor) => (
              <div
                key={debtor.customer.id}
                className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4 hover:border-[#C8943D] transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[#283128] text-base">{debtor.customer.name}</h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] uppercase">
                        {debtor.customer.contactType}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#65705F] mt-1">
                      {debtor.customer.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                          {debtor.customer.phone}
                        </span>
                      )}
                      {debtor.customer.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C8943D]" />
                          {debtor.customer.location}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold text-[#966B24] uppercase">Balance Due</div>
                    <div className="text-xl font-black text-[#C8943D]">
                      ₹{debtor.totalDue.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs">
                  <div>
                    <span className="text-[#65705F] text-[11px]">Total Purchased:</span>
                    <div className="font-bold text-[#283128]">
                      ₹{debtor.totalSales.toLocaleString('en-IN')} ({debtor.salesCount} sale{debtor.salesCount === 1 ? '' : 's'})
                    </div>
                  </div>
                  <div>
                    <span className="text-[#65705F] text-[11px]">Paid to Date:</span>
                    <div className="font-bold text-[#3F6B3A]">
                      ₹{debtor.totalReceived.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#DDD8C9]/60 text-xs">
                  <div className="text-[#65705F] text-[11px]">
                    {debtor.lastSaleDate ? (
                      <span>
                        Last sale on{' '}
                        {new Date(debtor.lastSaleDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    ) : (
                      <span>No recent sales</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <WhatsAppReminderButton
                      contactId={debtor.customer.id}
                      contactName={debtor.customer.name}
                      contactPhone={debtor.customer.phone}
                      amountDue={debtor.totalDue}
                      oldestSaleDate={debtor.lastSaleDate ? debtor.lastSaleDate.toISOString() : null}
                      businessName={tenant?.name}
                      upiId={tenant?.upiId}
                    />
                    <Link
                      href={`/contacts/${debtor.customer.id}`}
                      className="text-[#65705F] hover:text-[#283128] font-bold"
                    >
                      Profile
                    </Link>
                    <Link
                      href={`/sales?customerId=${debtor.customer.id}`}
                      className="inline-flex items-center gap-1 text-[#3F6B3A] font-bold hover:underline"
                    >
                      <span>View Sales</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
