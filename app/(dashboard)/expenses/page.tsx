import Link from 'next/link'
import {
  Receipt,
  Plus,
  Search,
  IndianRupee,
  Building2,
  Truck,
  Flame,
  Cog,
  Users,
  Calendar,
  Layers,
} from 'lucide-react'
import {
  getExpenses,
  getExpenseSummary,
  type ExpenseCategory,
  type ExpenseListItem,
} from '@/modules/finance/queries'
import { RecordExpensePaymentModal } from '@/app/(dashboard)/money/record-expense-payment-modal'
import { MoneySubnav } from '@/components/money-subnav'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

interface ExpensesPageProps {
  searchParams: Promise<{
    category?: string
    search?: string
  }>
}

const categoryIcons: Record<string, React.ReactNode> = {
  MILL_RENT: <Building2 className="w-4 h-4 text-[#8A5A32]" />,
  TRANSPORT: <Truck className="w-4 h-4 text-[#3F6B3A]" />,
  FUEL: <Flame className="w-4 h-4 text-[#C8943D]" />,
  PROCESSING: <Cog className="w-4 h-4 text-[#65705F]" />,
  LABOUR: <Users className="w-4 h-4 text-[#3F6B3A]" />,
  OTHER: <Layers className="w-4 h-4 text-[#65705F]" />,
}

const categoryBadgeStyles: Record<string, string> = {
  MILL_RENT: 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]',
  TRANSPORT: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  FUEL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  PROCESSING: 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]',
  LABOUR: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  OTHER: 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]',
}

export default async function ExpensesPage({ searchParams }: ExpensesPageProps) {
  const { t } = await getTranslations()
  const params = await searchParams
  const categoryParam = params.category as ExpenseCategory | 'ALL' | undefined
  const search = params.search || ''

  const [expenses, summary] = await Promise.all([
    getExpenses({
      category:
        categoryParam &&
        ['MILL_RENT', 'TRANSPORT', 'FUEL', 'PROCESSING', 'LABOUR', 'OTHER'].includes(
          categoryParam
        )
          ? categoryParam
          : 'ALL',
      search,
    }),
    getExpenseSummary(),
  ])

  const categoryLabels: Record<string, string> = {
    MILL_RENT: t('expenses.categoryMillRent'),
    TRANSPORT: t('expenses.categoryTransport'),
    FUEL: t('expenses.categoryFuel'),
    PROCESSING: t('expenses.categoryProcessing'),
    LABOUR: t('expenses.categoryLabour'),
    OTHER: t('expenses.categoryOther'),
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <MoneySubnav />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-[#3F6B3A]" />
            <span>{t('expenses.title')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('expenses.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/money"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FFFDF7] hover:bg-[#F7F4EA] border border-[#DDD8C9] text-xs font-bold text-[#65705F] transition-colors"
          >
            <span>{t('expenses.payablesLink')}</span>
          </Link>
          <Link
            href="/expenses/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] font-bold text-xs transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('expenses.newExpense')}</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>{t('expenses.totalIncurred')}</span>
            <IndianRupee className="w-4 h-4 text-[#283128]" />
          </div>
          <p className="text-2xl font-black text-[#283128]">
            ₹{summary.totalIncurredAllTime.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('expenses.totalExpensesCount', { count: summary.count })}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>{t('expenses.totalPaid')}</span>
            <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl font-black text-[#3F6B3A]">
            ₹{summary.totalPaidAllTime.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('expenses.fullyPaidCount', { count: summary.paidCount })}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>{t('expenses.outstandingDue')}</span>
            <IndianRupee className="w-4 h-4 text-[#B94A4A]" />
          </div>
          <p className="text-2xl font-black text-[#B94A4A]">
            ₹{summary.totalDueAllTime.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('expenses.pendingPartialCount', { count: summary.unpaidCount + summary.partialCount })}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>{t('expenses.thisMonth')}</span>
            <Calendar className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-2xl font-black text-[#C8943D]">
            ₹{summary.totalThisMonth.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#65705F]">{t('expenses.currentBillingPeriod')}</p>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <form method="GET" action="/expenses" className="w-full sm:w-80 relative">
          <Search className="w-4 h-4 text-[#65705F] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder={t('expenses.searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
          />
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto p-1 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] text-xs font-bold">
          <Link
            href={`/expenses?${new URLSearchParams(search ? { search } : {}).toString()}`}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
              !categoryParam || categoryParam === 'ALL'
                ? 'bg-white text-[#283128] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            {t('expenses.allCategories')}
          </Link>
          {(
            [
              ['MILL_RENT', categoryLabels.MILL_RENT],
              ['TRANSPORT', categoryLabels.TRANSPORT],
              ['FUEL', categoryLabels.FUEL],
              ['PROCESSING', categoryLabels.PROCESSING],
              ['LABOUR', categoryLabels.LABOUR],
              ['OTHER', categoryLabels.OTHER],
            ] as const
          ).map(([cat, label]) => (
            <Link
              key={cat}
              href={`/expenses?${new URLSearchParams({ category: cat, ...(search ? { search } : {}) }).toString()}`}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                categoryParam === cat
                  ? 'bg-white text-[#3F6B3A] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Expenses Table */}
      {expenses.length === 0 ? (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <Receipt className="w-12 h-12 text-[#65705F]/40 mx-auto" />
          <h3 className="text-base font-bold text-[#283128]">{t('expenses.emptyExpenses')}</h3>
          <p className="text-xs text-[#65705F] max-w-sm mx-auto">
            {search
              ? t('expenses.noExpensesMatch')
              : t('expenses.subtitle')}
          </p>
          <Link
            href="/expenses/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold hover:bg-[#345830] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t('expenses.newExpense')}</span>
          </Link>
        </div>
      ) : (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128] min-w-[860px]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">{t('expenses.dateTh')}</th>
                  <th className="py-3.5 px-4">{t('expenses.categoryTh')}</th>
                  <th className="py-3.5 px-4 min-w-[180px]">{t('expenses.descriptionTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('expenses.amountTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('expenses.paidTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('expenses.dueTh')}</th>
                  <th className="py-3.5 px-4">{t('expenses.statusTh')}</th>
                  <th className="py-3.5 px-4 text-right">{t('expenses.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {expenses.map((exp: ExpenseListItem) => (
                  <tr key={exp.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#283128] whitespace-nowrap">
                    {new Date(exp.expenseDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border uppercase ${
                        categoryBadgeStyles[exp.category] || 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]'
                      }`}
                    >
                      {categoryIcons[exp.category]}
                      <span>{exp.category.replace('_', ' ')}</span>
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
                  <td className="py-3.5 px-4 text-right font-bold text-[#283128] whitespace-nowrap">
                    ₹{exp.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-[#3F6B3A] whitespace-nowrap">
                    ₹{exp.amountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-[#B94A4A] whitespace-nowrap">
                    ₹{exp.amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                        exp.paymentStatus === 'PAID'
                          ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                          : exp.paymentStatus === 'PARTIAL'
                          ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                          : 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]'
                      }`}
                    >
                      {exp.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {exp.amountDue > 0 ? (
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
                    ) : (
                      <span className="text-xs font-semibold text-[#3F6B3A] px-2 py-1">
                        Settled
                      </span>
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
)
}
