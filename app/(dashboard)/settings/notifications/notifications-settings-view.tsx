'use client'

import { useState, useEffect, useTransition } from 'react'
import {
  Bell,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Save,
  Send,
  Loader2,
  ShieldAlert,
} from 'lucide-react'
import { NotificationPreferences } from '@/modules/alerts/types'
import {
  updateNotificationPreferencesAction,
  savePushSubscriptionAction,
  removePushSubscriptionAction,
  getVapidPublicKeyAction,
  sendTestPushNotificationAction,
} from '@/modules/alerts/actions'
import {
  getNotificationPermission,
  subscribeToPush,
  unsubscribeFromPush,
} from '@/lib/push-client'
import { useTranslation } from '@/lib/i18n/context'
import { SettingsSubnav } from '@/components/settings-subnav'

interface NotificationSettingsViewProps {
  initialPreferences: NotificationPreferences
  activeDeviceCount: number
  userRole: string
}

export default function NotificationSettingsView({
  initialPreferences,
  activeDeviceCount,
  userRole,
}: NotificationSettingsViewProps) {
  const { t } = useTranslation()
  const [preferences, setPreferences] = useState<NotificationPreferences>(initialPreferences)
  const [permissionState, setPermissionState] = useState<NotificationPermission | 'unsupported'>('unsupported')
  const [isSaving, startSaveTransition] = useTransition()
  const [isPushWorking, startPushTransition] = useTransition()
  const [isTesting, startTestTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [deviceCount, setDeviceCount] = useState(activeDeviceCount)

  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      setPermissionState(getNotificationPermission())
    })
    return () => cancelAnimationFrame(handle)
  }, [])

  const handleRegisterDevice = () => {
    startPushTransition(async () => {
      setMessage(null)
      try {
        const { publicKey } = await getVapidPublicKeyAction()
        const result = await subscribeToPush(publicKey)

        if (result.success && result.subscription) {
          await savePushSubscriptionAction(result.subscription)
          setPermissionState('granted')
          setDeviceCount((prev) => Math.max(1, prev + 1))
          setMessage({ type: 'success', text: 'This device is now successfully registered for push notifications!' })
        } else {
          setPermissionState(getNotificationPermission())
          setMessage({
            type: 'error',
            text: result.error || 'Failed to register push subscription for this device.',
          })
        }
      } catch (err) {
        setMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Subscription error occurred.',
        })
      }
    })
  }

  const handleTogglePush = () => {
    if (permissionState === 'granted' && deviceCount > 0) {
      startPushTransition(async () => {
        setMessage(null)
        // Unsubscribe device
        const unreg = await unsubscribeFromPush()
        if (unreg.endpoint) {
          await removePushSubscriptionAction(unreg.endpoint)
          setDeviceCount((prev) => Math.max(0, prev - 1))
        }
        setPermissionState(getNotificationPermission())
        setMessage({ type: 'success', text: 'Push notifications disabled for this device.' })
      })
    } else {
      handleRegisterDevice()
    }
  }

  const handleSendTestPush = () => {
    startTestTransition(async () => {
      setMessage(null)
      const res = await sendTestPushNotificationAction()
      if (res.success && res.sent > 0) {
        setMessage({
          type: 'success',
          text: `Test notification sent successfully to ${res.sent} registered device(s)!`,
        })
      } else if (res.attempted === 0) {
        setMessage({
          type: 'error',
          text: 'No registered devices found in database. Click "Register this device" to link your device first.',
        })
      } else {
        setMessage({
          type: 'error',
          text: `Failed to deliver test notification (${res.failed} device(s) failed).`,
        })
      }
    })
  }

  const handleSavePreferences = () => {
    startSaveTransition(async () => {
      setMessage(null)
      const res = await updateNotificationPreferencesAction(preferences)
      if (res.success) {
        setMessage({
          type: 'success',
          text: t('alerts.settings.preferencesSaved'),
        })
        setTimeout(() => setMessage(null), 4000)
      } else {
        setMessage({
          type: 'error',
          text: 'Failed to update preferences.',
        })
      }
    })
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <SettingsSubnav />

      {/* 1. Header */}
      <div className="bg-[#FFFDF7] p-5 rounded-2xl border border-[#DDD8C9] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#283128]">{t('alerts.settings.title')}</h1>
            <p className="text-xs text-[#65705F]">{t('alerts.settings.subtitle')}</p>
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* 2. Device Push Notification Section */}
      <div className="bg-[#FFFDF7] p-6 rounded-2xl border border-[#DDD8C9] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DDD8C9] pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-[#F7F4EA] text-[#C8943D] rounded-xl shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#283128]">
                {t('alerts.settings.pushSectionTitle')}
              </h2>
              <p className="text-xs text-[#65705F]">
                {t('alerts.settings.pushSectionDesc')}
              </p>
            </div>
          </div>

          {/* Status Badge */}
          <div className="self-start sm:self-center">
            {permissionState === 'granted' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Active
              </span>
            )}
            {permissionState === 'denied' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
                <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                Denied
              </span>
            )}
            {permissionState === 'default' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Not Enabled
              </span>
            )}
            {permissionState === 'unsupported' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-stone-100 text-stone-700 border border-stone-200">
                Unsupported
              </span>
            )}
          </div>
        </div>

        {/* Status explanation */}
        <div className="text-xs text-[#65705F] bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
          {permissionState === 'granted' && t('alerts.settings.permissionGranted')}
          {permissionState === 'denied' && t('alerts.settings.permissionDenied')}
          {permissionState === 'default' && t('alerts.settings.permissionDefault')}
          {permissionState === 'unsupported' && t('alerts.settings.permissionUnsupported')}
          <div className="mt-1 font-semibold text-[#283128]">
            {t('alerts.settings.deviceCount', { count: deviceCount })}
          </div>
        </div>

        {/* Push Actions */}
        <div className="flex items-center gap-3 pt-2 flex-wrap">
          {permissionState !== 'unsupported' && (
            <button
              type="button"
              onClick={handleTogglePush}
              disabled={isPushWorking}
              className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
                permissionState === 'granted' && deviceCount > 0
                  ? 'bg-stone-200 text-stone-800 hover:bg-stone-300'
                  : 'bg-[#3F6B3A] text-white hover:bg-[#2F562C]'
              }`}
            >
              {isPushWorking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {permissionState === 'granted' && deviceCount > 0
                  ? t('alerts.settings.disablePush')
                  : t('alerts.settings.enablePush')}
              </span>
            </button>
          )}

          {permissionState === 'granted' && (
            <>
              <button
                type="button"
                onClick={handleRegisterDevice}
                disabled={isPushWorking}
                className="px-4 py-2 text-xs font-bold text-[#3F6B3A] bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 rounded-xl flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                title="Registers or refreshes the push notification subscription for this device"
              >
                {isPushWorking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Smartphone className="w-3.5 h-3.5" />}
                <span>Sync This Device</span>
              </button>

              <button
                type="button"
                onClick={handleSendTestPush}
                disabled={isTesting}
                className="px-4 py-2 text-xs font-bold text-[#3F6B3A] bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 rounded-xl flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{t('alerts.settings.sendTest')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 3. Category Preferences */}
      <div className="bg-[#FFFDF7] p-6 rounded-2xl border border-[#DDD8C9] shadow-xs space-y-4">
        <div className="border-b border-[#DDD8C9] pb-3">
          <h2 className="text-sm font-bold text-[#283128]">
            {t('alerts.settings.categoriesTitle')}
          </h2>
          <p className="text-xs text-[#65705F]">
            {t('alerts.settings.categoriesDesc')}
          </p>
        </div>

        <div className="space-y-3 divide-y divide-[#DDD8C9]/60">
          {/* Payment Alerts (ADMIN only) */}
          {userRole === 'ADMIN' && (
            <div className="pt-3 first:pt-0 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#283128]">
                  {t('alerts.settings.paymentsEnabled')}
                </p>
                <p className="text-[11px] text-[#65705F]">
                  {t('alerts.settings.paymentsEnabledDesc')}
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.paymentsEnabled}
                onChange={(e) =>
                  setPreferences({ ...preferences, paymentsEnabled: e.target.checked })
                }
                className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A] cursor-pointer"
              />
            </div>
          )}

          {/* Task Alerts */}
          <div className="pt-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#283128]">
                {t('alerts.settings.tasksEnabled')}
              </p>
              <p className="text-[11px] text-[#65705F]">
                {t('alerts.settings.tasksEnabledDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.tasksEnabled}
              onChange={(e) =>
                setPreferences({ ...preferences, tasksEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A] cursor-pointer"
            />
          </div>

          {/* Stock Alerts */}
          <div className="pt-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#283128]">
                {t('alerts.settings.stockEnabled')}
              </p>
              <p className="text-[11px] text-[#65705F]">
                {t('alerts.settings.stockEnabledDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.stockEnabled}
              onChange={(e) =>
                setPreferences({ ...preferences, stockEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A] cursor-pointer"
            />
          </div>

          {/* Processing Alerts */}
          <div className="pt-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#283128]">
                {t('alerts.settings.processingEnabled')}
              </p>
              <p className="text-[11px] text-[#65705F]">
                {t('alerts.settings.processingEnabledDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.processingEnabled}
              onChange={(e) =>
                setPreferences({ ...preferences, processingEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A] cursor-pointer"
            />
          </div>

          {/* Business Intelligence Alerts */}
          <div className="pt-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#283128]">
                {t('alerts.settings.businessEnabled')}
              </p>
              <p className="text-[11px] text-[#65705F]">
                {t('alerts.settings.businessEnabledDesc')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.businessEnabled}
              onChange={(e) =>
                setPreferences({ ...preferences, businessEnabled: e.target.checked })
              }
              className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A] cursor-pointer"
            />
          </div>
        </div>

        {/* Save Preferences Button */}
        <div className="pt-4 border-t border-[#DDD8C9] flex justify-end">
          <button
            type="button"
            onClick={handleSavePreferences}
            disabled={isSaving}
            className="px-5 py-2.5 text-xs font-bold text-white bg-[#3F6B3A] hover:bg-[#2F562C] rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{t('alerts.settings.savePreferences')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
