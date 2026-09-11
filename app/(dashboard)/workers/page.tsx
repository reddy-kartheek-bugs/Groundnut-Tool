import Link from 'next/link'
import {
  HardHat,
  Plus,
  Search,
  Phone,
  Calendar,
  IndianRupee,
  UserCheck,
  ChevronRight,
  Clock,
} from 'lucide-react'
import {
  getWorkers,
  getWorkforceSummary,
  type WorkerType,
  type WorkerListItem,
} from '@/modules/workforce/queries'

export const dynamic = 'force-dynamic'

interface WorkersPageProps {
  searchParams: Promise<{
    type?: string
    status?: string
    search?: string
  }>
}

export default async function WorkersPage({ searchParams }: WorkersPageProps) {
  const params = await searchParams
  const typeParam = params.type as WorkerType | 'ALL' | undefined
  const statusParam = params.status
  const search = params.search || ''

  const activeFilter =
    statusParam === 'ACTIVE' ? true : statusParam === 'INACTIVE' ? false : undefined

  const [workers, summary] = await Promise.all([
    getWorkers({
      workerType: typeParam && ['DAILY', 'MONTHLY'].includes(typeParam) ? typeParam : 'ALL',
      active: activeFilter,
      search,
    }),
    getWorkforceSummary(),
  ])

  const activeType = typeParam || 'ALL'
  const activeStatus = statusParam || 'ALL'

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
              <HardHat className="w-7 h-7 text-[#3F6B3A]" />
              <span>Workforce & Laborers</span>
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0E6] text-[#3F6B3A] text-xs font-semibold border border-[#3F6B3A]/20">
              {summary.totalWorkers} Total
            </span>
          </div>
          <p className="text-sm text-[#65705F] mt-1">
            Manage daily-wage procurement/processing workers, monthly staff salaries, and payment logs
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/expenses"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FFFDF7] hover:bg-[#F7F4EA] border border-[#DDD8C9] text-xs font-bold text-[#65705F] transition-colors"
          >
            <span>Expenses →</span>
          </Link>
          <Link
            href="/workers/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] font-bold text-xs transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Worker</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>Total Workers</span>
            <UserCheck className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl font-black text-[#283128]">{summary.totalWorkers}</p>
          <p className="text-[11px] text-[#65705F]">{summary.activeWorkers} currently active</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>Daily Workers</span>
            <Clock className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-2xl font-black text-[#C8943D]">{summary.dailyWorkers}</p>
          <p className="text-[11px] text-[#65705F]">Paid per day/trip</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>Monthly Staff</span>
            <Calendar className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl font-black text-[#3F6B3A]">{summary.monthlyWorkers}</p>
          <p className="text-[11px] text-[#65705F]">Fixed monthly salary</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#65705F] text-[11px] font-bold uppercase tracking-wider">
            <span>Paid This Month</span>
            <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-2xl font-black text-[#283128]">
            ₹{summary.totalPaidThisMonth.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#65705F]">
            ₹{summary.totalPaidAllTime.toLocaleString('en-IN')} all-time
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <form method="GET" action="/workers" className="w-full sm:w-80 relative">
          <Search className="w-4 h-4 text-[#65705F] absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search worker by name, phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
          />
          {typeParam && typeParam !== 'ALL' && <input type="hidden" name="type" value={typeParam} />}
          {statusParam && statusParam !== 'ALL' && <input type="hidden" name="status" value={statusParam} />}
        </form>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Worker Type filter */}
          <div className="flex items-center rounded-xl bg-[#F7F4EA] p-1 border border-[#DDD8C9] text-xs font-bold">
            <Link
              href={`/workers?${new URLSearchParams({ ...(search ? { search } : {}), ...(statusParam ? { status: statusParam } : {}) }).toString()}`}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeType === 'ALL'
                  ? 'bg-white text-[#283128] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              All Types
            </Link>
            <Link
              href={`/workers?${new URLSearchParams({ type: 'DAILY', ...(search ? { search } : {}), ...(statusParam ? { status: statusParam } : {}) }).toString()}`}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeType === 'DAILY'
                  ? 'bg-white text-[#C8943D] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              Daily
            </Link>
            <Link
              href={`/workers?${new URLSearchParams({ type: 'MONTHLY', ...(search ? { search } : {}), ...(statusParam ? { status: statusParam } : {}) }).toString()}`}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeType === 'MONTHLY'
                  ? 'bg-white text-[#3F6B3A] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              Monthly
            </Link>
          </div>

          {/* Status filter */}
          <div className="flex items-center rounded-xl bg-[#F7F4EA] p-1 border border-[#DDD8C9] text-xs font-bold">
            <Link
              href={`/workers?${new URLSearchParams({ ...(search ? { search } : {}), ...(typeParam && typeParam !== 'ALL' ? { type: typeParam } : {}) }).toString()}`}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                activeStatus === 'ALL' ? 'bg-white text-[#283128] shadow-xs' : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              All Status
            </Link>
            <Link
              href={`/workers?${new URLSearchParams({ status: 'ACTIVE', ...(search ? { search } : {}), ...(typeParam && typeParam !== 'ALL' ? { type: typeParam } : {}) }).toString()}`}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                activeStatus === 'ACTIVE'
                  ? 'bg-white text-[#3F6B3A] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              Active
            </Link>
            <Link
              href={`/workers?${new URLSearchParams({ status: 'INACTIVE', ...(search ? { search } : {}), ...(typeParam && typeParam !== 'ALL' ? { type: typeParam } : {}) }).toString()}`}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                activeStatus === 'INACTIVE'
                  ? 'bg-white text-[#65705F] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              Inactive
            </Link>
          </div>
        </div>
      </div>

      {/* Workers List */}
      {workers.length === 0 ? (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <HardHat className="w-12 h-12 text-[#65705F]/40 mx-auto" />
          <h3 className="text-base font-bold text-[#283128]">No workers found</h3>
          <p className="text-xs text-[#65705F] max-w-sm mx-auto">
            {search
              ? 'No workers match your search query.'
              : 'Add your daily laborers and monthly staff to begin logging wage and salary payments.'}
          </p>
          <Link
            href="/workers/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold hover:bg-[#345830] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Worker</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((w: WorkerListItem) => (
            <div
              key={w.id}
              className={`bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-[#3F6B3A]/40 transition-colors ${
                !w.active ? 'opacity-70 bg-[#FAF9F5]' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#283128]">{w.name}</h3>
                    {w.phone ? (
                      <a
                        href={`tel:${w.phone}`}
                        className="text-xs text-[#3F6B3A] hover:underline flex items-center gap-1 mt-0.5"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{w.phone}</span>
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#65705F]/60">No phone number</span>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase ${
                        w.workerType === 'DAILY'
                          ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                          : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                      }`}
                    >
                      {w.workerType}
                    </span>
                    {!w.active && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#F4EFE6] text-[#65705F] border border-[#DDD8C9]">
                        Inactive
                      </span>
                    )}
                  </div>
                </div>

                {/* Rates & Compensation */}
                <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] text-xs space-y-1">
                  <span className="text-[10px] font-bold text-[#65705F] uppercase tracking-wider block">
                    Compensation
                  </span>
                  {w.workerType === 'DAILY' ? (
                    <p className="font-extrabold text-[#283128] text-sm">
                      {w.dailyWage ? (
                        <>₹{w.dailyWage.toLocaleString('en-IN')} <span className="text-xs font-normal text-[#65705F]">/ day worked</span></>
                      ) : (
                        <span className="text-xs text-[#65705F] italic">Rate set per trip/task</span>
                      )}
                    </p>
                  ) : (
                    <p className="font-extrabold text-[#283128] text-sm">
                      {w.monthlySalary ? (
                        <>₹{w.monthlySalary.toLocaleString('en-IN')} <span className="text-xs font-normal text-[#65705F]">/ month</span></>
                      ) : (
                        <span className="text-xs text-[#65705F] italic">Salary not specified</span>
                      )}
                    </p>
                  )}
                </div>

                {/* Payment summary */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#65705F]">Total Paid ({w.paymentsCount} records):</span>
                  <span className="font-black text-[#3F6B3A] text-sm">
                    ₹{w.totalPaid.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between">
                <span className="text-[11px] text-[#65705F]">
                  {w.lastPaymentDate
                    ? `Last paid ${new Date(w.lastPaymentDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                    : 'No payments yet'}
                </span>
                <Link
                  href={`/workers/${w.id}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6B3A] hover:underline"
                >
                  <span>Details & Pay</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
