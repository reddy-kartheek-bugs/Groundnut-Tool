'use client'

import React, { useState, useTransition } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  History,
  ShieldCheck,
  Search,
  X,
  User,
  Eye,
  Download,
  Clock,
  Activity,
  Layers,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
} from 'lucide-react'
import { AuditLogItem, AuditLogsResult, AuditAction } from '@/modules/audit/types'
import { diffObjects } from '@/modules/audit/diff'
import { useTranslation } from '@/lib/i18n/context'

interface AuditClientViewProps {
  logsResult: AuditLogsResult
  actors: { id: string; name: string; email: string | null }[]
  stats: {
    totalLogs: number
    todayLogs: number
    securityLogs: number
    operationalLogs: number
  }
  currentFilters: {
    startDate?: string
    endDate?: string
    actorUserId?: string
    action?: AuditAction
    entityType?: string
    searchTerm?: string
    page: number
    pageSize: number
  }
}

const ENTITY_OPTIONS = [
  'PURCHASE',
  'SALE',
  'PAYMENT',
  'STOCK',
  'PROCESSING',
  'EXPENSE',
  'WORKER_PAYMENT',
  'PROCUREMENT_TRIP',
  'MARKET_PRICE',
  'TASK',
  'USER',
  'AUTH',
  'SETTINGS',
  'CONTACT',
]

const ACTION_OPTIONS: AuditAction[] = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'PAYMENT_CREATED',
  'PAYMENT_UPDATED',
  'STOCK_MOVEMENT',
  'PROCESSING_CREATED',
  'PROCESSING_UPDATED',
  'STATUS_CHANGED',
  'USER_CREATED',
  'USER_UPDATED',
  'USER_DISABLED',
  'USER_ENABLED',
  'ROLE_CHANGED',
  'LOGIN',
  'LOGIN_FAILED',
  'LOGOUT',
  'PASSWORD_RESET',
  'NOTIFICATION_SETTING_CHANGED',
  'MARKET_PRICE_CREATED',
  'MARKET_PRICE_UPDATED',
]

