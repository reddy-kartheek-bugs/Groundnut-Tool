import Link from 'next/link'
import {
  CalendarCheck,
  Plus,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar as CalendarIcon,
  Search,
  Filter,
  Sparkles,
} from 'lucide-react'
import { getTasks, getTaskCounts } from '@/modules/tasks/queries'
import { getTranslations } from '@/lib/i18n/server'
import TaskItemCard from './task-item-card'
import CalendarView from './calendar/calendar-view'

export const dynamic = 'force-dynamic'

interface TasksPageProps {
  searchParams: Promise<{
    view?: 'TODAY' | 'OVERDUE' | 'UPCOMING' | 'ALL' | 'CALENDAR' | 'DONE'
    type?: string
    priority?: string
    search?: string
  }>
}

export default async function TasksPage({ searchParams }: TasksPageProps) {
  const { t } = await getTranslations()
  const params = await searchParams
  const activeView = params.view || 'TODAY'

  const [counts, tasks, allTasksForCalendar] = await Promise.all([
    getTaskCounts(),
    activeView === 'CALENDAR'
      ? Promise.resolve([])
      : getTasks({
          view:
            activeView === 'TODAY' ||
            activeView === 'OVERDUE' ||
            activeView === 'UPCOMING' ||
            activeView === 'DONE'
              ? activeView
              : undefined,
          type: params.type,
          priority: params.priority,
          search: params.search,
        }),
    activeView === 'CALENDAR'
      ? getTasks({ limit: 200 })
      : Promise.resolve([]),
  ])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight">
            {t('tasks.title')}
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('tasks.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/tasks/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('tasks.newTask')}</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {/* Today */}
        <Link
          href="/tasks?view=TODAY"
          className={`p-3.5 rounded-2xl border transition-all ${
            activeView === 'TODAY'
              ? 'bg-[#EBF2E8] border-[#3F6B3A] ring-2 ring-[#3F6B3A]/20'
              : 'bg-[#FFFDF7] border-[#DDD8C9] hover:border-[#3F6B3A]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#3F6B3A]">
              {t('tasks.today')}
            </span>
            <Clock className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
            {counts.today}
          </p>
          <span className="text-[11px] text-[#65705F]">{t('tasks.dueTodayCount')}</span>
        </Link>

        {/* Overdue */}
        <Link
          href="/tasks?view=OVERDUE"
          className={`p-3.5 rounded-2xl border transition-all ${
            activeView === 'OVERDUE'
              ? 'bg-[#FDF2F2] border-[#B94A4A] ring-2 ring-[#B94A4A]/20'
              : counts.overdue > 0
              ? 'bg-[#FFFDFB] border-[#F4C7C7] hover:border-[#B94A4A]'
              : 'bg-[#FFFDF7] border-[#DDD8C9] hover:border-[#DDD8C9]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                counts.overdue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'
              }`}
            >
              {t('tasks.overdue')}
            </span>
            <AlertCircle
              className={`w-4 h-4 ${
                counts.overdue > 0 ? 'text-[#B94A4A]' : 'text-[#65705F]'
              }`}
            />
          </div>
          <p
            className={`text-xl sm:text-2xl font-extrabold mt-1 ${
              counts.overdue > 0 ? 'text-[#B94A4A]' : 'text-[#283128]'
            }`}
          >
            {counts.overdue}
          </p>
          <span className="text-[11px] text-[#65705F]">{t('tasks.requiresAttention')}</span>
        </Link>

        {/* In Progress */}
        <div className="p-3.5 rounded-2xl border border-[#DDD8C9] bg-[#FFFDF7]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C8943D]">
              {t('tasks.inProgress')}
            </span>
            <Sparkles className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
            {counts.inProgress}
          </p>
          <span className="text-[11px] text-[#65705F]">{t('tasks.activeNow')}</span>
        </div>

        {/* Upcoming */}
        <Link
          href="/tasks?view=UPCOMING"
          className={`p-3.5 rounded-2xl border transition-all ${
            activeView === 'UPCOMING'
              ? 'bg-[#FAF4E6] border-[#C8943D] ring-2 ring-[#C8943D]/20'
              : 'bg-[#FFFDF7] border-[#DDD8C9] hover:border-[#C8943D]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#C8943D]">
              {t('tasks.upcoming')}
            </span>
            <CalendarCheck className="w-4 h-4 text-[#C8943D]" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
            {counts.upcoming}
          </p>
          <span className="text-[11px] text-[#65705F]">{t('tasks.futureSchedule')}</span>
        </Link>

        {/* Completed */}
        <Link
          href="/tasks?view=DONE"
          className={`p-3.5 rounded-2xl border transition-all col-span-2 sm:col-span-1 ${
            activeView === 'DONE'
              ? 'bg-[#EBF2E8] border-[#3F6B3A] ring-2 ring-[#3F6B3A]/20'
              : 'bg-[#FFFDF7] border-[#DDD8C9] hover:border-[#3F6B3A]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#3F6B3A]">
              {t('tasks.completed')}
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-[#283128] mt-1">
            {counts.done}
          </p>
          <span className="text-[11px] text-[#65705F]">{t('tasks.closedTasks')}</span>
        </Link>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#DDD8C9] pb-3">
        <Link
          href="/tasks?view=TODAY"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeView === 'TODAY'
              ? 'bg-[#3F6B3A] text-white shadow-xs'
              : 'bg-[#FFFDF7] border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA]'
          }`}
        >
          {t('tasks.today')} ({counts.today})
        </Link>

        <Link
          href="/tasks?view=OVERDUE"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeView === 'OVERDUE'
              ? 'bg-[#B94A4A] text-white shadow-xs'
              : counts.overdue > 0
              ? 'bg-[#FDF2F2] border border-[#F4C7C7] text-[#B94A4A] hover:bg-[#FCEAE8]'
              : 'bg-[#FFFDF7] border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA]'
          }`}
        >
          {t('tasks.overdue')} ({counts.overdue})
        </Link>

        <Link
          href="/tasks?view=UPCOMING"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeView === 'UPCOMING'
              ? 'bg-[#C8943D] text-white shadow-xs'
              : 'bg-[#FFFDF7] border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA]'
          }`}
        >
          {t('tasks.upcoming')} ({counts.upcoming})
        </Link>

        <Link
          href="/tasks?view=ALL"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeView === 'ALL'
              ? 'bg-[#283128] text-white shadow-xs'
              : 'bg-[#FFFDF7] border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA]'
          }`}
        >
          {t('tasks.allTasks')} ({counts.total})
        </Link>

        <Link
          href="/tasks?view=CALENDAR"
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
            activeView === 'CALENDAR'
              ? 'bg-[#3F6B3A] text-white shadow-xs'
              : 'bg-[#FFFDF7] border border-[#DDD8C9] text-[#283128] hover:bg-[#F7F4EA]'
          }`}
        >
          <CalendarIcon className="w-3.5 h-3.5" />
          <span>{t('tasks.calendar')}</span>
        </Link>
      </div>

      {/* Main View Area */}
      {activeView === 'CALENDAR' ? (
        <CalendarView tasks={allTasksForCalendar} />
      ) : (
        <div className="space-y-4">
          {/* Filters Bar */}
          <form method="get" className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
            <input type="hidden" name="view" value={activeView} />
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {/* Search */}
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#65705F]" />
                <input
                  name="search"
                  type="text"
                  placeholder={t('tasks.searchTasksPlaceholder')}
                  defaultValue={params.search || ''}
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                />
              </div>

              {/* Type Filter */}
              <div>
                <select
                  name="type"
                  defaultValue={params.type || 'ALL'}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
                >
                  <option value="ALL">{t('tasks.allTypes')}</option>
                  <option value="COLLECT_PAYMENT">{t('tasks.typePaymentCollection')}</option>
                  <option value="PAY_SUPPLIER">{t('tasks.typeSupplierPayment')}</option>
                  <option value="DELIVERY">{t('tasks.typeDeliveryOption')}</option>
                  <option value="PROCUREMENT">{t('tasks.typeProcurementOption')}</option>
                  <option value="PROCESSING">{t('tasks.typeProcessingOption')}</option>
                  <option value="OTHER">{t('tasks.typeGeneral')}</option>
                </select>
              </div>

              {/* Submit Filter Button */}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="w-full py-2 bg-[#F7F4EA] hover:bg-[#EBF2E8] border border-[#DDD8C9] hover:border-[#3F6B3A] text-xs font-bold text-[#283128] rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5 text-[#3F6B3A]" />
                  <span>{t('tasks.filterBtn')}</span>
                </button>
                {(params.search || params.type) && (
                  <Link
                    href={`/tasks?view=${activeView}`}
                    className="px-3 py-2 bg-[#FAF4E6] text-xs font-bold text-[#C8943D] border border-[#E8D5AC] rounded-xl hover:bg-[#F3E7C9] transition-all"
                    title={t('tasks.clearBtn')}
                  >
                    {t('tasks.clearBtn')}
                  </Link>
                )}
              </div>
            </div>
          </form>

          {/* Task List */}
          {tasks.length === 0 ? (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#3F6B3A] mx-auto opacity-70" />
              <h3 className="text-base font-bold text-[#283128]">
                {activeView === 'TODAY'
                  ? t('tasks.noTasksToday')
                  : activeView === 'OVERDUE'
                  ? t('tasks.noOverdueTasks')
                  : activeView === 'UPCOMING'
                  ? t('tasks.noUpcomingTasks')
                  : t('tasks.noTasksFound')}
              </h3>
              <p className="text-xs text-[#65705F] max-w-sm mx-auto">
                {activeView === 'TODAY'
                  ? t('tasks.noTasksTodayDesc')
                  : activeView === 'OVERDUE'
                  ? t('tasks.noOverdueTasksDesc')
                  : t('tasks.noTasksDefaultDesc')}
              </p>
              <div className="pt-2">
                <Link
                  href="/tasks/new"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-all shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('tasks.createTask')}</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => (
                <TaskItemCard key={task.id} task={task} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

