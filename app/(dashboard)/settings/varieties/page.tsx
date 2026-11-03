import { requireAdmin } from '@/lib/auth'
import { getTranslations } from '@/lib/i18n/server'
import { getVarieties, getVarietyUsageStats } from '@/modules/varieties/queries'
import { getActiveAdminCount } from '@/modules/users/queries'
import { SettingsSubnav } from '@/components/settings-subnav'
import { VarietiesClientView } from './varieties-client-view'
import { Tag } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function VarietiesSettingsPage() {
  await requireAdmin()
  const { t } = await getTranslations()

  const [varieties, usageStats, activeAdmins] = await Promise.all([
    getVarieties(),
    getVarietyUsageStats(),
    getActiveAdminCount(),
  ])

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <SettingsSubnav activeAdminCount={activeAdmins} activeTab="varieties" />

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
          <Tag className="w-7 h-7 text-[#3F6B3A]" />
          <span>{t('varieties.title')}</span>
        </h1>
        <p className="text-sm text-[#65705F] mt-1">{t('varieties.subtitle')}</p>
      </div>

      <VarietiesClientView varieties={varieties} usageStats={usageStats} />
    </div>
  )
}

