import Link from 'next/link'
import { Settings, Scale, Users, ChevronRight, ShieldCheck, Languages, Bell, QrCode, TrendingUp, Tag } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getReferenceBagWeights, getTenantUpiSettings } from '@/modules/settings/queries'
import { getActiveAdminCount } from '@/modules/users/queries'
import { ReferenceWeightsForm } from './reference-weights-form'
import { UpiSettingsForm } from '@/components/settings/upi-settings-form'
import { SettingsSubnav } from '@/components/settings-subnav'
import { getTranslations } from '@/lib/i18n/server'
import LanguageSwitcher from '@/components/language-switcher'
import PWASettingsCard from '@/components/pwa-settings-card'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  await requireAdmin()
  const { t } = await getTranslations()
  const [{ rawBagWeightKg, processedBagWeightKg }, upiSettings, activeAdmins] = await Promise.all([
    getReferenceBagWeights(),
    getTenantUpiSettings(),
    getActiveAdminCount(),
  ])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <SettingsSubnav activeAdminCount={activeAdmins} />

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-[#3F6B3A]" />
          <span>{t('settings.title')}</span>
        </h1>
        <p className="text-sm text-[#65705F] mt-1">{t('settings.subtitle')}</p>
      </div>

      {/* Language Preference Card */}
      <div className="p-5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-sm text-[#283128] block">
              {t('settings.languageTitle')}
            </span>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('settings.languageSubtitle')}
            </p>
          </div>
        </div>
        <div>
          <LanguageSwitcher variant="dropdown" showIcon={true} />
        </div>
      </div>

      {/* Progressive Web App (PWA) Installation & Status Card */}
      <PWASettingsCard />

      {/* Quick Navigation Card to User Management */}
      <Link
        href="/settings/users"
        className="block p-5 bg-[#FFFDF7] hover:bg-[#FAF7EE] border border-[#DDD8C9] hover:border-[#3F6B3A] rounded-2xl shadow-xs transition-all group cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center group-hover:bg-[#3F6B3A] group-hover:text-white transition-colors">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#283128] group-hover:text-[#3F6B3A] transition-colors">
                  {t('settings.userManagementTitle')}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#3F6B3A]/10 text-[#3F6B3A] text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Admin Only</span>
                </span>
              </div>
              <p className="text-xs text-[#65705F] mt-0.5">
                {t('settings.userManagementSubtitle')}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#65705F] group-hover:text-[#3F6B3A] group-hover:translate-x-0.5 transition-all" />
        </div>
      </Link>

      {/* Quick Navigation Card to Notification Settings */}
      <Link
        href="/settings/notifications"
        className="block p-5 bg-[#FFFDF7] hover:bg-[#FAF7EE] border border-[#DDD8C9] hover:border-[#3F6B3A] rounded-2xl shadow-xs transition-all group cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center group-hover:bg-[#3F6B3A] group-hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#283128] group-hover:text-[#3F6B3A] transition-colors">
                  {t('alerts.settings.title')}
                </span>
              </div>
              <p className="text-xs text-[#65705F] mt-0.5">
                {t('alerts.settings.subtitle')}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#65705F] group-hover:text-[#3F6B3A] group-hover:translate-x-0.5 transition-all" />
        </div>
      </Link>

      {/* Quick Navigation Card to Groundnut Varieties */}
      <Link
        href="/settings/varieties"
        className="block p-5 bg-[#FFFDF7] hover:bg-[#FAF7EE] border border-[#DDD8C9] hover:border-[#3F6B3A] rounded-2xl shadow-xs transition-all group cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center group-hover:bg-[#3F6B3A] group-hover:text-white transition-colors">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#283128] group-hover:text-[#3F6B3A] transition-colors">
                  {t('varieties.title')}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#3F6B3A]/10 text-[#3F6B3A] text-[10px] font-bold">
                  Catalog
                </span>
              </div>
              <p className="text-xs text-[#65705F] mt-0.5">
                {t('varieties.subtitle')}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#65705F] group-hover:text-[#3F6B3A] group-hover:translate-x-0.5 transition-all" />
        </div>
      </Link>

      {/* Quick Navigation Card to Market Prices Benchmarks */}
      <Link
        href="/settings/market-prices"
        className="block p-5 bg-[#FFFDF7] hover:bg-[#FAF7EE] border border-[#DDD8C9] hover:border-[#3F6B3A] rounded-2xl shadow-xs transition-all group cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC] flex items-center justify-center group-hover:bg-[#C8943D] group-hover:text-white transition-colors">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#283128] group-hover:text-[#3F6B3A] transition-colors">
                  {t('settings.marketPricesNav')}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC] text-[10px] font-bold">
                  Valuation
                </span>
              </div>
              <p className="text-xs text-[#65705F] mt-0.5">
                {t('settings.marketPricesSubtitle')}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#65705F] group-hover:text-[#3F6B3A] group-hover:translate-x-0.5 transition-all" />
        </div>
      </Link>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
        <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9] flex items-center gap-2">
          <Scale className="w-4 h-4 text-[#3F6B3A]" />
          <span>{t('settings.refWeightsTitle')}</span>
        </h2>

        <ReferenceWeightsForm
          initialRawWeight={rawBagWeightKg}
          initialProcessedWeight={processedBagWeightKg}
        />

        <p className="text-xs text-[#65705F] italic pt-2 border-t border-[#DDD8C9]/60">
          Note: Actual physical kilograms are always the authoritative source of truth. Equivalent bag settlement weights configure the bag division factors (<code className="text-[#3F6B3A] font-bold">weight ÷ reference kg</code>) for procurement and sales accounting.
        </p>
      </div>

      {/* UPI & Instant Payment QR Settings Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
        <div className="pb-3 border-b border-[#DDD8C9] flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('settings.upiTitle')}</span>
          </h2>
          <span className="text-[11px] font-bold text-[#3F6B3A] bg-[#3F6B3A]/10 px-2.5 py-0.5 rounded-full">
            0% Gateway Fees
          </span>
        </div>

        <p className="text-xs text-[#65705F]">
          {t('settings.upiSubtitle')}
        </p>

        <UpiSettingsForm
          initialUpiId={upiSettings.upiId}
          initialPayeeName={upiSettings.upiPayeeName}
        />
      </div>
    </div>
  )
}
