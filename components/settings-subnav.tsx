'use client'

import { usePathname } from 'next/navigation'
import { Scale, Bell, Users, TrendingUp, Tag } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { Subnav, type SubnavItem } from '@/components/subnav'

interface SettingsSubnavProps {
  activeAdminCount?: number
  activeTab?: 'weights' | 'prices' | 'notifications' | 'users' | 'varieties'
}

export function SettingsSubnav({ activeAdminCount, activeTab }: SettingsSubnavProps = {}) {
  const pathname = usePathname()
  const { t } = useTranslation()

  const tabs: SubnavItem[] = [
    {
      id: 'weights',
      label: t('settings.refWeightsTitle'),
      href: '/settings',
      icon: Scale,
      isActive: activeTab ? activeTab === 'weights' : pathname === '/settings',
    },
    {
      id: 'varieties',
      label: t('varieties.title'),
      href: '/settings/varieties',
      icon: Tag,
      isActive: activeTab ? activeTab === 'varieties' : pathname.startsWith('/settings/varieties'),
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
      badgeColor: 'px-1.5 py-0.5 rounded-full text-[10px] bg-[#3F6B3A]/10 text-[#3F6B3A] font-bold',
    },
  ]

  return <Subnav items={tabs} />
}

export default SettingsSubnav