export default function AuditClientView({
  logsResult,
  actors,
  stats,
  currentFilters,
}: AuditClientViewProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { t, locale } = useTranslation()
  const [isPending, startTransition] = useTransition()

  // Local filter states
  const [searchTerm, setSearchTerm] = useState(currentFilters.searchTerm || '')
  const [selectedEntity, setSelectedEntity] = useState(currentFilters.entityType || '')
  const [selectedAction, setSelectedAction] = useState<AuditAction | ''>(currentFilters.action || '')
  const [selectedActor, setSelectedActor] = useState(currentFilters.actorUserId || '')
  const [startDate, setStartDate] = useState(currentFilters.startDate || '')
  const [endDate, setEndDate] = useState(currentFilters.endDate || '')

  // Selected Log for detail modal
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null)

  const applyFilters = (overrides?: Partial<typeof currentFilters>) => {
    const params = new URLSearchParams()

    const finalSearch = overrides?.searchTerm !== undefined ? overrides.searchTerm : searchTerm
    const finalEntity = overrides?.entityType !== undefined ? overrides.entityType : selectedEntity
    const finalAction = overrides?.action !== undefined ? overrides.action : selectedAction
    const finalActor = overrides?.actorUserId !== undefined ? overrides.actorUserId : selectedActor
    const finalStart = overrides?.startDate !== undefined ? overrides.startDate : startDate
    const finalEnd = overrides?.endDate !== undefined ? overrides.endDate : endDate
    const finalPage = overrides?.page !== undefined ? overrides.page : 1

    if (finalSearch?.trim()) params.set('searchTerm', finalSearch.trim())
    if (finalEntity) params.set('entityType', finalEntity)
    if (finalAction) params.set('action', finalAction)
    if (finalActor) params.set('actorUserId', finalActor)
    if (finalStart) params.set('startDate', finalStart)
    if (finalEnd) params.set('endDate', finalEnd)
    if (finalPage > 1) params.set('page', String(finalPage))
    if (currentFilters.pageSize !== 25) params.set('pageSize', String(currentFilters.pageSize))

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
    })
  }

  const handleClearFilters = () => {
    setSearchTerm('')
    setSelectedEntity('')
    setSelectedAction('')
    setSelectedActor('')
    setStartDate('')
    setEndDate('')
    startTransition(() => {
      router.push(pathname)
    })
  }

  const handleExportCsv = () => {
    if (logsResult.items.length === 0) return

    const headers = [
      'Timestamp',
      'Actor Name',
      'Actor Email',
      'Actor Role',
      'Action',
      'Entity Type',
      'Record Code',
      'Description',
    ]

    const rows = logsResult.items.map((log) => [
      new Date(log.createdAt).toISOString(),
      `"${(log.actorName || '').replace(/"/g, '""')}"`,
      `"${(log.actorEmail || '').replace(/"/g, '""')}"`,
      `"${(log.actorRole || '').replace(/"/g, '""')}"`,
      log.action,
      log.entityType,
      `"${(log.entityCode || '').replace(/"/g, '""')}"`,
      `"${(log.description || '').replace(/"/g, '""')}"`,
    ])

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleExportJson = () => {
    if (logsResult.items.length === 0) return

    const jsonStr = JSON.stringify(logsResult.items, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `audit_logs_${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getActionBadgeClass = (action: AuditAction) => {
    switch (action) {
      case 'CREATE':
      case 'USER_CREATED':
      case 'MARKET_PRICE_CREATED':
      case 'USER_ENABLED':
        return 'bg-[#EBF3E8] text-[#3F6B3A] border-[#D1E4CB]'
      case 'PAYMENT_CREATED':
      case 'PAYMENT_UPDATED':
        return 'bg-[#FEF6E9] text-[#A66E1E] border-[#F4E1BD]'
      case 'STOCK_MOVEMENT':
      case 'PROCESSING_CREATED':
      case 'PROCESSING_UPDATED':
        return 'bg-[#F2EDFD] text-[#693EB8] border-[#DDD1FA]'
      case 'LOGIN':
        return 'bg-[#EDF6F8] text-[#1E6B7B] border-[#CDE5EB]'
      case 'LOGIN_FAILED':
      case 'USER_DISABLED':
      case 'DELETE':
        return 'bg-[#FDECEB] text-[#B83E38] border-[#F7CDCA]'
      case 'ROLE_CHANGED':
      case 'PASSWORD_RESET':
      case 'STATUS_CHANGED':
      case 'NOTIFICATION_SETTING_CHANGED':
      case 'UPDATE':
      case 'USER_UPDATED':
      case 'MARKET_PRICE_UPDATED':
      default:
        return 'bg-[#F7F4EA] text-[#65705F] border-[#DDD8C9]'
    }
  }

  const formatDateTime = (date: Date | string) => {
    const d = new Date(date)
    return d.toLocaleString(locale === 'te' ? 'te-IN' : 'en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  const calculatedDiffs = selectedLog
    ? diffObjects(selectedLog.beforeData, selectedLog.afterData)
    : []

  const hasActiveFilters =
    Boolean(searchTerm) ||
    Boolean(selectedEntity) ||
    Boolean(selectedAction) ||
    Boolean(selectedActor) ||
    Boolean(startDate) ||
    Boolean(endDate)

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFDF7] p-5 rounded-xl border border-[#DDD8C9] shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#EBF3E8] text-[#3F6B3A] rounded-lg">
              <History className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#283128]">
              {t('audit.title') || 'Audit & Activity History'}
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-[#EBF3E8] text-[#3F6B3A] border border-[#D1E4CB]">
              ADMIN
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#65705F]">
            {t('audit.subtitle') ||
              'Immutable chronological record of business operations, financial transactions, inventory movements, and security events.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={logsResult.items.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-[#283128] bg-white border border-[#DDD8C9] rounded-lg hover:bg-[#F7F4EA] transition-colors disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('audit.filters.exportCsv') || 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={logsResult.items.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-[#283128] bg-white border border-[#DDD8C9] rounded-lg hover:bg-[#F7F4EA] transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#C8943D]" />
            <span>{t('audit.filters.exportJson') || 'Export JSON'}</span>
          </button>
        </div>
      </div>

      {/* Metric Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9] shadow-xs">
          <div className="flex items-center justify-between text-[#65705F] mb-1">
            <span className="text-xs font-medium uppercase tracking-wider">
              {t('audit.stats.totalLogs') || 'Total Logs'}
            </span>
            <Layers className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#283128]">
            {stats.totalLogs.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9] shadow-xs">
          <div className="flex items-center justify-between text-[#65705F] mb-1">
            <span className="text-xs font-medium uppercase tracking-wider">
              {t('audit.stats.todayEvents') || "Today's Events"}
            </span>
            <Clock className="w-4 h-4 text-[#C8943D]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#C8943D]">
            {stats.todayLogs.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9] shadow-xs">
          <div className="flex items-center justify-between text-[#65705F] mb-1">
            <span className="text-xs font-medium uppercase tracking-wider">
              {t('audit.stats.securityEvents') || 'Security & Auth'}
            </span>
            <ShieldCheck className="w-4 h-4 text-[#693EB8]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#693EB8]">
            {stats.securityLogs.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9] shadow-xs">
          <div className="flex items-center justify-between text-[#65705F] mb-1">
            <span className="text-xs font-medium uppercase tracking-wider">
              {t('audit.stats.operationalEvents') || 'Operational'}
            </span>
            <Activity className="w-4 h-4 text-[#3F6B3A]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#3F6B3A]">
            {stats.operationalLogs.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9] space-y-3 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#65705F]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters({ searchTerm })}
              placeholder={t('audit.filters.searchPlaceholder') || 'Search description, code, user...'}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DDD8C9] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#3F6B3A] text-[#283128] placeholder-[#65705F]"
            />
          </div>

          {/* Entity Filter */}
          <div>
            <select
              value={selectedEntity}
              onChange={(e) => {
                setSelectedEntity(e.target.value)
                applyFilters({ entityType: e.target.value, page: 1 })
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DDD8C9] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#3F6B3A] text-[#283128]"
            >
              <option value="">{t('audit.filters.allEntities') || 'All Entities'}</option>
              {ENTITY_OPTIONS.map((entity) => (
                <option key={entity} value={entity}>
                  {t(`audit.entities.${entity}`) || entity}
                </option>
              ))}
            </select>
          </div>

          {/* Action Filter */}
          <div>
            <select
              value={selectedAction}
              onChange={(e) => {
                const act = e.target.value as AuditAction | ''
                setSelectedAction(act)
                applyFilters({ action: act || undefined, page: 1 })
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DDD8C9] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#3F6B3A] text-[#283128]"
            >
              <option value="">{t('audit.filters.allActions') || 'All Actions'}</option>
              {ACTION_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {t(`audit.actions.${act}`) || act}
                </option>
              ))}
            </select>
          </div>

          {/* Actor Filter */}
          <div>
            <select
              value={selectedActor}
              onChange={(e) => {
                setSelectedActor(e.target.value)
                applyFilters({ actorUserId: e.target.value, page: 1 })
              }}
              className="w-full px-3 py-2 text-sm bg-white border border-[#DDD8C9] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#3F6B3A] text-[#283128]"
            >
              <option value="">{t('audit.filters.allUsers') || 'All Users'}</option>
              {actors.map((actor) => (
                <option key={actor.id} value={actor.id}>
                  {actor.name} {actor.email ? `(${actor.email})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Filters & Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDD8C9]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#65705F]">
            <span className="font-medium">{t('audit.filters.fromDate') || 'From'}:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)
                applyFilters({ startDate: e.target.value, page: 1 })
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#DDD8C9] rounded-md text-[#283128]"
            />
            <span className="font-medium ml-2">{t('audit.filters.toDate') || 'To'}:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                applyFilters({ endDate: e.target.value, page: 1 })
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#DDD8C9] rounded-md text-[#283128]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => applyFilters()}
              disabled={isPending}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#3F6B3A] hover:bg-[#2F562C] rounded-lg transition-colors shadow-2xs"
            >
              {isPending ? 'Filtering...' : 'Apply Filters'}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#B83E38] hover:bg-[#FDECEB] rounded-lg transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('audit.filters.clearFilters') || 'Clear'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-[#65705F] px-1">
        <div>
          {t('audit.filters.showingResults', {
            count: logsResult.items.length,
            total: logsResult.totalCount,
          }) || `Showing ${logsResult.items.length} of ${logsResult.totalCount} audit logs`}
        </div>
        <div>
          {t('audit.table.page', {
            current: logsResult.page,
            total: logsResult.totalPages,
          }) || `Page ${logsResult.page} of ${logsResult.totalPages}`}
        </div>
      </div>

      {/* Logs Table / Cards */}
      {logsResult.items.length === 0 ? (
        <div className="bg-[#FFFDF7] p-12 text-center rounded-xl border border-[#DDD8C9] space-y-3">
          <History className="w-12 h-12 text-[#65705F] mx-auto opacity-40" />
          <h3 className="text-base font-semibold text-[#283128]">
            {t('audit.table.noLogsFound') || 'No audit records found matching your filters.'}
          </h3>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-medium text-[#3F6B3A] hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#283128]">
                <thead className="bg-[#F7F4EA] text-xs font-semibold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                  <tr>
                    <th className="py-3 px-4">{t('audit.table.timestamp') || 'Date & Time'}</th>
                    <th className="py-3 px-4">{t('audit.table.actor') || 'User'}</th>
                    <th className="py-3 px-4">{t('audit.table.action') || 'Action'}</th>
                    <th className="py-3 px-4">{t('audit.table.entity') || 'Entity'}</th>
                    <th className="py-3 px-4">{t('audit.table.record') || 'Record'}</th>
                    <th className="py-3 px-4">{t('audit.table.description') || 'Description'}</th>
                    <th className="py-3 px-4 text-right">{t('audit.table.details') || 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD8C9]">
                  {logsResult.items.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-[#F7F4EA]/60 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#65705F]">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#EBF3E8] text-[#3F6B3A] flex items-center justify-center font-bold text-xs">
                            {(log.actorName || 'S').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-xs text-[#283128]">{log.actorName}</div>
                            {log.actorRole && (
                              <span className="text-[10px] text-[#65705F]">{log.actorRole}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${getActionBadgeClass(
                            log.action
                          )}`}
                        >
                          {t(`audit.actions.${log.action}`) || log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-[#65705F]">
                        {t(`audit.entities.${log.entityType}`) || log.entityType}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-[#283128]">
                        {log.entityCode || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#283128] max-w-xs truncate">
                        {log.description}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedLog(log)
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#3F6B3A] hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('audit.table.viewDetails') || 'View'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-3">
            {logsResult.items.map((log) => (
              <div
                key={log.id}
                onClick={() => setSelectedLog(log)}
                className="bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9] space-y-2.5 shadow-xs cursor-pointer active:bg-[#F7F4EA]"
              >
                <div className="flex items-center justify-between text-xs text-[#65705F]">
                  <span className="font-mono">{formatDateTime(log.createdAt)}</span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-full border ${getActionBadgeClass(
                      log.action
                    )}`}
                  >
                    {t(`audit.actions.${log.action}`) || log.action}
                  </span>
                </div>

                <div className="text-sm font-semibold text-[#283128]">{log.description}</div>

                <div className="flex items-center justify-between pt-2 border-t border-[#DDD8C9] text-xs">
                  <div className="flex items-center gap-1.5 text-[#65705F]">
                    <User className="w-3.5 h-3.5 text-[#3F6B3A]" />
                    <span className="font-medium text-[#283128]">{log.actorName}</span>
                    {log.actorRole && <span>({log.actorRole})</span>}
                  </div>
                  {log.entityCode && (
                    <span className="font-mono text-xs px-2 py-0.5 bg-[#F7F4EA] rounded text-[#283128] border border-[#DDD8C9]">
                      {log.entityCode}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {logsResult.totalPages > 1 && (
            <div className="flex items-center justify-between bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] text-sm">
              <button
                type="button"
                onClick={() => applyFilters({ page: logsResult.page - 1 })}
                disabled={logsResult.page <= 1 || isPending}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#283128] bg-white border border-[#DDD8C9] rounded-lg hover:bg-[#F7F4EA] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t('audit.table.previous') || 'Previous'}</span>
              </button>

              <div className="text-xs text-[#65705F]">
                {t('audit.table.page', {
                  current: logsResult.page,
                  total: logsResult.totalPages,
                }) || `Page ${logsResult.page} of ${logsResult.totalPages}`}
              </div>

              <button
                type="button"
                onClick={() => applyFilters({ page: logsResult.page + 1 })}
                disabled={logsResult.page >= logsResult.totalPages || isPending}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#283128] bg-white border border-[#DDD8C9] rounded-lg hover:bg-[#F7F4EA] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>{t('audit.table.next') || 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Detail Modal / Drawer */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="sticky top-0 bg-[#FFFDF7] p-5 border-b border-[#DDD8C9] flex items-center justify-between z-10">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${getActionBadgeClass(
                      selectedLog.action
                    )}`}
                  >
                    {t(`audit.actions.${selectedLog.action}`) || selectedLog.action}
                  </span>
                  <span className="text-xs font-semibold text-[#65705F]">
                    {t(`audit.entities.${selectedLog.entityType}`) || selectedLog.entityType}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#283128]">{selectedLog.description}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5 text-sm">
              {/* Event Context Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] text-xs">
                <div>
                  <div className="text-[#65705F] font-medium">{t('audit.table.actor') || 'Actor'}</div>
                  <div className="font-semibold text-[#283128]">{selectedLog.actorName}</div>
                  {selectedLog.actorRole && (
                    <div className="text-[11px] text-[#65705F]">{selectedLog.actorRole}</div>
                  )}
                </div>
                <div>
                  <div className="text-[#65705F] font-medium">{t('audit.table.timestamp') || 'Timestamp'}</div>
                  <div className="font-semibold text-[#283128]">{formatDateTime(selectedLog.createdAt)}</div>
                </div>
                <div>
                  <div className="text-[#65705F] font-medium">{t('audit.table.record') || 'Record Code'}</div>
                  <div className="font-semibold font-mono text-[#283128]">
                    {selectedLog.entityCode || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[#65705F] font-medium">{t('audit.modal.email') || 'Email'}</div>
                  <div className="font-semibold text-[#283128] truncate">
                    {selectedLog.actorEmail || '—'}
                  </div>
                </div>
              </div>

              {/* Before vs After Field Changes (Diff) */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#65705F]">
                  {t('audit.modal.changesTitle') || 'Field-by-Field Changes (Diff)'}
                </h4>

                {calculatedDiffs.length > 0 ? (
                  <div className="border border-[#DDD8C9] rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F7F4EA] text-[#65705F] font-semibold uppercase tracking-wider border-b border-[#DDD8C9]">
                        <tr>
                          <th className="py-2.5 px-3">{t('audit.modal.field') || 'Field'}</th>
                          <th className="py-2.5 px-3">{t('audit.modal.before') || 'Previous Value'}</th>
                          <th className="py-2.5 px-3">{t('audit.modal.after') || 'New Value'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DDD8C9]">
                        {calculatedDiffs.map((diff) => (
                          <tr key={diff.field}>
                            <td className="py-2.5 px-3 font-semibold text-[#283128] bg-[#F7F4EA]/30">
                              {diff.field}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[#B83E38] line-through bg-[#FDECEB]/40">
                              {diff.oldValue !== null && diff.oldValue !== undefined
                                ? typeof diff.oldValue === 'object'
                                  ? JSON.stringify(diff.oldValue)
                                  : String(diff.oldValue)
                                : '—'}
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#3F6B3A] bg-[#EBF3E8]/40">
                              {diff.newValue !== null && diff.newValue !== undefined
                                ? typeof diff.newValue === 'object'
                                  ? JSON.stringify(diff.newValue)
                                  : String(diff.newValue)
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : selectedLog.afterData ? (
                  <div className="bg-white p-3.5 rounded-xl border border-[#DDD8C9] font-mono text-xs overflow-x-auto">
                    <pre className="text-[#283128]">
                      {JSON.stringify(selectedLog.afterData, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <p className="text-xs text-[#65705F] italic">
                    {t('audit.modal.noChanges') || 'No field-level changes captured for this event.'}
                  </p>
                )}
              </div>

              {/* Context & Metadata */}
              {Boolean(
                selectedLog.metadata &&
                  typeof selectedLog.metadata === 'object' &&
                  Object.keys(selectedLog.metadata as object).length > 0
              ) && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#65705F]">
                    {t('audit.modal.metadata') || 'Context & Metadata'}
                  </h4>
                  <div className="bg-white p-3 rounded-xl border border-[#DDD8C9] font-mono text-xs text-[#65705F] overflow-x-auto">
                    <pre>{JSON.stringify(selectedLog.metadata, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-[#FFFDF7] p-4 border-t border-[#DDD8C9] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 text-xs font-semibold text-[#283128] bg-white border border-[#DDD8C9] rounded-lg hover:bg-[#F7F4EA] transition-colors"
              >
                {t('audit.modal.close') || 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
