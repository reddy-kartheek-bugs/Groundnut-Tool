'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { db } from '@/lib/db'
import { recordAuditLog } from '@/modules/audit/service'
import { syncUserAlerts } from './engine'
import { getVapidPublicKey, sendPushToUser } from './push'
import { NotificationPreferences, PushSubscriptionData } from './types'

const notificationPreferencesSchema = z.object({
  paymentsEnabled: z.boolean(),
  tasksEnabled: z.boolean(),
  stockEnabled: z.boolean(),
  processingEnabled: z.boolean(),
  businessEnabled: z.boolean(),
  pushEnabled: z.boolean(),
})

const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .trim()
    .url('Invalid push subscription endpoint')
    .max(2048)
    .refine((urlStr) => {
      try {
        const u = new URL(urlStr)
        if (u.protocol === 'https:') return true
        if (
          process.env.NODE_ENV !== 'production' &&
          u.protocol === 'http:' &&
          (u.hostname === 'localhost' || u.hostname === '127.0.0.1')
        ) {
          return true
        }
        return false
      } catch {
        return false
      }
    }, 'Push subscription endpoint must use HTTPS'),
  keys: z.object({
    p256dh: z.string().trim().min(10).max(512),
    auth: z.string().trim().min(10).max(512),
  }),
  userAgent: z.string().trim().max(500).optional().nullable(),
})

export async function markAlertAsReadAction(alertId: string) {
  const context = await getTenantContext()

  // Ensure user and current tenant own the alert
  const alert = await db.businessAlert.findFirst({
    where: {
      id: alertId,
      userId: context.userId,
      tenantId: context.tenantId,
    },
  })

  if (!alert) {
    return { success: false, error: 'Alert not found' }
  }

  await db.businessAlert.updateMany({
    where: {
      id: alertId,
      userId: context.userId,
      tenantId: context.tenantId,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  })

  revalidatePath('/alerts')
  return { success: true }
}

export async function markAllAlertsAsReadAction() {
  const context = await getTenantContext()

  await db.businessAlert.updateMany({
    where: {
      userId: context.userId,
      tenantId: context.tenantId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  })

  revalidatePath('/alerts')
  return { success: true }
}

export async function syncAlertsAction() {
  const context = await getTenantContext()
  const result = await syncUserAlerts(context.userId, undefined, context.tenantId)
  revalidatePath('/alerts')
  return { success: true, ...result }
}

export async function updateNotificationPreferencesAction(
  data: NotificationPreferences
) {
  const session = await requireAuth()

  const parsed = notificationPreferencesSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: 'Invalid notification preferences payload.' }
  }
  const clean = parsed.data

  await db.notificationPreference.upsert({
    where: { userId: session.userId },
    update: {
      paymentsEnabled: clean.paymentsEnabled,
      tasksEnabled: clean.tasksEnabled,
      stockEnabled: clean.stockEnabled,
      processingEnabled: clean.processingEnabled,
      businessEnabled: clean.businessEnabled,
      pushEnabled: clean.pushEnabled,
    },
    create: {
      userId: session.userId,
      paymentsEnabled: clean.paymentsEnabled,
      tasksEnabled: clean.tasksEnabled,
      stockEnabled: clean.stockEnabled,
      processingEnabled: clean.processingEnabled,
      businessEnabled: clean.businessEnabled,
      pushEnabled: clean.pushEnabled,
    },
  })

  await recordAuditLog({
    tenantId: session.tenantId ?? null,
    actor: {
      id: session.userId,
      name: session.name,
      email: session.email,
      role: session.tenantRole ?? session.role,
    },
    action: 'NOTIFICATION_SETTING_CHANGED',
    entityType: 'SETTINGS',
    entityId: session.userId,
    entityCode: 'NOTIFICATIONS',
    description: `Notification preferences updated for ${session.name}`,
    afterData: clean,
  })

  revalidatePath('/settings/notifications')
  return { success: true }
}

export async function savePushSubscriptionAction(sub: PushSubscriptionData) {
  const session = await requireAuth()

  const parsed = pushSubscriptionSchema.safeParse(sub)
  if (!parsed.success) {
    return { success: false, error: 'Invalid subscription payload' }
  }
  const cleanSub = parsed.data

  // Prevent overwriting a push subscription endpoint registered to another user
  const existing = await db.pushSubscription.findUnique({
    where: { endpoint: cleanSub.endpoint },
    select: { userId: true },
  })

  if (existing && existing.userId !== session.userId) {
    return { success: false, error: 'Unauthorized: Push subscription belongs to another user.' }
  }

  await db.pushSubscription.upsert({
    where: { endpoint: cleanSub.endpoint },
    update: {
      p256dh: cleanSub.keys.p256dh,
      auth: cleanSub.keys.auth,
      userAgent: cleanSub.userAgent || null,
      updatedAt: new Date(),
    },
    create: {
      userId: session.userId,
      endpoint: cleanSub.endpoint,
      p256dh: cleanSub.keys.p256dh,
      auth: cleanSub.keys.auth,
      userAgent: cleanSub.userAgent || null,
    },
  })

  return { success: true }
}

export async function removePushSubscriptionAction(endpoint: string) {
  const session = await requireAuth()

  await db.pushSubscription.deleteMany({
    where: {
      endpoint,
      userId: session.userId,
    },
  })

  return { success: true }
}

export async function getVapidPublicKeyAction() {
  await requireAuth()
  const publicKey = await getVapidPublicKey()
  return { publicKey }
}

export async function sendTestPushNotificationAction() {
  const session = await requireAuth()

  const result = await sendPushToUser(session.userId, {
    title: 'Groundnut Tool Alert',
    body: 'Test push notification delivered successfully!',
    url: '/alerts',
    priority: 'INFO',
    tag: 'test-push-notification',
  })

  return { success: true, ...result }
}
