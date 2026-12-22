import webpush from 'web-push'
import { db } from '@/lib/db'

let vapidConfigured = false
let cachedPublicKey: string | null = null

/**
 * Ensures VAPID keys are initialized and web-push is configured.
 * Checks environment variables first.
 * If not present, retrieves from or generates in SystemSetting.
 */
export async function ensureVapidConfig(): Promise<{ publicKey: string; privateKey: string }> {
  // Prefer environment variables (never store private keys in database in production)
  const envPublic = process.env.VAPID_PUBLIC_KEY
  const envPrivate = process.env.VAPID_PRIVATE_KEY
  const envSubject = process.env.VAPID_SUBJECT || 'mailto:support@groundnut-tool.com'

  if (envPublic && envPrivate) {
    if (!vapidConfigured) {
      webpush.setVapidDetails(envSubject, envPublic, envPrivate)
      vapidConfigured = true
    }
    cachedPublicKey = envPublic
    return { publicKey: envPublic, privateKey: envPrivate }
  }

  const isStrictEnv =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.VERCEL_ENV) ||
    Boolean(process.env.CI)

  if (isStrictEnv) {
    throw new Error(
      'VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY must be configured in environment variables in production.'
    )
  }

  // Ephemeral in-memory VAPID keys for non-production development only (never written to DB)
  if (!cachedPublicKey) {
    const devKeys = webpush.generateVAPIDKeys()
    webpush.setVapidDetails(envSubject, devKeys.publicKey, devKeys.privateKey)
    vapidConfigured = true
    cachedPublicKey = devKeys.publicKey
    return devKeys
  }

  return { publicKey: cachedPublicKey, privateKey: '' }
}

/**
 * Returns the VAPID public key for the browser to register push subscriptions.
 */
export async function getVapidPublicKey(): Promise<string> {
  if (cachedPublicKey) return cachedPublicKey
  const keys = await ensureVapidConfig()
  return keys.publicKey
}

export interface PushPayload {
  title: string
  body: string
  url?: string
  eventKey?: string
  priority?: string
  tag?: string
}

/**
 * Sends a push notification to all active devices registered for a user.
 * Stale or unsubscribed endpoints (404/410) are automatically cleaned up.
 */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<{
  attempted: number
  sent: number
  failed: number
  cleaned: number
}> {
  try {
    await ensureVapidConfig()
  } catch (err) {
    console.warn('[Push Service] VAPID not configured or failed to initialize:', err)
    return { attempted: 0, sent: 0, failed: 0, cleaned: 0 }
  }

  const subscriptions = await db.pushSubscription.findMany({
    where: { userId },
  })

  if (subscriptions.length === 0) {
    return { attempted: 0, sent: 0, failed: 0, cleaned: 0 }
  }

  let sent = 0
  let failed = 0
  let cleaned = 0

  const pushPayloadString = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/alerts',
    eventKey: payload.eventKey || 'alert',
    priority: payload.priority || 'INFO',
    tag: payload.tag || payload.eventKey || 'farmsaas-alert',
  })

  await Promise.all(
    subscriptions.map(async (sub) => {
      const pushSub = {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      }

      try {
        await webpush.sendNotification(pushSub, pushPayloadString)
        sent++
      } catch (error: unknown) {
        failed++
        const err = error as { statusCode?: number; message?: string }
        // 404 Not Found or 410 Gone means the subscription has expired or been revoked
        if (err.statusCode === 404 || err.statusCode === 410) {
          try {
            await db.pushSubscription.delete({ where: { id: sub.id } })
            cleaned++
          } catch {
            // Ignore deletion errors
          }
        } else {
          console.warn(`[Push Service] Delivery error for subscription ${sub.id}:`, err?.message || err)
        }
      }
    })
  )

  return { attempted: subscriptions.length, sent, failed, cleaned }
}
