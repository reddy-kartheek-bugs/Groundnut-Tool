'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
  Clock,
  CheckCircle2,
} from 'lucide-react'
import { TaskItem } from '@/modules/tasks/queries'
import TaskItemCard from '../task-item-card'
import { useTranslation } from '@/lib/i18n/context'

interface CalendarViewProps {
  tasks: TaskItem[]
}

export default function CalendarView({ tasks }: CalendarViewProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'

  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => new Date())

  // Days in month calculation
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()

  const firstDayIndex = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const prevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1))
  }

  const goToToday = () => {
    const today = new Date()
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1))
    setSelectedDate(today)
  }

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    )
  }

  // Group tasks by date string (YYYY-MM-DD)
  const tasksByDate = new Map<string, TaskItem[]>()
  tasks.forEach((t) => {
    const key = new Date(t.dueDate).toISOString().split('T')[0]
    if (!tasksByDate.has(key)) {
      tasksByDate.set(key, [])
    }
    tasksByDate.get(key)!.push(t)
  })

  // Selected date tasks
  const selectedKey = selectedDate ? selectedDate.toISOString().split('T')[0] : null
  const selectedTasks = selectedKey ? tasksByDate.get(selectedKey) || [] : []

  // Month label
  const monthName = currentMonth.toLocaleDateString(dateLocale, {
    month: 'long',
    year: 'numeric',
  })

  const dayNames = isTe
    ? ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const today = new Date()

  return (
    <div className="space-y-6">
      {/* Calendar Header Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDD8C9]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#283128]">{monthName}</h2>
              <p className="text-xs text-[#65705F]">{t('tasks.dailyAgenda')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToToday}
              className="px-3 py-1.5 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] hover:bg-[#EBF2E8] text-xs font-bold text-[#283128] transition-colors cursor-pointer"
            >
              {t('tasks.today')}
            </button>
            <div className="flex items-center border border-[#DDD8C9] rounded-xl overflow-hidden bg-[#F7F4EA]">
              <button
                type="button"
                onClick={prevMonth}
                className="p-2 hover:bg-[#EBF2E8] text-[#65705F] hover:text-[#283128] transition-colors cursor-pointer"
                title={t('tasks.previousMonth')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-2 hover:bg-[#EBF2E8] text-[#65705F] hover:text-[#283128] transition-colors cursor-pointer"
                title={t('tasks.nextMonth')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="mt-4">
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center mb-2">
            {dayNames.map((d) => (
              <span key={d} className="text-[11px] font-bold text-[#65705F] uppercase">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {/* Blank leading slots */}
            {Array.from({ length: firstDayIndex }).map((_, i) => (
              <div key={`empty-${i}`} className="h-10 sm:h-12 rounded-xl bg-transparent" />
            ))}

            {/* Month days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1
              const dateObj = new Date(year, month, dayNum)
              const dateStr = dateObj.toISOString().split('T')[0]
              const dayTasks = tasksByDate.get(dateStr) || []
              const hasTasks = dayTasks.length > 0
              const hasOverdue = dayTasks.some((t) => t.isOverdue && t.status !== 'DONE')
              const isCurrentDay = isSameDay(dateObj, today)
              const isSelected = selectedDate ? isSameDay(dateObj, selectedDate) : false

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => setSelectedDate(dateObj)}
                  className={`h-10 sm:h-14 rounded-xl border flex flex-col items-center justify-center p-1 transition-all cursor-pointer relative ${
                    isSelected
                      ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#3F6B3A] font-extrabold ring-2 ring-[#3F6B3A]/20'
                      : isCurrentDay
                      ? 'border-[#C8943D] bg-[#FAF4E6] text-[#C8943D] font-bold'
                      : 'border-[#DDD8C9] hover:border-[#3F6B3A] bg-[#FFFDF7] text-[#283128]'
                  }`}
                >
                  <span className="text-xs sm:text-sm">{dayNum}</span>

                  {/* Task indicator dots */}
                  {hasTasks && (
                    <div className="flex items-center gap-0.5 mt-0.5">
                      {hasOverdue ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B94A4A]" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3F6B3A]" />
                      )}
                      {dayTasks.length > 1 && (
                        <span className="text-[9px] font-bold text-[#65705F] hidden sm:inline">
                          +{dayTasks.length - 1}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Selected Day Agenda */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#3F6B3A]" />
            <h3 className="text-base sm:text-lg font-bold text-[#283128]">
              {selectedDate
                ? selectedDate.toLocaleDateString(dateLocale, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : t('tasks.allScheduledTasks')}
            </h3>
            {selectedTasks.length > 0 && (
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                {selectedTasks.length} {t('tasks.tasksCountBadge')}
              </span>
            )}
          </div>

          {selectedDate && (
            <Link
              href={`/tasks/new?due=${selectedDate.toISOString().split('T')[0]}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('tasks.addTask')}</span>
            </Link>
          )}
        </div>

        {selectedTasks.length === 0 ? (
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-8 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#65705F] mx-auto opacity-50" />
            <p className="text-sm font-bold text-[#283128]">{t('tasks.noTasksScheduledDay')}</p>
            <p className="text-xs text-[#65705F]">
              {t('tasks.noTasksDayDesc')}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedTasks.map((task) => (
              <TaskItemCard key={task.id} task={task} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
