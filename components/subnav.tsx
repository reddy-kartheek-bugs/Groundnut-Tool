'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SubnavItem {
  id: string
  label: string
  href: string
  icon: LucideIcon
  isActive?: boolean
  badge?: string | number | null
  badgeColor?: string
  exact?: boolean
}

export interface SubnavProps {
  items: SubnavItem[]
  className?: string
}

export function Subnav({ items, className }: SubnavProps) {
  const pathname = usePathname()

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-2 border-b border-[#DDD8C9] scrollbar-none',
        className
      )}
    >
      {items.map((tab) => {
        const Icon = tab.icon
        const isActive =
          tab.isActive !== undefined
            ? tab.isActive
            : tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(tab.href + '/')

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer',
              isActive
                ? 'bg-[#FFFDF7] text-[#3F6B3A] border border-[#DDD8C9] shadow-xs'
                : 'text-[#65705F] hover:text-[#283128] hover:bg-[#FFFDF7] border border-transparent hover:border-[#DDD8C9]'
            )}
          >
            <Icon className={cn('w-4 h-4', isActive ? 'text-[#3F6B3A]' : 'text-[#65705F]')} />
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span
                className={cn(
                  'px-2 py-0.5 rounded-md text-[11px] font-semibold',
                  tab.badgeColor || 'bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]'
                )}
              >
                {tab.badge}
              </span>
            )}
          </Link>
        )
      })}
    </div>
  )
}

export default Subnav

