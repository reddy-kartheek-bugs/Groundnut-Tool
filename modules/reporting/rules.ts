import { ReportPeriod } from './types'

export const REFERENCE_BAG_WEIGHT_RAW_KG = 43
export const REFERENCE_BAG_WEIGHT_PROCESSED_KG = 50

export interface ResolvedDateRange {
  start: Date | null
  end: Date | null
  label: string
}

/**
 * Resolves a reporting period or custom date range into explicit Start and End timestamps.
 * Start timestamps are set to 00:00:00.000 and End timestamps to 23:59:59.999
 * to ensure all transactions within the calendar days are captured.
 */
export function resolveDateRange(
  period: ReportPeriod = 'ALL_TIME',
  startDateStr?: string,
  endDateStr?: string
): ResolvedDateRange {
  const now = new Date()

  if (period === 'ALL_TIME') {
    return {
      start: null,
      end: null,
      label: 'All Recorded Time',
    }
  }

  if (period === 'TODAY') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
    const label = `Today (${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})`
    return { start, end, label }
  }

  if (period === 'YESTERDAY') {
    const yDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
    const start = new Date(yDate.getFullYear(), yDate.getMonth(), yDate.getDate(), 0, 0, 0, 0)
    const end = new Date(yDate.getFullYear(), yDate.getMonth(), yDate.getDate(), 23, 59, 59, 999)
    const label = `Yesterday (${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})`
    return { start, end, label }
  }

  if (period === 'THIS_WEEK') {
    // Determine Monday of this week
    const currentDay = now.getDay() // 0 = Sunday, 1 = Monday, ...
    const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - distanceToMonday, 0, 0, 0, 0)
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999)

    const label = `This Week (${monday.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${sunday.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})`
    return { start: monday, end: sunday, label }
  }

  if (period === 'THIS_MONTH') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
    // Last day of current month
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
    const label = `This Month (${now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })})`
    return { start, end, label }
  }

  if (period === 'LAST_MONTH') {
    // First day of last month
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0)
    // Last day of last month (day 0 of current month)
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
    const label = `Last Month (${start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })})`
    return { start, end, label }
  }

  if (period === 'THIS_YEAR') {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0)
    const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999)
    const label = `This Year (${now.getFullYear()})`
    return { start, end, label }
  }

  if (period === 'CUSTOM') {
    let start: Date | null = null
    let end: Date | null = null

    if (startDateStr) {
      const parsedStart = new Date(startDateStr)
      if (!isNaN(parsedStart.getTime())) {
        start = new Date(parsedStart.getFullYear(), parsedStart.getMonth(), parsedStart.getDate(), 0, 0, 0, 0)
      }
    }

    if (endDateStr) {
      const parsedEnd = new Date(endDateStr)
      if (!isNaN(parsedEnd.getTime())) {
        end = new Date(parsedEnd.getFullYear(), parsedEnd.getMonth(), parsedEnd.getDate(), 23, 59, 59, 999)
      }
    }

    // Default to start of current month if start is invalid
    if (!start) {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
    }
    // Default to end of today if end is invalid
    if (!end) {
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
    }

    // Guard if start > end
    if (start.getTime() > end.getTime()) {
      const temp = start
      start = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 0, 0, 0, 0)
      end = new Date(temp.getFullYear(), temp.getMonth(), temp.getDate(), 23, 59, 59, 999)
    }

    const label = `Custom: ${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} – ${end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
    return { start, end, label }
  }

  // Fallback to ALL_TIME
  return {
    start: null,
    end: null,
    label: 'All Recorded Time',
  }
}
