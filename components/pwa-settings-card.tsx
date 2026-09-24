'use client'

import React from 'react'
import { Smartphone, Download, Wifi, WifiOff, CheckCircle2, ShieldCheck, Share2 } from 'lucide-react'
import { usePWA } from '@/components/pwa-provider'
import { useTranslation } from '@/lib/i18n/context'

export default function PWASettingsCard() {
  const { isOffline, isInstallable, isInstalled, isIOS, promptInstall } = usePWA()
  const { t } = useTranslation()

  return (
    <div className="p-5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-[#283128] block">
                {t('common.installApp')}
              </span>
              {isInstalled ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3F6B3A]/15 text-[#3F6B3A] text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  {t('common.installed')}
                </span>
              ) : isOffline ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#8A5A32]/15 text-[#8A5A32] text-[10px] font-bold">
                  <WifiOff className="w-3 h-3" />
                  Offline
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3F6B3A]/10 text-[#3F6B3A] text-[10px] font-bold">
                  <Wifi className="w-3 h-3" />
                  Online
                </span>
              )}
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('common.installPromptDesc')}
            </p>
          </div>
        </div>

        {isInstallable && (
          <button
            type="button"
            onClick={promptInstall}
            className="self-start sm:self-auto px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{t('common.installNow')}</span>
          </button>
        )}
      </div>

      {isIOS && !isInstalled && (
        <div className="p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs text-[#283128] space-y-1.5">
          <div className="font-bold text-[#3F6B3A] flex items-center gap-1.5">
            <Share2 className="w-4 h-4" />
            <span>iOS Installation Guide</span>
          </div>
          <p className="text-[#65705F]">
            {t('common.iosInstallGuide')}
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px] text-[#65705F]">
        <ShieldCheck className="w-4 h-4 text-[#3F6B3A] shrink-0" />
        <span>
          Server-Authoritative: Financial records, purchases, sales, and stock are always safely stored in the cloud database.
        </span>
      </div>
    </div>
  )
}
