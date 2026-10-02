import { db } from '@/lib/db'
import { Prisma, AlertCategory, AlertPriority } from '@prisma/client'
import {
  BusinessAlertItem,
  AlertFilterOptions,
  AlertSummary,
  NotificationPreferences,
} from './types'

export async function getUserAlerts(
  userId: string,
  options?: AlertFilterOptions
): Promise<{
  alerts: BusinessAlertItem[]
  totalCount: number
  unreadCount: number
}> {
  const where: Prisma.BusinessAlertWhereInput = {
    userId,
  }

  if (options?.category && options.category !== 'ALL') {
    where.category = options.category as AlertCategory
  }

  if (options?.priority && options.priority !== 'ALL') {
    where.priority = options.priority as AlertPriority
  }

  if (options?.status === 'UNREAD') {
    where.isRead = false
  } else if (options?.status === 'READ') {
    where.isRead = true
  }

  const [alerts, totalCount, unreadCount] = await Promise.all([
    db.businessAlert.findMany({
      where,
      orderBy: [
        { isRead: 'asc' }, // unread first
        { createdAt: 'desc' },
      ],
      take: options?.limit ?? 50,
      skip: options?.offset ?? 0,
    }),
    db.businessAlert.count({ where }),
    db.businessAlert.count({ where: { userId, isRead: false } }),
  ])

  return {
    alerts,
    totalCount,
    unreadCount,
  }
}

export async function getAlertSummary(userId: string): Promise<AlertSummary> {
  const [unreadCount, totalCount, urgentCount, importantCount] = await Promise.all([
    db.businessAlert.count({ where: { userId, isRead: false } }),
    db.businessAlert.count({ where: { userId } }),
    db.businessAlert.count({ where: { userId, isRead: false, priority: 'URGENT' } }),
    db.businessAlert.count({ where: { userId, isRead: false, priority: 'IMPORTANT' } }),
  ])

  return {
    unreadCount,
    totalCount,
    urgentCount,
    importantCount,
  }
}

export async function getUserNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  const pref = await db.notificationPreference.findUnique({
    where: { userId },
  })

  if (!pref) {
    return {
      paymentsEnabled: true,
      tasksEnabled: true,
      stockEnabled: true,
      processingEnabled: true,
      businessEnabled: true,
      pushEnabled: true,
    }
  }

  return {
    paymentsEnabled: pref.paymentsEnabled,
    tasksEnabled: pref.tasksEnabled,
    stockEnabled: pref.stockEnabled,
    processingEnabled: pref.processingEnabled,
    businessEnabled: pref.businessEnabled,
    pushEnabled: pref.pushEnabled,
  }
}

export async function getUserPushSubscriptions(userId: string) {
  return db.pushSubscription.findMany({
    where: { userId },
    select: {
      id: true,
      endpoint: true,
      userAgent: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
}
