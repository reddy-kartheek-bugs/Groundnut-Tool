'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Bell,
  CheckCheck,
  Check,
  RefreshCw,
  ExternalLink,
  SlidersHorizontal,
  CreditCard,
  CalendarCheck,
  Warehouse,
  Cog,
  Info,
  AlertTriangle,
  Flame,
  CheckCircle2,
} from 'lucide-react'
import { BusinessAlertItem, AlertSummary, AlertCategory, AlertPriority } from '@/modules/alerts/types'
import { markAlertAsReadAction, markAllAlertsAsReadAction, syncAlertsAction } from '@/modules/alerts/actions'
import { useTranslation } from '@/lib/i18n/context'
import CustomSelect from '@/components/ui/custom-select'

interface AlertsViewProps {
  initialAlerts: BusinessAlertItem[]
  summary?: AlertSummary
}

export default function AlertsView({ initialAlerts }: AlertsViewProps) {
  const { t } = useTranslation()
  const [alerts, setAlerts] = useState<BusinessAlertItem[]>(initialAlerts)
  const [selectedStatus, setSelectedStatus] = useState<'UNREAD' | 'ALL' | 'READ'>('UNREAD')
  const [selectedCategory, setSelectedCategory] = useState<AlertCategory | 'ALL'>('ALL')
  const [selectedPriority, setSelectedPriority] = useState<AlertPriority | 'ALL'>('ALL')
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<string | null>(null)

  // Filter alerts based on active client filters
  const filteredAlerts = alerts.filter((alert) => {
    if (selectedStatus === 'UNREAD' && alert.isRead) return false
    if (selectedStatus === 'READ' && !alert.isRead) return false
    if (selectedCategory !== 'ALL' && alert.category !== selectedCategory) return false
    if (selectedPriority !== 'ALL' && alert.priority !== selectedPriority) return false
    return true
  })

  const unreadCount = alerts.filter((a) => !a.isRead).length

  const handleMarkAsRead = (id: string) => {
    // Optimistic update
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isRead: true, readAt: new Date() } : a))
    )

    startTransition(async () => {
      await markAlertAsReadAction(id)
    })
  }

  const handleMarkAllRead = () => {
    // Optimistic update
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true, readAt: new Date() })))

    startTransition(async () => {
      await markAllAlertsAsReadAction()
      setFeedback('All alerts marked as read.')
      setTimeout(() => setFeedback(null), 3000)
    })
  }

  const handleRefresh = () => {
    startTransition(async () => {
      const res = await syncAlertsAction()
      if (res.success) {
        setFeedback(
          res.created > 0
            ? `${res.created} new alert(s) synchronized.`
            : 'Alerts are up to date.'
        )
        setTimeout(() => setFeedback(null), 3000)
        window.location.reload()
      }
    })
  }

  const getCategoryIcon = (category: AlertCategory) => {
    switch (category) {
      case 'PAYMENT':
        return <CreditCard className="w-4 h-4 text-[#C8943D]" />
      case 'TASK':
        return <CalendarCheck className="w-4 h-4 text-[#3F6B3A]" />
      case 'STOCK':
        return <Warehouse className="w-4 h-4 text-[#8A5A32]" />
      case 'PROCESSING':
        return <Cog className="w-4 h-4 text-[#6F9B45]" />
      case 'BUSINESS':
      default:
        return <Info className="w-4 h-4 text-stone-600" />
    }
  }

  const getPriorityBadge = (priority: AlertPriority) => {
    switch (priority) {
      case 'URGENT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-100 text-red-800 border border-red-200">
            <Flame className="w-3 h-3 text-red-600" />
            {t('alerts.priorities.URGENT')}
          </span>
        )
      case 'IMPORTANT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <AlertTriangle className="w-3 h-3 text-amber-700" />
            {t('alerts.priorities.IMPORTANT')}
          </span>
        )
      case 'INFO':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
            <Info className="w-3 h-3 text-stone-500" />
            {t('alerts.priorities.INFO')}
          </span>
        )
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* 1. Header with Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFDF7] p-5 rounded-2xl border border-[#DDD8C9] shadow-xs">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#283128]">{t('alerts.title')}</h1>
              <p className="text-xs text-[#65705F]">{t('alerts.subtitle')}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/settings/notifications"
            className="px-3 py-2 text-xs font-semibold text-[#65705F] hover:text-[#283128] bg-[#F7F4EA] hover:bg-[#DDD8C9]/50 border border-[#DDD8C9] rounded-xl flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t('navigation.settings')}</span>
          </Link>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isPending}
            className="px-3 py-2 text-xs font-semibold text-[#3F6B3A] bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            title={t('alerts.refreshAlerts')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPending ? 'animate-spin' : ''}`} />
            <span>{t('alerts.refreshAlerts')}</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isPending}
              className="px-3.5 py-2 text-xs font-bold text-white bg-[#3F6B3A] hover:bg-[#2F562C] rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{t('alerts.markAllRead')}</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 2. Stat Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] shadow-xs">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block">
            {t('alerts.unread')}
          </span>
          <span className="text-2xl font-black text-[#283128] mt-1 block">
            {unreadCount}
          </span>
        </div>

        <div className="p-3.5 bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] shadow-xs">
          <span className="text-[11px] font-bold text-red-700 uppercase tracking-wider block">
            {t('alerts.priorities.URGENT')}
          </span>
          <span className="text-2xl font-black text-red-700 mt-1 block">
            {alerts.filter((a) => !a.isRead && a.priority === 'URGENT').length}
          </span>
        </div>

        <div className="p-3.5 bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] shadow-xs">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
            {t('alerts.priorities.IMPORTANT')}
          </span>
          <span className="text-2xl font-black text-amber-800 mt-1 block">
            {alerts.filter((a) => !a.isRead && a.priority === 'IMPORTANT').length}
          </span>
        </div>

        <div className="p-3.5 bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] shadow-xs">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block">
            {t('alerts.all')}
          </span>
          <span className="text-2xl font-black text-[#65705F] mt-1 block">
            {alerts.length}
          </span>
        </div>
      </div>

      {/* 3. Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9]">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-[#F7F4EA] p-1 rounded-lg">
          {(['UNREAD', 'ALL', 'READ'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                selectedStatus === status
                  ? 'bg-white text-[#283128] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              {status === 'UNREAD' && `${t('alerts.unread')} (${unreadCount})`}
              {status === 'ALL' && `${t('alerts.all')} (${alerts.length})`}
              {status === 'READ' && `${t('alerts.read')} (${alerts.length - unreadCount})`}
            </button>
          ))}
        </div>

        {/* Category & Priority Selectors */}
        <div className="flex items-center gap-2 flex-wrap min-w-[280px]">
          <div className="w-36">
            <CustomSelect
              value={selectedCategory}
              onChange={(val) => setSelectedCategory(val as AlertCategory | 'ALL')}
              options={[
                { id: 'ALL', label: t('alerts.allCategories') },
                { id: 'PAYMENT', label: t('alerts.categories.PAYMENT') },
                { id: 'TASK', label: t('alerts.categories.TASK') },
                { id: 'STOCK', label: t('alerts.categories.STOCK') },
                { id: 'PROCESSING', label: t('alerts.categories.PROCESSING') },
                { id: 'BUSINESS', label: t('alerts.categories.BUSINESS') },
              ]}
              searchable={false}
              size="sm"
            />
          </div>

          <div className="w-36">
            <CustomSelect
              value={selectedPriority}
              onChange={(val) => setSelectedPriority(val as AlertPriority | 'ALL')}
              options={[
                { id: 'ALL', label: t('alerts.allPriorities') },
                { id: 'URGENT', label: t('alerts.priorities.URGENT'), badge: 'Urgent', badgeColor: 'red' },
                { id: 'IMPORTANT', label: t('alerts.priorities.IMPORTANT'), badge: 'Important', badgeColor: 'gold' },
                { id: 'INFO', label: t('alerts.priorities.INFO'), badge: 'Info', badgeColor: 'blue' },
              ]}
              searchable={false}
              size="sm"
            />
          </div>
        </div>
      </div>

      {/* 4. Alerts List */}
      <div className="space-y-2.5">
        {filteredAlerts.length === 0 ? (
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#283128]">{t('alerts.noAlerts')}</h3>
            <p className="text-xs text-[#65705F] max-w-sm mx-auto mt-1">
              {t('alerts.noAlertsDesc')}
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const isUnread = !alert.isRead
            const formattedDate = new Date(alert.createdAt).toLocaleString('en-IN', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })

            return (
              <div
                key={alert.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isUnread
                    ? 'bg-[#FFFDF7] border-[#C8943D]/50 shadow-xs'
                    : 'bg-white/70 border-[#DDD8C9] opacity-80'
                }`}
              >
                {/* Left: Indicator, Category Icon, Title, Message */}
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex items-center gap-1.5 shrink-0">
                    {isUnread ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C8943D] ring-2 ring-[#C8943D]/20 animate-pulse" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-stone-300" />
                    )}
                    <div className="p-1.5 bg-[#F7F4EA] rounded-lg">
                      {getCategoryIcon(alert.category)}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#283128]">
                        {alert.title}
                      </span>
                      {getPriorityBadge(alert.priority)}
                      <span className="text-[11px] font-semibold text-[#65705F]">
                        {t(`alerts.categories.${alert.category}`)}
                      </span>
                    </div>

                    <p className="text-xs text-[#283128] leading-relaxed">
                      {alert.message}
                    </p>

                    <div className="text-[10px] text-[#65705F]">
                      {formattedDate}
                    </div>
                  </div>
                </div>

                {/* Right: Action Buttons */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {alert.link && (
                    <Link
                      href={alert.link}
                      className="px-3 py-1.5 text-xs font-semibold text-[#3F6B3A] hover:text-[#2F562C] bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 rounded-lg flex items-center gap-1 transition-colors"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}

                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(alert.id)}
                      className="p-1.5 text-[#65705F] hover:text-[#3F6B3A] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
                      title={t('alerts.markRead')}
                      aria-label={t('alerts.markRead')}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
