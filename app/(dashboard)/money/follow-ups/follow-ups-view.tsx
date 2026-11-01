'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import {
  CalendarClock,
  Search,
  Phone,
  MapPin,
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Clock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { MoneySubnav } from '@/components/money-subnav'
import { UpdatePromisedDateModal } from '@/components/money/update-promised-date-modal'
import { CreateFollowUpTaskModal } from '@/components/money/create-follow-up-task-modal'
import { RecordExpensePaymentModal } from '@/app/(dashboard)/money/record-expense-payment-modal'
import { RecordPaymentModal as CustomerPaymentModal } from '@/app/(dashboard)/sales/[id]/record-payment-modal'
import SupplierPaymentModal from '@/app/(dashboard)/purchases/[id]/record-payment-modal'
import { WhatsAppReminderButton } from '@/components/money/whatsapp-reminder-button'
import {
  CustomerFollowUpItem,
  SupplierFollowUpItem,
  ExpenseFollowUpItem,
  PaymentFollowUpSummary,
} from '@/modules/finance/follow-up-queries'
import { DueDateStatus } from '@/modules/finance/follow-up-rules'
import { useTranslation } from '@/lib/i18n/context'
import CustomSelect from '@/components/ui/custom-select'

interface FollowUpsViewProps {
  summary: PaymentFollowUpSummary
  customerFollowUps: CustomerFollowUpItem[]
  supplierFollowUps: SupplierFollowUpItem[]
  expenseFollowUps: ExpenseFollowUpItem[]
  initialTab?: 'RECEIVE' | 'PAY' | 'EXPENSES'
  initialStatus?: string
}

type SortOption =
  | 'OVERDUE_FIRST'
  | 'OLDEST_OUTSTANDING'
  | 'HIGHEST_DUE'
  | 'NEAREST_DUE_DATE'
  | 'NEAREST_FOLLOWUP'

