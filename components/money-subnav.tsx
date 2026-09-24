'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowUpRight,
  ArrowDownLeft,
  CalendarClock,
  Receipt,
} from 'lucide-react'
import { cn } from '@/lib/utils'

import { useTranslation } from '@/lib/i18n/context'

interface MoneySubnavProps {
  toPayDue?: number
  toReceiveDue?: number
  followUpsCount?: number
}

export function MoneySubnav({
  toPayDue,
  toReceiveDue,
  followUpsCount,
}: MoneySubnavProps) {
  const pathname = usePathname()
  const { t } = useTranslation()

  const navLinks = [
    {
      name: t('money.toPayTab'),
      href: '/money',
      icon: ArrowUpRight,
      active: pathname === '/money',
      badge: toPayDue !== undefined && toPayDue > 0 ? `₹${toPayDue.toLocaleString('en-IN')}` : undefined,
      badgeColor: 'text-[#B94A4A] bg-[#B94A4A]/10',
    },
    {
      name: t('money.toReceiveTab'),
      href: '/sales/receivables',
      icon: ArrowDownLeft,
      active: pathname.startsWith('/sales/receivables') || pathname.startsWith('/money/to-receive'),
      badge: toReceiveDue !== undefined && toReceiveDue > 0 ? `₹${toReceiveDue.toLocaleString('en-IN')}` : undefined,
      badgeColor: 'text-[#3F6B3A] bg-[#3F6B3A]/10',
    },
    {
      name: t('money.followUpsTab'),
      href: '/money/follow-ups',
      icon: CalendarClock,
      active: pathname.startsWith('/money/follow-ups'),
      badge: followUpsCount !== undefined && followUpsCount > 0 ? `${followUpsCount} active` : undefined,
      badgeColor: 'text-[#C8943D] bg-[#C8943D]/10 font-bold',
    },
    {
      name: t('money.operatingExpensesTab'),
      href: '/expenses',
      icon: Receipt,
      active: pathname.startsWith('/expenses'),
    },
  ]

  return (
    <div className="flex items-center gap-1.5 p-1 bg-[#F7F4EA] border border-[#DDD8C9] rounded-2xl overflow-x-auto text-xs font-bold shadow-2xs">
      {navLinks.map((item) => {
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-2 px-3.5 py-2 rounded-xl whitespace-nowrap transition-all duration-150',
              item.active
                ? 'bg-white text-[#283128] shadow-xs border border-[#DDD8C9]/70'
                : 'text-[#65705F] hover:text-[#283128] hover:bg-white/60'
            )}
          >
            <Icon
              className={cn(
                'w-4 h-4',
                item.active ? 'text-[#3F6B3A]' : 'text-[#65705F]'
              )}
            />
            <span>{item.name}</span>
            {item.badge && (
              <span
                className={cn(
                  'ml-1 px-2 py-0.5 rounded-md text-[11px] font-semibold',
                  item.badgeColor
                )}
              >
                {item.badge}
              </span>
            )}
          </Link>
        )
      })}
    </div>
  )
}
