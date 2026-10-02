import { AlertCategory, AlertPriority } from '@prisma/client'

export type { AlertCategory, AlertPriority }

export interface BusinessAlertItem {
  id: string
  userId: string
  category: AlertCategory
  priority: AlertPriority
  title: string
  message: string
  link: string | null
  entityType: string | null
  entityId: string | null
  eventKey: string
  isRead: boolean
  readAt: Date | null
  createdAt: Date
}

export interface NotificationPreferences {
  paymentsEnabled: boolean
  tasksEnabled: boolean
  stockEnabled: boolean
  processingEnabled: boolean
  businessEnabled: boolean
  pushEnabled: boolean
}

export interface PushSubscriptionData {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
  userAgent?: string
}

export interface AlertFilterOptions {
  category?: AlertCategory | 'ALL'
  status?: 'ALL' | 'UNREAD' | 'READ'
  priority?: AlertPriority | 'ALL'
  limit?: number
  offset?: number
}

export interface AlertSummary {
  unreadCount: number
  totalCount: number
  urgentCount: number
  importantCount: number
}
