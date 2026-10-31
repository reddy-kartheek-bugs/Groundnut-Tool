'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Scale, Bell, Users, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n/context'

interface SettingsSubnavProps {
  activeAdminCount?: number
  activeTab?: 'weights' | 'prices' | 'notifications' | 'users'
}

export function SettingsSubnav({ activeAdminCount, activeTab }: SettingsSubnavProps = {}) {
  const pathname = usePathname()
  const { t } = useTranslation()

  const tabs = [
    {
      id: 'weights',
      label: t('settings.refWeightsTitle'),
      href: '/settings',
      icon: Scale,
      isActive: activeTab ? activeTab === 'weights' : pathname === '/settings',
    },
    {
      id: 'prices',
      label: t('settings.marketPricesNav'),
      href: '/settings/market-prices',
      icon: TrendingUp,
      isActive: activeTab ? activeTab === 'prices' : pathname.startsWith('/settings/market-prices'),
    },
    {
      id: 'notifications',
      label: t('alerts.settings.title'),
      href: '/settings/notifications',
      icon: Bell,
      isActive: activeTab ? activeTab === 'notifications' : pathname.startsWith('/settings/notifications'),
    },
    {
      id: 'users',
      label: t('settings.userManagementTitle'),
      href: '/settings/users',
      icon: Users,
      isActive: activeTab ? activeTab === 'users' : pathname.startsWith('/settings/users'),
      badge:
        activeAdminCount !== undefined && activeAdminCount > 0
          ? `${activeAdminCount} ${t('common.statusActive').toLowerCase()}`
          : undefined,
    },
  ]

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 border-b border-[#DDD8C9] scrollbar-none flex-wrap">
      {tabs.map((tab) => {
        const Icon = tab.icon
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer',
              tab.isActive
                ? 'bg-[#FFFDF7] text-[#3F6B3A] border border-[#DDD8C9] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128] hover:bg-[#FFFDF7] border border-transparent hover:border-[#DDD8C9]'
            )}
          >
            <Icon className={cn('w-4 h-4', tab.isActive ? 'text-[#3F6B3A]' : 'text-[#65705F]')} />
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#3F6B3A]/10 text-[#3F6B3A] font-bold">
                {tab.badge}
              </span>
            )}
          </Link>
        )
      })}
    </div>
  )
}

export default SettingsSubnav