export function FollowUpsView({
  summary,
  customerFollowUps,
  supplierFollowUps,
  expenseFollowUps,
  initialTab = 'RECEIVE',
  initialStatus = 'ALL',
}: FollowUpsViewProps) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'RECEIVE' | 'PAY' | 'EXPENSES'>(initialTab)
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus)
  const [searchTerm, setSearchTerm] = useState<string>('')
  const [sortBy, setSortBy] = useState<SortOption>('OVERDUE_FIRST')
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)

  // Status Badge Component
  const renderDueDateBadge = (status: DueDateStatus, dateStr: string | null) => {
    if (!dateStr || status === 'NO_DUE_DATE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F7F4EA] border border-[#DDD8C9] text-[#65705F]">
          <Clock className="w-3 h-3 text-[#65705F]" />
          <span>{t('common.statusNoDueDate')}</span>
        </span>
      )
    }

    const formattedDate = new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

    if (status === 'OVERDUE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FDF2F2] border border-[#F5C2C2] text-[#B94A4A]">
          <AlertCircle className="w-3 h-3" />
          <span>{t('common.statusOverdue')} · {formattedDate}</span>
        </span>
      )
    }

    if (status === 'DUE_TODAY') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FAF4E6] border border-[#E8D5AC] text-[#C8943D] animate-pulse">
          <Clock className="w-3 h-3" />
          <span>{t('common.statusDueToday')} · {formattedDate}</span>
        </span>
      )
    }

    if (status === 'DUE_SOON') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FAF0E6] border border-[#EACBB0] text-[#8A5A32]">
          <Clock className="w-3 h-3" />
          <span>{t('common.statusDueSoon')} · {formattedDate}</span>
        </span>
      )
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#EBF2E8] border border-[#C5D8C0] text-[#3F6B3A]">
        <Calendar className="w-3 h-3" />
        <span>{t('common.statusUpcoming')} · {formattedDate}</span>
      </span>
    )
  }

  // Filter & Sort Logic for Customers
  const filteredCustomers = useMemo(() => {
    let list = [...customerFollowUps]

    if (statusFilter !== 'ALL') {
      list = list.filter((c) => c.dueDateStatus === statusFilter)
    }

    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase().trim()
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.phone && c.phone.includes(q)) ||
          (c.location && c.location.toLowerCase().includes(q))
      )
    }

    list.sort((a, b) => {
      if (sortBy === 'OVERDUE_FIRST') {
        const order: Record<DueDateStatus, number> = {
          OVERDUE: 1,
          DUE_TODAY: 2,
          DUE_SOON: 3,
          UPCOMING: 4,
          NO_DUE_DATE: 5,
        }
        if (order[a.dueDateStatus] !== order[b.dueDateStatus]) {
          return order[a.dueDateStatus] - order[b.dueDateStatus]
        }
        return b.totalOutstanding - a.totalOutstanding
      }
      if (sortBy === 'OLDEST_OUTSTANDING') {
        const dateA = a.oldestSaleDate ? new Date(a.oldestSaleDate).getTime() : Infinity
        const dateB = b.oldestSaleDate ? new Date(b.oldestSaleDate).getTime() : Infinity
        return dateA - dateB
      }
      if (sortBy === 'HIGHEST_DUE') {
        return b.totalOutstanding - a.totalOutstanding
      }
      if (sortBy === 'NEAREST_DUE_DATE') {
        const dateA = a.promisedPaymentDate ? new Date(a.promisedPaymentDate).getTime() : Infinity
        const dateB = b.promisedPaymentDate ? new Date(b.promisedPaymentDate).getTime() : Infinity
        return dateA - dateB
      }
      if (sortBy === 'NEAREST_FOLLOWUP') {
        const dateA = a.nextFollowUpDate ? new Date(a.nextFollowUpDate).getTime() : Infinity
        const dateB = b.nextFollowUpDate ? new Date(b.nextFollowUpDate).getTime() : Infinity
        return dateA - dateB
      }
      return 0
    })

    return list
  }, [customerFollowUps, statusFilter, searchTerm, sortBy])

  // Filter & Sort Logic for Suppliers
  const filteredSuppliers = useMemo(() => {
    let list = [...supplierFollowUps]

    if (statusFilter !== 'ALL') {
      list = list.filter((s) => s.dueDateStatus === statusFilter)
    }

    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase().trim()
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.phone && s.phone.includes(q)) ||
          (s.location && s.location.toLowerCase().includes(q))
      )
    }

    list.sort((a, b) => {
      if (sortBy === 'OVERDUE_FIRST') {
        const order: Record<DueDateStatus, number> = {
          OVERDUE: 1,
          DUE_TODAY: 2,
          DUE_SOON: 3,
          UPCOMING: 4,
          NO_DUE_DATE: 5,
        }
        if (order[a.dueDateStatus] !== order[b.dueDateStatus]) {
          return order[a.dueDateStatus] - order[b.dueDateStatus]
        }
        return b.totalOutstanding - a.totalOutstanding
      }
      if (sortBy === 'OLDEST_OUTSTANDING') {
        const dateA = a.oldestPurchaseDate ? new Date(a.oldestPurchaseDate).getTime() : Infinity
        const dateB = b.oldestPurchaseDate ? new Date(b.oldestPurchaseDate).getTime() : Infinity
        return dateA - dateB
      }
      if (sortBy === 'HIGHEST_DUE') {
        return b.totalOutstanding - a.totalOutstanding
      }
      if (sortBy === 'NEAREST_DUE_DATE') {
        const dateA = a.promisedPaymentDate ? new Date(a.promisedPaymentDate).getTime() : Infinity
        const dateB = b.promisedPaymentDate ? new Date(b.promisedPaymentDate).getTime() : Infinity
        return dateA - dateB
      }
      if (sortBy === 'NEAREST_FOLLOWUP') {
        const dateA = a.nextFollowUpDate ? new Date(a.nextFollowUpDate).getTime() : Infinity
        const dateB = b.nextFollowUpDate ? new Date(b.nextFollowUpDate).getTime() : Infinity
        return dateA - dateB
      }
      return 0
    })

    return list
  }, [supplierFollowUps, statusFilter, searchTerm, sortBy])

  // Filter & Sort Logic for Expenses
  const filteredExpenses = useMemo(() => {
    let list = [...expenseFollowUps]

    if (statusFilter !== 'ALL') {
      list = list.filter((e) => e.dueDateStatus === statusFilter)
    }

    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase().trim()
      list = list.filter(
        (e) =>
          e.description.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          (e.notes && e.notes.toLowerCase().includes(q))
      )
    }

    list.sort((a, b) => {
      if (sortBy === 'OVERDUE_FIRST') {
        const order: Record<DueDateStatus, number> = {
          OVERDUE: 1,
          DUE_TODAY: 2,
          DUE_SOON: 3,
          UPCOMING: 4,
          NO_DUE_DATE: 5,
        }
        if (order[a.dueDateStatus] !== order[b.dueDateStatus]) {
          return order[a.dueDateStatus] - order[b.dueDateStatus]
        }
        return b.amountOutstanding - a.amountOutstanding
      }
      if (sortBy === 'OLDEST_OUTSTANDING') {
        return new Date(a.expenseDate).getTime() - new Date(b.expenseDate).getTime()
      }
      if (sortBy === 'HIGHEST_DUE') {
        return b.amountOutstanding - a.amountOutstanding
      }
      if (sortBy === 'NEAREST_DUE_DATE') {
        const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity
        const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity
        return dateA - dateB
      }
      if (sortBy === 'NEAREST_FOLLOWUP') {
        const dateA = a.nextFollowUpDate ? new Date(a.nextFollowUpDate).getTime() : Infinity
        const dateB = b.nextFollowUpDate ? new Date(b.nextFollowUpDate).getTime() : Infinity
        return dateA - dateB
      }
      return 0
    })

    return list
  }, [expenseFollowUps, statusFilter, searchTerm, sortBy])

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Subnavigation Bar */}
      <MoneySubnav
        toPayDue={summary.toPay.totalSupplierOutstanding + summary.expenses.totalOutstanding}
        toReceiveDue={summary.toReceive.totalOutstanding}
        followUpsCount={summary.followUpTasks.totalPending}
      />

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <CalendarClock className="w-7 h-7 text-[#C8943D]" />
            <span>{t('money.followUpsTitle')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('money.followUpsSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/tasks"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-xs font-bold text-[#283128] transition-colors"
          >
            <CalendarCheck className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('tasks.calendarView')} →</span>
          </Link>
        </div>
      </div>

      {/* Top Fact-Based KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* To Receive Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.kpiToReceive')}</span>
            <ArrowDownLeft className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#3F6B3A] tracking-tight">
            ₹{summary.toReceive.totalOutstanding.toLocaleString('en-IN')}
          </p>
          <div className="flex items-center gap-2 text-xs pt-1 text-[#65705F]">
            {summary.toReceive.overdueCount > 0 && (
              <span className="text-[#B94A4A] font-bold">
                {summary.toReceive.overdueCount} {t('common.statusOverdue').toLowerCase()}
              </span>
            )}
            {summary.toReceive.dueTodayCount > 0 && (
              <span className="text-[#C8943D] font-bold">
                · {summary.toReceive.dueTodayCount} {t('common.statusDueToday').toLowerCase()}
              </span>
            )}
            {summary.toReceive.dueSoonCount > 0 && (
              <span className="text-[#8A5A32] font-semibold">
                · {summary.toReceive.dueSoonCount} {t('common.statusDueSoon').toLowerCase()}
              </span>
            )}
            {summary.toReceive.overdueCount === 0 &&
              summary.toReceive.dueTodayCount === 0 &&
              summary.toReceive.dueSoonCount === 0 && (
                <span>{summary.toReceive.totalCustomers} parties</span>
              )}
          </div>
        </div>

        {/* To Pay Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.kpiToPay')}</span>
            <ArrowUpRight className="w-4 h-4 text-[#B94A4A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#B94A4A] tracking-tight">
            ₹{summary.toPay.totalSupplierOutstanding.toLocaleString('en-IN')}
          </p>
          <div className="flex items-center gap-2 text-xs pt-1 text-[#65705F]">
            {summary.toPay.overdueCount > 0 && (
              <span className="text-[#B94A4A] font-bold">
                {summary.toPay.overdueCount} {t('common.statusOverdue').toLowerCase()}
              </span>
            )}
            {summary.toPay.dueTodayCount > 0 && (
              <span className="text-[#C8943D] font-bold">
                · {summary.toPay.dueTodayCount} {t('common.statusDueToday').toLowerCase()}
              </span>
            )}
            {summary.toPay.dueSoonCount > 0 && (
              <span className="text-[#8A5A32] font-semibold">
                · {summary.toPay.dueSoonCount} {t('common.statusDueSoon').toLowerCase()}
              </span>
            )}
            {summary.toPay.overdueCount === 0 &&
              summary.toPay.dueTodayCount === 0 &&
              summary.toPay.dueSoonCount === 0 && (
                <span>{summary.toPay.totalSuppliers} suppliers</span>
              )}
          </div>
        </div>

        {/* Operating Expenses Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.kpiExpenses')}</span>
            <Receipt className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#8A5A32] tracking-tight">
            ₹{summary.expenses.totalOutstanding.toLocaleString('en-IN')}
          </p>
          <div className="flex items-center gap-2 text-xs pt-1 text-[#65705F]">
            <span>{summary.expenses.count} {t('expenses.title').toLowerCase()}</span>
            {summary.expenses.overdueCount > 0 && (
              <span className="text-[#B94A4A] font-bold">
                · {summary.expenses.overdueCount} {t('common.statusOverdue').toLowerCase()}
              </span>
            )}
          </div>
        </div>

        {/* Follow-up Tasks Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-xs font-bold uppercase tracking-wider">
            <span>{t('money.kpiPendingTasks')}</span>
            <CalendarCheck className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
            {summary.followUpTasks.totalPending}
          </p>
          <div className="flex items-center gap-2 text-xs pt-1 text-[#65705F]">
            {summary.followUpTasks.overdueCount > 0 && (
              <span className="text-[#B94A4A] font-bold">
                {summary.followUpTasks.overdueCount} {t('common.statusOverdue').toLowerCase()}
              </span>
            )}
            {summary.followUpTasks.todayCount > 0 && (
              <span className="text-[#3F6B3A] font-bold">
                · {summary.followUpTasks.todayCount} {t('common.statusDueToday').toLowerCase()}
              </span>
            )}
            <span className="text-[#65705F]">
              · {summary.followUpTasks.upcomingCount} {t('common.statusUpcoming').toLowerCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="border-b border-[#DDD8C9] bg-[#F7F4EA] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setActiveTab('RECEIVE')
                setExpandedRowId(null)
              }}
              className={cn(
                'px-4 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-2',
                activeTab === 'RECEIVE'
                  ? 'bg-white text-[#3F6B3A] shadow-xs border border-[#DDD8C9]'
                  : 'text-[#65705F] hover:text-[#283128] hover:bg-white/60'
              )}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>{t('money.tabCustomers')}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#EBF2E8] text-[#3F6B3A]">
                {customerFollowUps.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('PAY')
                setExpandedRowId(null)
              }}
              className={cn(
                'px-4 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-2',
                activeTab === 'PAY'
                  ? 'bg-white text-[#B94A4A] shadow-xs border border-[#DDD8C9]'
                  : 'text-[#65705F] hover:text-[#283128] hover:bg-white/60'
              )}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>{t('money.tabSuppliers')}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#FDF2F2] text-[#B94A4A]">
                {supplierFollowUps.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('EXPENSES')
                setExpandedRowId(null)
              }}
              className={cn(
                'px-4 py-2 rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-2',
                activeTab === 'EXPENSES'
                  ? 'bg-white text-[#8A5A32] shadow-xs border border-[#DDD8C9]'
                  : 'text-[#65705F] hover:text-[#283128] hover:bg-white/60'
              )}
            >
              <Receipt className="w-4 h-4" />
              <span>{t('money.tabExpenses')}</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#FAF0E6] text-[#8A5A32]">
                {expenseFollowUps.length}
              </span>
            </button>
          </div>

          <div className="text-xs text-[#65705F]">
            {activeTab === 'RECEIVE' && `${filteredCustomers.length} records`}
            {activeTab === 'PAY' && `${filteredSuppliers.length} records`}
            {activeTab === 'EXPENSES' && `${filteredExpenses.length} records`}
          </div>
        </div>

        {/* Filter and Search Controls Bar */}
        <div className="p-4 border-b border-[#DDD8C9] bg-white flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('common.searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <div className="w-48">
              <CustomSelect
                value={statusFilter}
                onChange={setStatusFilter}
                size="sm"
                options={[
                  { value: 'ALL', label: t('money.filterAll') },
                  { value: 'OVERDUE', label: t('money.filterOverdue'), badge: 'OVERDUE', badgeColor: 'red' as const },
                  { value: 'DUE_TODAY', label: t('money.filterDueToday'), badge: 'TODAY', badgeColor: 'gold' as const },
                  { value: 'DUE_SOON', label: t('money.filterDueSoon'), badge: 'SOON', badgeColor: 'stone' as const },
                  { value: 'UPCOMING', label: t('money.filterUpcoming'), badge: 'UPCOMING', badgeColor: 'stone' as const },
                  { value: 'NO_DUE_DATE', label: t('money.filterNoDueDate'), badge: 'NO DATE', badgeColor: 'stone' as const },
                ]}
              />
            </div>

            {/* Sort Dropdown */}
            <div className="w-64">
              <CustomSelect
                value={sortBy}
                onChange={(val) => setSortBy(val as SortOption)}
                size="sm"
                options={[
                  { value: 'OVERDUE_FIRST', label: 'Overdue & Most Urgent First' },
                  { value: 'HIGHEST_DUE', label: 'Highest Outstanding First' },
                  { value: 'OLDEST_OUTSTANDING', label: 'Oldest Outstanding Bill First' },
                  { value: 'NEAREST_DUE_DATE', label: 'Nearest Due Date' },
                  { value: 'NEAREST_FOLLOWUP', label: 'Nearest Follow-Up Date' },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Content Section: Customers Table / Cards */}
        {activeTab === 'RECEIVE' && (
          <div className="overflow-x-auto">
            {filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#3F6B3A] mx-auto opacity-70" />
                <p className="font-bold text-[#283128]">No customer follow-ups matching this filter.</p>
                <p className="text-xs">All customers are cleared or no records meet the current criteria.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD8C9] bg-[#F7F4EA] text-[#65705F] font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Customer Details</th>
                    <th className="py-3 px-4">Total Outstanding</th>
                    <th className="py-3 px-4">Oldest Sale</th>
                    <th className="py-3 px-4">Promised Due Date</th>
                    <th className="py-3 px-4">Next Call / Task</th>
                    <th className="py-3 px-4">Last Payment</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]">
                  {filteredCustomers.map((c) => {
                    const isExpanded = expandedRowId === c.id
                    return (
                      <tr
                        key={c.id}
                        className={cn(
                          'hover:bg-[#F7F4EA]/50 transition-colors',
                          c.dueDateStatus === 'OVERDUE' && 'bg-[#FDF2F2]/20'
                        )}
                      >
                        {/* Customer */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/contacts/${c.id}`}
                                className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline flex items-center gap-1"
                              >
                                <span>{c.name}</span>
                                <ExternalLink className="w-3 h-3 text-[#65705F]" />
                              </Link>
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#DDD8C9]/40 text-[#65705F]">
                                {c.contactType}
                              </span>
                            </div>
                            {c.phone && (
                              <div className="flex items-center gap-1 text-[11px] text-[#65705F]">
                                <Phone className="w-3 h-3 text-[#3F6B3A]" />
                                <a
                                  href={`tel:${c.phone}`}
                                  className="hover:underline font-mono text-[#283128]"
                                >
                                  {c.phone}
                                </a>
                              </div>
                            )}
                            {c.location && (
                              <div className="flex items-center gap-1 text-[10px] text-[#65705F]">
                                <MapPin className="w-3 h-3" />
                                <span>{c.location}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Total Outstanding */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5">
                            <p className="text-sm font-black text-[#3F6B3A]">
                              ₹{c.totalOutstanding.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-[#65705F]">
                              {c.unpaidSalesCount} unpaid bill{c.unpaidSalesCount !== 1 ? 's' : ''}
                            </p>
                            <button
                              type="button"
                              onClick={() => setExpandedRowId(isExpanded ? null : c.id)}
                              className="text-[10px] text-[#3F6B3A] hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide bills' : 'View bills'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Oldest Sale */}
                        <td className="py-3.5 px-4 align-top">
                          {c.oldestSaleNumber ? (
                            <div className="space-y-0.5">
                              <Link
                                href={`/sales/${c.oldestSaleId}`}
                                className="font-bold text-[#283128] hover:underline block"
                              >
                                {c.oldestSaleNumber}
                              </Link>
                              <p className="text-[11px] text-[#65705F]">
                                {c.oldestSaleDate
                                  ? new Date(c.oldestSaleDate).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '-'}
                              </p>
                              {c.oldestSaleAmountDue !== null && (
                                <p className="text-[10px] text-[#8A5A32] font-semibold">
                                  Due: ₹{c.oldestSaleAmountDue.toLocaleString('en-IN')}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#65705F]">-</span>
                          )}
                        </td>

                        {/* Promised Due Date */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            {renderDueDateBadge(c.dueDateStatus, c.promisedPaymentDate)}
                          </div>
                        </td>

                        {/* Next Call / Active Task */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            {c.nextFollowUpDate ? (
                              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#8A5A32]">
                                <Calendar className="w-3 h-3 text-[#C8943D]" />
                                <span>
                                  Call: {new Date(c.nextFollowUpDate).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              </div>
                            ) : null}

                            {c.activeTaskTitle ? (
                              <Link
                                href="/tasks"
                                className="p-1.5 rounded-lg bg-[#FAF4E6] border border-[#E8D5AC] text-[10px] block hover:bg-[#F3E7C9] transition-colors"
                              >
                                <span className="font-bold text-[#8A5A32] line-clamp-1">
                                  Task: {c.activeTaskTitle}
                                </span>
                                {c.activeTaskDueDate && (
                                  <span className="text-[#65705F] block">
                                    Due: {new Date(c.activeTaskDueDate).toLocaleDateString('en-IN')}
                                  </span>
                                )}
                              </Link>
                            ) : (
                              <span className="text-[11px] text-[#65705F]">No active task</span>
                            )}
                          </div>
                        </td>

                        {/* Last Payment */}
                        <td className="py-3.5 px-4 align-top">
                          {c.lastPaymentDate ? (
                            <div className="space-y-0.5">
                              <p className="font-bold text-[#283128]">
                                ₹{c.lastPaymentAmount?.toLocaleString('en-IN')}
                              </p>
                              <p className="text-[11px] text-[#65705F]">
                                {new Date(c.lastPaymentDate).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </p>
                              {c.lastPaymentMethod && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/5 text-[#65705F]">
                                  {c.lastPaymentMethod}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#65705F] text-[11px]">No payments yet</span>
                          )}
                        </td>

                        {/* Quick Actions */}
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            {/* WhatsApp Reminder Button */}
                            <WhatsAppReminderButton
                              contactId={c.id}
                              contactName={c.name}
                              contactPhone={c.phone}
                              amountDue={c.totalOutstanding}
                              oldestSaleDate={c.oldestSaleDate}
                            />

                            {/* Record Payment Trigger */}
                            {c.oldestSaleId && (
                              <CustomerPaymentModal
                                saleId={c.oldestSaleId}
                                saleNumber={c.oldestSaleNumber || ''}
                                customerName={c.name}
                                amountDue={c.oldestSaleAmountDue || c.totalOutstanding}
                              />
                            )}

                            {/* Update Promised Date */}
                            <UpdatePromisedDateModal
                              targetType="CONTACT"
                              targetId={c.id}
                              targetName={c.name}
                              amountDue={c.totalOutstanding}
                              initialPromisedDate={c.promisedPaymentDate}
                              initialFollowUpDate={c.nextFollowUpDate}
                              triggerText="Promised Date"
                            />

                            {/* Schedule Task */}
                            <CreateFollowUpTaskModal
                              partyName={c.name}
                              amountDue={c.totalOutstanding}
                              taskType="COLLECT_PAYMENT"
                              relatedContactId={c.id}
                              relatedSaleId={c.oldestSaleId}
                              defaultDueDate={c.nextFollowUpDate || c.promisedPaymentDate}
                              triggerText="Add Task"
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Content Section: Suppliers Table */}
        {activeTab === 'PAY' && (
          <div className="overflow-x-auto">
            {filteredSuppliers.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#3F6B3A] mx-auto opacity-70" />
                <p className="font-bold text-[#283128]">No supplier follow-ups matching this filter.</p>
                <p className="text-xs">All supplier balances are settled or no records meet criteria.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD8C9] bg-[#F7F4EA] text-[#65705F] font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Supplier Details</th>
                    <th className="py-3 px-4">Total Outstanding</th>
                    <th className="py-3 px-4">Oldest Purchase</th>
                    <th className="py-3 px-4">Promised Payment Date</th>
                    <th className="py-3 px-4">Next Reminder / Task</th>
                    <th className="py-3 px-4">Last Payment</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]">
                  {filteredSuppliers.map((s) => {
                    const isExpanded = expandedRowId === s.id
                    return (
                      <tr
                        key={s.id}
                        className={cn(
                          'hover:bg-[#F7F4EA]/50 transition-colors',
                          s.dueDateStatus === 'OVERDUE' && 'bg-[#FDF2F2]/20'
                        )}
                      >
                        {/* Supplier */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/contacts/${s.id}`}
                                className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline flex items-center gap-1"
                              >
                                <span>{s.name}</span>
                                <ExternalLink className="w-3 h-3 text-[#65705F]" />
                              </Link>
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#DDD8C9]/40 text-[#65705F]">
                                {s.contactType}
                              </span>
                            </div>
                            {s.phone && (
                              <div className="flex items-center gap-1 text-[11px] text-[#65705F]">
                                <Phone className="w-3 h-3 text-[#3F6B3A]" />
                                <a
                                  href={`tel:${s.phone}`}
                                  className="hover:underline font-mono text-[#283128]"
                                >
                                  {s.phone}
                                </a>
                              </div>
                            )}
                            {s.location && (
                              <div className="flex items-center gap-1 text-[10px] text-[#65705F]">
                                <MapPin className="w-3 h-3" />
                                <span>{s.location}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Outstanding Due */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-0.5">
                            <p className="text-sm font-black text-[#B94A4A]">
                              ₹{s.totalOutstanding.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-[#65705F]">
                              {s.unpaidPurchasesCount} purchase bill{s.unpaidPurchasesCount !== 1 ? 's' : ''}
                            </p>
                            <button
                              type="button"
                              onClick={() => setExpandedRowId(isExpanded ? null : s.id)}
                              className="text-[10px] text-[#8A5A32] hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide purchases' : 'View purchases'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* Oldest Purchase */}
                        <td className="py-3.5 px-4 align-top">
                          {s.oldestPurchaseNumber ? (
                            <div className="space-y-0.5">
                              <Link
                                href={`/purchases/${s.oldestPurchaseId}`}
                                className="font-bold text-[#283128] hover:underline block"
                              >
                                {s.oldestPurchaseNumber}
                              </Link>
                              <p className="text-[11px] text-[#65705F]">
                                {s.oldestPurchaseDate
                                  ? new Date(s.oldestPurchaseDate).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '-'}
                              </p>
                              {s.oldestPurchaseAmountDue !== null && (
                                <p className="text-[10px] text-[#B94A4A] font-semibold">
                                  Due: ₹{s.oldestPurchaseAmountDue.toLocaleString('en-IN')}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#65705F]">-</span>
                          )}
                        </td>

                        {/* Promised Date */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            {renderDueDateBadge(s.dueDateStatus, s.promisedPaymentDate)}
                          </div>
                        </td>

                        {/* Next Reminder / Task */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            {s.nextFollowUpDate ? (
                              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#8A5A32]">
                                <Calendar className="w-3 h-3 text-[#C8943D]" />
                                <span>
                                  Follow-up: {new Date(s.nextFollowUpDate).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                              </div>
                            ) : null}

                            {s.activeTaskTitle ? (
                              <Link
                                href="/tasks"
                                className="p-1.5 rounded-lg bg-[#FAF4E6] border border-[#E8D5AC] text-[10px] block hover:bg-[#F3E7C9] transition-colors"
                              >
                                <span className="font-bold text-[#8A5A32] line-clamp-1">
                                  Task: {s.activeTaskTitle}
                                </span>
                                {s.activeTaskDueDate && (
                                  <span className="text-[#65705F] block">
                                    Due: {new Date(s.activeTaskDueDate).toLocaleDateString('en-IN')}
                                  </span>
                                )}
                              </Link>
                            ) : (
                              <span className="text-[11px] text-[#65705F]">No active task</span>
                            )}
                          </div>
                        </td>

                        {/* Last Payment */}
                        <td className="py-3.5 px-4 align-top">
                          {s.lastPaymentDate ? (
                            <div className="space-y-0.5">
                              <p className="font-bold text-[#283128]">
                                ₹{s.lastPaymentAmount?.toLocaleString('en-IN')}
                              </p>
                              <p className="text-[11px] text-[#65705F]">
                                {new Date(s.lastPaymentDate).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </p>
                              {s.lastPaymentMethod && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/5 text-[#65705F]">
                                  {s.lastPaymentMethod}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#65705F] text-[11px]">No payments yet</span>
                          )}
                        </td>

                        {/* Quick Actions */}
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            {/* Record Supplier Payment */}
                            {s.oldestPurchaseId && (
                              <SupplierPaymentModal
                                purchaseId={s.oldestPurchaseId}
                                purchaseNumber={s.oldestPurchaseNumber || ''}
                                amountDue={s.oldestPurchaseAmountDue || s.totalOutstanding}
                                supplierName={s.name}
                              />
                            )}

                            {/* Update Promised Date */}
                            <UpdatePromisedDateModal
                              targetType="CONTACT"
                              targetId={s.id}
                              targetName={s.name}
                              amountDue={s.totalOutstanding}
                              initialPromisedDate={s.promisedPaymentDate}
                              initialFollowUpDate={s.nextFollowUpDate}
                              triggerText="Promised Date"
                            />

                            {/* Schedule Task */}
                            <CreateFollowUpTaskModal
                              partyName={s.name}
                              amountDue={s.totalOutstanding}
                              taskType="PAY_SUPPLIER"
                              relatedContactId={s.id}
                              relatedPurchaseId={s.oldestPurchaseId}
                              defaultDueDate={s.nextFollowUpDate || s.promisedPaymentDate}
                              triggerText="Add Task"
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Content Section: Operating Expenses */}
        {activeTab === 'EXPENSES' && (
          <div className="overflow-x-auto">
            {filteredExpenses.length === 0 ? (
              <div className="p-12 text-center text-[#65705F] space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#3F6B3A] mx-auto opacity-70" />
                <p className="font-bold text-[#283128]">No outstanding operating expenses.</p>
                <p className="text-xs">All operating expenses are fully settled.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD8C9] bg-[#F7F4EA] text-[#65705F] font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Expense Description</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Amount Incurred</th>
                    <th className="py-3 px-4">Paid / Due</th>
                    <th className="py-3 px-4">Due Date Status</th>
                    <th className="py-3 px-4">Task / Follow-Up</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]">
                  {filteredExpenses.map((e) => (
                    <tr
                      key={e.id}
                      className={cn(
                        'hover:bg-[#F7F4EA]/50 transition-colors',
                        e.dueDateStatus === 'OVERDUE' && 'bg-[#FDF2F2]/20'
                      )}
                    >
                      {/* Description */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-0.5">
                          <p className="font-bold text-[#283128]">{e.description}</p>
                          <p className="text-[11px] text-[#65705F]">
                            Incurred on{' '}
                            {new Date(e.expenseDate).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                          {e.notes && (
                            <p className="text-[10px] text-[#8A5A32] italic">{e.notes}</p>
                          )}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 align-top">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#FAF4E6] border border-[#E8D5AC] text-[#8A5A32]">
                          {e.category}
                        </span>
                      </td>

                      {/* Amount Incurred */}
                      <td className="py-3.5 px-4 align-top">
                        <p className="font-bold text-[#283128]">
                          ₹{e.amountIncurred.toLocaleString('en-IN')}
                        </p>
                      </td>

                      {/* Paid & Due */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-0.5">
                          <p className="font-black text-sm text-[#B94A4A]">
                            ₹{e.amountOutstanding.toLocaleString('en-IN')} Due
                          </p>
                          <p className="text-[11px] text-[#65705F]">
                            Paid: ₹{e.amountPaid.toLocaleString('en-IN')} (
                            {e.paymentStatus})
                          </p>
                        </div>
                      </td>

                      {/* Due Date Status */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1">
                          {renderDueDateBadge(e.dueDateStatus, e.dueDate)}
                        </div>
                      </td>

                      {/* Task / Follow-Up */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1">
                          {e.nextFollowUpDate && (
                            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#8A5A32]">
                              <Calendar className="w-3 h-3 text-[#C8943D]" />
                              <span>
                                {new Date(e.nextFollowUpDate).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                          )}

                          {e.activeTaskTitle ? (
                            <Link
                              href="/tasks"
                              className="p-1.5 rounded-lg bg-[#FAF4E6] border border-[#E8D5AC] text-[10px] block hover:bg-[#F3E7C9] transition-colors"
                            >
                              <span className="font-bold text-[#8A5A32] line-clamp-1">
                                {e.activeTaskTitle}
                              </span>
                              {e.activeTaskDueDate && (
                                <span className="text-[#65705F] block">
                                  Due: {new Date(e.activeTaskDueDate).toLocaleDateString('en-IN')}
                                </span>
                              )}
                            </Link>
                          ) : (
                            <span className="text-[11px] text-[#65705F]">No active task</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          <RecordExpensePaymentModal
                            expenseId={e.id}
                            description={e.description}
                            category={e.category}
                            totalAmount={e.amountIncurred}
                            amountPaid={e.amountPaid}
                            amountDue={e.amountOutstanding}
                            triggerText="Pay Expense"
                          />

                          <UpdatePromisedDateModal
                            targetType="EXPENSE"
                            targetId={e.id}
                            targetName={e.description}
                            amountDue={e.amountOutstanding}
                            initialPromisedDate={e.dueDate}
                            initialFollowUpDate={e.nextFollowUpDate}
                            triggerText="Set Due Date"
                          />

                          <CreateFollowUpTaskModal
                            partyName={e.description}
                            amountDue={e.amountOutstanding}
                            taskType="PAY_SUPPLIER"
                            relatedExpenseId={e.id}
                            defaultDueDate={e.nextFollowUpDate || e.dueDate}
                            triggerText="Add Task"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
