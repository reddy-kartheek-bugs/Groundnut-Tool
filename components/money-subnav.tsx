'use client'

import { usePathname } from 'next/navigation'
import {
  ArrowUpRight,
  ArrowDownLeft,
  CalendarClock,
  Receipt,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { Subnav, type SubnavItem } from '@/components/subnav'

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

  const navLinks: SubnavItem[] = [
    {
      id: 'toPay',
      label: t('money.toPayTab'),
      href: '/money',
      icon: ArrowUpRight,
      isActive: pathname === '/money',
      badge: toPayDue !== undefined && toPayDue > 0 ? `₹${toPayDue.toLocaleString('en-IN')}` : undefined,
      badgeColor: 'text-[#B94A4A] bg-[#B94A4A]/10 border border-[#B94A4A]/20',
    },
    {
      id: 'toReceive',
      label: t('money.toReceiveTab'),
      href: '/sales/receivables',
      icon: ArrowDownLeft,
      isActive: pathname.startsWith('/sales/receivables') || pathname.startsWith('/money/to-receive'),
      badge: toReceiveDue !== undefined && toReceiveDue > 0 ? `₹${toReceiveDue.toLocaleString('en-IN')}` : undefined,
      badgeColor: 'text-[#3F6B3A] bg-[#3F6B3A]/10 border border-[#3F6B3A]/20',
    },
    {
      id: 'followUps',
      label: t('money.followUpsTab'),
      href: '/money/follow-ups',
      icon: CalendarClock,
      isActive: pathname.startsWith('/money/follow-ups'),
      badge: followUpsCount !== undefined && followUpsCount > 0 ? `${followUpsCount} active` : undefined,
      badgeColor: 'text-[#C8943D] bg-[#C8943D]/10 border border-[#C8943D]/20 font-bold',
    },
    {
      id: 'expenses',
      label: t('money.operatingExpensesTab'),
      href: '/expenses',
      icon: Receipt,
      isActive: pathname.startsWith('/expenses'),
    },
  ]

  return <Subnav items={navLinks} />
}

export default MoneySubnav
