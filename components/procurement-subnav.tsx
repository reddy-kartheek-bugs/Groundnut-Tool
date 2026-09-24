'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ShoppingBag, Truck, MapPin, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

import { useTranslation } from '@/lib/i18n/context'

interface ProcurementSubnavProps {
  active?: 'purchases' | 'trips' | 'villages' | 'farmers'
}

export function ProcurementSubnav({ active }: ProcurementSubnavProps = {}) {
  const pathname = usePathname()
  const { t } = useTranslation()

  const tabs = [
    {
      id: 'purchases',
      label: t('purchases.title'),
      href: '/purchases',
      icon: ShoppingBag,
      isActive: active ? active === 'purchases' : pathname === '/purchases',
    },
    {
      id: 'trips',
      label: t('procurement.tripsTitle'),
      href: '/purchases/trips',
      icon: Truck,
      isActive: active ? active === 'trips' : pathname.startsWith('/purchases/trips'),
    },
    {
      id: 'villages',
      label: t('purchases.villagesDirectory'),
      href: '/purchases/villages',
      icon: MapPin,
      isActive: active ? active === 'villages' : pathname.startsWith('/purchases/villages'),
    },
    {
      id: 'farmers',
      label: t('purchases.farmersDirectory'),
      href: '/purchases/farmers',
      icon: Users,
      isActive: active ? active === 'farmers' : pathname.startsWith('/purchases/farmers'),
    },
  ]

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 border-b border-[#DDD8C9] scrollbar-none">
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
          </Link>
        )
      })}
    </div>
  )
}

export default ProcurementSubnav
