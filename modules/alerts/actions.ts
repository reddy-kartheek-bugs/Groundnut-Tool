'use server'

import { revalidatePath } from 'next/cache'
import { requireAuth } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { db } from '@/lib/db'
import { recordAuditLog } from '@/modules/audit/service'
import { syncUserAlerts } from './engine'
import { getVapidPublicKey, sendPushToUser } from './push'
import { NotificationPreferences, PushSubscriptionData } from './types'

export async function markAlertAsReadAction(alertId: string) {
  const session = await requireAuth()

  // Ensure user owns the alert
  const alert = await db.businessAlert.findFirst({
    where: {
      id: alertId,
      userId: session.userId,
    },
  })

  if (!alert) {
    return { success: false, error: 'Alert not found' }
  }

  await db.businessAlert.update({
    where: { id: alertId },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  })

  revalidatePath('/alerts')
  return { success: true }
}

export async function markAllAlertsAsReadAction() {
  const session = await requireAuth()

  await db.businessAlert.updateMany({
    where: {
      userId: session.userId,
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

  await db.notificationPreference.upsert({
    where: { userId: session.userId },
    update: {
      paymentsEnabled: data.paymentsEnabled,
      tasksEnabled: data.tasksEnabled,
      stockEnabled: data.stockEnabled,
      processingEnabled: data.processingEnabled,
      businessEnabled: data.businessEnabled,
      pushEnabled: data.pushEnabled,
    },
    create: {
      userId: session.userId,
      paymentsEnabled: data.paymentsEnabled,
      tasksEnabled: data.tasksEnabled,
      stockEnabled: data.stockEnabled,
      processingEnabled: data.processingEnabled,
      businessEnabled: data.businessEnabled,
      pushEnabled: data.pushEnabled,
    },
  })

  await recordAuditLog({
    actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
    action: 'NOTIFICATION_SETTING_CHANGED',
    entityType: 'SETTINGS',
    entityId: session.userId,
    entityCode: 'NOTIFICATIONS',
    description: `Notification preferences updated for ${session.name}`,
    afterData: {
      paymentsEnabled: data.paymentsEnabled,
      tasksEnabled: data.tasksEnabled,
      stockEnabled: data.stockEnabled,
      processingEnabled: data.processingEnabled,
      businessEnabled: data.businessEnabled,
      pushEnabled: data.pushEnabled,
    },
  })

  revalidatePath('/settings/notifications')
  return { success: true }
}

export async function savePushSubscriptionAction(sub: PushSubscriptionData) {
  const session = await requireAuth()

  if (!sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
    return { success: false, error: 'Invalid subscription payload' }
  }

  await db.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    update: {
      userId: session.userId,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent: sub.userAgent || null,
      updatedAt: new Date(),
    },
    create: {
      userId: session.userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      userAgent: sub.userAgent || null,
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
