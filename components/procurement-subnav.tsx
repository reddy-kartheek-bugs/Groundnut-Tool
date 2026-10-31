'use client'

import { usePathname } from 'next/navigation'
import { ShoppingBag, Truck, MapPin, Users } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { Subnav, type SubnavItem } from '@/components/subnav'

interface ProcurementSubnavProps {
  active?: 'purchases' | 'trips' | 'villages' | 'farmers'
}

export function ProcurementSubnav({ active }: ProcurementSubnavProps = {}) {
  const pathname = usePathname()
  const { t } = useTranslation()

  const tabs: SubnavItem[] = [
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

  return <Subnav items={tabs} />
}

export default ProcurementSubnav
