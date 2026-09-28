'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  IndianRupee,
  Truck,
  Layers,
  ChevronRight,
  User,
  ShoppingBag,
  Tag,
  Loader2,
  MoreVertical,
  Trash2,
  RotateCcw,
} from 'lucide-react'
import { TaskItem } from '@/modules/tasks/queries'
import { updateTaskStatusAction, deleteTaskAction } from '@/modules/tasks/actions'
import { useTranslation } from '@/lib/i18n/context'

interface TaskItemCardProps {
  task: TaskItem
}

export default function TaskItemCard({ task }: TaskItemCardProps) {
  const { t, locale } = useTranslation()
  const [isPending, startTransition] = useTransition()
  const [isDone, setIsDone] = useState(task.status === 'DONE')
  const [currentStatus, setCurrentStatus] = useState(task.status)
  const [showMenu, setShowMenu] = useState(false)

  const handleToggleDone = () => {
    const nextStatus: 'PENDING' | 'DONE' = currentStatus === 'DONE' ? 'PENDING' : 'DONE'
    setIsDone(nextStatus === 'DONE')
    setCurrentStatus(nextStatus)

    startTransition(async () => {
      const res = await updateTaskStatusAction(task.id, nextStatus)
      if (res.error) {
        // revert on failure
        setIsDone(currentStatus === 'DONE')
        setCurrentStatus(currentStatus)
        alert(res.error)
      }
    })
  }

  const handleSetInProgress = () => {
    setShowMenu(false)
    setCurrentStatus('IN_PROGRESS')
    setIsDone(false)
    startTransition(async () => {
      await updateTaskStatusAction(task.id, 'IN_PROGRESS')
    })
  }

  const handleDelete = () => {
    setShowMenu(false)
    if (confirm(t('tasks.confirmDeleteTask'))) {
      startTransition(async () => {
        await deleteTaskAction(task.id)
      })
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'COLLECT_PAYMENT':
      case 'PAY_SUPPLIER':
        return <IndianRupee className="w-4 h-4" />
      case 'DELIVERY':
      case 'PROCUREMENT':
        return <Truck className="w-4 h-4" />
      case 'PROCESSING':
        return <Layers className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'COLLECT_PAYMENT':
        return { label: t('tasks.typeCollectPayment'), bg: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]' }
      case 'PAY_SUPPLIER':
        return { label: t('tasks.typePaySupplier'), bg: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]' }
      case 'DELIVERY':
        return { label: t('tasks.typeDelivery'), bg: 'bg-[#F0F4F8] text-[#3B6B9B] border-[#D2E0EE]' }
      case 'PROCUREMENT':
        return { label: t('tasks.typeProcurement'), bg: 'bg-[#FAF4E6] text-[#8A5A32] border-[#DDD8C9]' }
      case 'PROCESSING':
        return { label: t('tasks.typeProcessing'), bg: 'bg-[#F4EBF7] text-[#7A4287] border-[#E4D1E8]' }
      default:
        return { label: t('tasks.typeGeneral'), bg: 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]' }
    }
  }

  const typeMeta = getTypeBadge(task.taskType)

  const priorityClasses = {
    HIGH: 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]',
    MEDIUM: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
    LOW: 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]',
  }[task.priority] || 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'

  const priorityLabel = {
    HIGH: t('tasks.priorityHigh'),
    MEDIUM: t('tasks.priorityMedium'),
    LOW: t('tasks.priorityLow'),
  }[task.priority] || task.priority

  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'
  const dueDateFormatted = new Date(task.dueDate).toLocaleDateString(dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-xs relative ${
        isDone
          ? 'bg-[#F9F8F5] border-[#E5E0D5] opacity-75'
          : task.isOverdue
          ? 'bg-[#FFFDFB] border-[#F4C7C7] hover:border-[#B94A4A]'
          : 'bg-[#FFFDF7] border-[#DDD8C9] hover:border-[#3F6B3A]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        {/* Checkbox / Completion button */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={handleToggleDone}
            disabled={isPending}
            className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
              isDone
                ? 'bg-[#3F6B3A] border-[#3F6B3A] text-white'
                : 'border-[#DDD8C9] hover:border-[#3F6B3A] bg-white text-transparent'
            }`}
            title={isDone ? t('tasks.markAsPending') : t('tasks.markAsDone')}
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3F6B3A]" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
          </button>

          <div className="space-y-1.5 flex-1 min-w-0">
            {/* Title & Status Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/tasks/${task.id}`}
                className={`text-sm sm:text-base font-bold transition-colors line-clamp-1 hover:underline ${
                  isDone ? 'text-[#65705F] line-through' : 'text-[#283128] hover:text-[#3F6B3A]'
                }`}
              >
                {task.title}
              </Link>

              {/* Type pill */}
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${typeMeta.bg}`}
              >
                {getTypeIcon(task.taskType)}
                {typeMeta.label}
              </span>

              {/* Priority pill */}
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${priorityClasses}`}
              >
                {priorityLabel}
              </span>

              {/* In Progress pill */}
              {currentStatus === 'IN_PROGRESS' && !isDone && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                  {t('tasks.inProgress')}
                </span>
              )}
            </div>

            {/* Description if present */}
            {task.description && (
              <p className="text-xs text-[#65705F] line-clamp-2">{task.description}</p>
            )}

            {/* Meta Row: Due Date & Related Records */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-[#65705F]">
              {/* Due Date */}
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  isDone
                    ? 'text-[#65705F]'
                    : task.isOverdue
                    ? 'text-[#B94A4A] font-bold'
                    : task.isToday
                    ? 'text-[#C8943D] font-bold'
                    : 'text-[#65705F]'
                }`}
              >
                {task.isOverdue && !isDone ? (
                  <AlertCircle className="w-3.5 h-3.5 text-[#B94A4A]" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-[#65705F]" />
                )}
                {task.isToday && !isDone
                  ? t('tasks.dueTodayBadge')
                  : task.isOverdue && !isDone
                  ? t('tasks.overdueFormatted', { date: dueDateFormatted })
                  : t('tasks.dueFormatted', { date: dueDateFormatted })}
              </span>

              {/* Related Contact */}
              {task.relatedContact && (
                <Link
                  href={`/contacts`}
                  className="inline-flex items-center gap-1 text-[#3F6B3A] hover:underline font-semibold"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{task.relatedContact.name}</span>
                </Link>
              )}

              {/* Related Purchase */}
              {task.relatedPurchase && (
                <Link
                  href={`/purchases/${task.relatedPurchase.id}`}
                  className="inline-flex items-center gap-1 text-[#C8943D] hover:underline font-semibold"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{task.relatedPurchase.purchaseNumber}</span>
                  {task.relatedPurchase.amountDue > 0 && (
                    <span className="text-[#B94A4A]">
                      (₹{task.relatedPurchase.amountDue.toLocaleString('en-IN')} {t('tasks.duePill')})
                    </span>
                  )}
                </Link>
              )}

              {/* Related Sale */}
              {task.relatedSale && (
                <Link
                  href={`/sales/${task.relatedSale.id}`}
                  className="inline-flex items-center gap-1.5 text-[#3F6B3A] hover:underline font-semibold"
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>{task.relatedSale.saleNumber}</span>
                  {task.relatedSale.amountDue > 0 && (
                    <span className="text-[#3F6B3A]">
                      (₹{task.relatedSale.amountDue.toLocaleString('en-IN')} {t('tasks.toReceivePill')})
                    </span>
                  )}
                  {task.relatedSale.hasReturns && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] inline-flex items-center gap-0.5">
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>-₹{task.relatedSale.deductedAmount.toLocaleString('en-IN')} {t('tasks.returnedDeductionPill')}</span>
                    </span>
                  )}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Action Menu / Detail Link */}
        <div className="flex items-center gap-1">
          <Link
            href={`/tasks/${task.id}`}
            className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors"
            title={t('tasks.viewDetails')}
          >
            <ChevronRight className="w-4 h-4" />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-[#DDD8C9] rounded-xl shadow-lg z-20 py-1 text-xs">
                {currentStatus !== 'IN_PROGRESS' && !isDone && (
                  <button
                    type="button"
                    onClick={handleSetInProgress}
                    className="w-full text-left px-3 py-2 text-[#C8943D] hover:bg-[#FAF4E6] font-semibold cursor-pointer"
                  >
                    {t('tasks.setInProgress')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleDone}
                  className="w-full text-left px-3 py-2 text-[#3F6B3A] hover:bg-[#EBF2E8] font-semibold cursor-pointer"
                >
                  {isDone ? t('tasks.markAsPending') : t('tasks.markAsDone')}
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="w-full text-left px-3 py-2 text-[#B94A4A] hover:bg-[#FDF2F2] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('tasks.deleteTask')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

