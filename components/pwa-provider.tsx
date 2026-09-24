'use client'

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useSyncExternalStore,
} from 'react'
import { WifiOff, Wifi, Download, X, Share } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

interface PWAContextType {
  isOffline: boolean
  isInstallable: boolean
  isInstalled: boolean
  isIOS: boolean
  promptInstall: () => Promise<void>
}

const PWAContext = createContext<PWAContextType>({
  isOffline: false,
  isInstallable: false,
  isInstalled: false,
  isIOS: false,
  promptInstall: async () => {},
})

export const usePWA = () => useContext(PWAContext)

// 1. External store for online / offline status
function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

function getOnlineSnapshot() {
  return navigator.onLine
}

function getServerOnlineSnapshot() {
  return true
}

// 2. External store for standalone / installed status
function subscribeStandalone(callback: () => void) {
  const mql = window.matchMedia('(display-mode: standalone)')
  mql.addEventListener('change', callback)
  window.addEventListener('appinstalled', callback)
  return () => {
    mql.removeEventListener('change', callback)
    window.removeEventListener('appinstalled', callback)
  }
}

function getStandaloneSnapshot() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in window.navigator &&
      (window.navigator as unknown as { standalone: boolean }).standalone === true) ||
    localStorage.getItem('farmsaas_pwa_installed') === 'true'
  )
}

function getServerStandaloneSnapshot() {
  return false
}

// 3. External store for banner dismissal state
let dismissedListeners: Array<() => void> = []

function subscribeDismissed(callback: () => void) {
  dismissedListeners.push(callback)
  window.addEventListener('storage', callback)
  return () => {
    dismissedListeners = dismissedListeners.filter((l) => l !== callback)
    window.removeEventListener('storage', callback)
  }
}

function notifyDismissedListeners() {
  dismissedListeners.forEach((listener) => listener())
}

function getDismissedSnapshot() {
  if (typeof window === 'undefined') return true
  return localStorage.getItem('farmsaas_pwa_prompt_dismissed') === 'true'
}

function getServerDismissedSnapshot() {
  return true
}

// 4. External store for iOS detection
function subscribeIOS(callback: () => void) {
  window.addEventListener('appinstalled', callback)
  return () => window.removeEventListener('appinstalled', callback)
}

function getIOSSnapshot() {
  if (typeof window === 'undefined') return false
  const userAgent = window.navigator.userAgent.toLowerCase()
  const isApple = /iphone|ipad|ipod/.test(userAgent)
  const isSafari =
    /safari/.test(userAgent) && !/chrome|crios|crmo|firefox|fxios/.test(userAgent)
  return isApple && isSafari && !getStandaloneSnapshot()
}

function getServerIOSSnapshot() {
  return false
}

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()

  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  )
  const isOffline = !isOnline

  const isInstalled = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getServerStandaloneSnapshot
  )

  const bannerDismissed = useSyncExternalStore(
    subscribeDismissed,
    getDismissedSnapshot,
    getServerDismissedSnapshot
  )

  const isIOS = useSyncExternalStore(
    subscribeIOS,
    getIOSSnapshot,
    getServerIOSSnapshot
  )

  const [showReconnected, setShowReconnected] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  // Service worker registration & beforeinstallprompt event handling
  useEffect(() => {
    if (typeof window === 'undefined') return

    // Online flash notification
    const handleOnline = () => {
      setShowReconnected(true)
      const timer = setTimeout(() => setShowReconnected(false), 4000)
      return () => clearTimeout(timer)
    }

    window.addEventListener('online', handleOnline)

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          registration.onupdatefound = () => {
            const installingWorker = registration.installing
            if (installingWorker) {
              installingWorker.onstatechange = () => {
                if (
                  installingWorker.state === 'installed' &&
                  navigator.serviceWorker.controller
                ) {
                  // New version available
                }
              }
            }
          }
        })
        .catch(() => {
          // Ignore registration errors in unsupported/restricted environments
        })
    }

    // Capture install prompt event (Chromium, Android)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setDeferredPrompt(null)
      try {
        localStorage.setItem('farmsaas_pwa_installed', 'true')
      } catch {
        // Ignore
      }
      notifyDismissedListeners()
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const choice = await deferredPrompt.userChoice
        if (choice.outcome === 'accepted') {
          try {
            localStorage.setItem('farmsaas_pwa_installed', 'true')
          } catch {
            // Ignore
          }
        }
        setDeferredPrompt(null)
      } catch {
        // Fallback gracefully
      }
    } else if (isIOS) {
      setShowIOSGuide(true)
    }
  }, [deferredPrompt, isIOS])

  const dismissBanner = () => {
    try {
      localStorage.setItem('farmsaas_pwa_prompt_dismissed', 'true')
    } catch {
      // Ignore
    }
    notifyDismissedListeners()
  }

  const isInstallable = !isInstalled && (deferredPrompt !== null || isIOS)

  return (
    <PWAContext.Provider
      value={{
        isOffline,
        isInstallable,
        isInstalled,
        isIOS,
        promptInstall,
      }}
    >
      {/* 1. Offline Indicator Banner */}
      {isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 w-full bg-[#FFFDF7] border-b-2 border-[#8A5A32] shadow-sm px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm text-[#8A5A32] animate-in fade-in duration-200"
        >
          <div className="flex items-center gap-2.5 font-medium max-w-4xl mx-auto">
            <span className="p-1 rounded-full bg-[#8A5A32]/10 shrink-0">
              <WifiOff className="w-4 h-4 text-[#8A5A32]" />
            </span>
            <span>{t('common.offlineMessage')}</span>
          </div>
        </div>
      )}

      {/* 2. Reconnected Flash Toast */}
      {showReconnected && !isOffline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 w-full bg-[#3F6B3A] text-white shadow-sm px-4 py-2 flex items-center justify-center text-xs sm:text-sm font-semibold animate-in fade-in slide-in-from-top-2 duration-300"
        >
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4" />
            <span>{t('common.onlineMessage')}</span>
          </div>
        </div>
      )}

      {/* 3. Non-intrusive Install FarmSaaS Prompt (shown if installable and not dismissed) */}
      {isInstallable && !bannerDismissed && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-96 z-40 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-lg flex flex-col gap-3 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#3F6B3A] text-white flex items-center justify-center shadow-xs shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#283128] leading-tight">
                  {t('common.installApp')}
                </h4>
                <p className="text-xs text-[#65705F] mt-0.5 leading-snug">
                  {t('common.installPromptDesc')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              className="text-[#65705F] hover:text-[#283128] p-1 rounded-lg transition-colors cursor-pointer"
              aria-label={t('common.dismiss')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={dismissBanner}
              className="px-3 py-1.5 text-xs font-semibold text-[#65705F] hover:text-[#283128] rounded-lg transition-colors cursor-pointer"
            >
              {t('common.dismiss')}
            </button>
            <button
              type="button"
              onClick={promptInstall}
              className="px-4 py-1.5 text-xs font-bold bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-lg shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('common.installNow')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. iOS Install Helper Modal */}
      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 max-w-sm w-full shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#3F6B3A] text-white flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-[#283128]">{t('common.installApp')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#65705F] leading-relaxed">
              {t('common.iosInstallGuide')}
            </p>

            <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3 text-xs text-[#283128] flex items-center gap-3">
              <Share className="w-5 h-5 text-[#3F6B3A] shrink-0" />
              <span>Tap the <strong>Share</strong> button in Safari toolbar, then choose <strong>Add to Home Screen</strong>.</span>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}

      {children}
    </PWAContext.Provider>
  )
}
