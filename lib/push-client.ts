'use client'

import { PushSubscriptionData } from '@/modules/alerts/types'

/**
 * Converts a base64 string to a Uint8Array suitable for applicationServerKey
 */
export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function isPushSupported(): boolean {
  if (typeof window === 'undefined') return false
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported'
  return Notification.permission
}

/**
 * Requests browser permission and creates a Web Push subscription.
 */
export async function subscribeToPush(
  vapidPublicKey: string
): Promise<{ success: boolean; subscription?: PushSubscriptionData; error?: string }> {
  if (!isPushSupported()) {
    return { success: false, error: 'Push notifications are not supported on this browser/device.' }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return { success: false, error: 'Notification permission was denied.' }
    }

    const registration = await navigator.serviceWorker.ready
    if (!registration) {
      return { success: false, error: 'Service worker is not active.' }
    }

    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey)
    let pushSub = await registration.pushManager.getSubscription()

    // If an existing subscription exists, renew it with the authoritative VAPID key
    if (pushSub) {
      try {
        await pushSub.unsubscribe()
      } catch {
        // Fallback safely if already revoked
      }
    }

    pushSub = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      applicationServerKey: applicationServerKey as any,
    })

    const rawKey = pushSub.getKey('p256dh')
    const rawAuth = pushSub.getKey('auth')

    if (!rawKey || !rawAuth) {
      return { success: false, error: 'Failed to retrieve subscription encryption keys.' }
    }

    const p256dh = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(rawKey))))
    const auth = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(rawAuth))))

    const subscriptionData: PushSubscriptionData = {
      endpoint: pushSub.endpoint,
      keys: {
        p256dh,
        auth,
      },
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    }

    return { success: true, subscription: subscriptionData }
  } catch (error) {
    console.error('[Push Client] Subscription error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown push subscription error.',
    }
  }
}

/**
 * Unsubscribes the current device from Web Push notifications.
 */
export async function unsubscribeFromPush(): Promise<{ success: boolean; endpoint?: string }> {
  if (!isPushSupported()) return { success: true }

  try {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()

    if (subscription) {
      const endpoint = subscription.endpoint
      await subscription.unsubscribe()
      return { success: true, endpoint }
    }

    return { success: true }
  } catch (error) {
    console.error('[Push Client] Unsubscribe error:', error)
    return { success: false }
  }
}
