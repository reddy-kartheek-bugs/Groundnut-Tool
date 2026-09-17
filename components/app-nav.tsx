'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Warehouse,
  Cog,
  Tag,
  IndianRupee,
  HardHat,
  CalendarCheck,
  BarChart3,
  LogOut,
  Menu,
  X,
  Store,
  Settings,
  Receipt,
} from 'lucide-react'
import { logoutAction } from '@/modules/auth/actions'
import { cn } from '@/lib/utils'

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Contacts', href: '/contacts', icon: Users },
  { name: 'Purchases', href: '/purchases', icon: ShoppingBag },
  { name: 'Stock', href: '/stock', icon: Warehouse },
  { name: 'Processing', href: '/processing', icon: Cog },
  { name: 'Sales', href: '/sales', icon: Tag },
  { name: 'Money', href: '/money', icon: IndianRupee },
  { name: 'Workers', href: '/workers', icon: HardHat },
  { name: 'Expenses', href: '/expenses', icon: Receipt },
  { name: 'Tasks', href: '/tasks', icon: CalendarCheck },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Settings', href: '/settings', icon: Settings },
]

export default function AppNav({
  userName,
  userRole = 'ADMIN',
}: {
  userName: string
  userRole?: 'ADMIN' | 'DATA_ENTRY'
}) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const adminOnlyPaths = ['/', '/reports', '/settings']
  const visibleNavItems =
    userRole === 'DATA_ENTRY'
      ? navItems.filter((item) => !adminOnlyPaths.includes(item.href))
      : navItems

  return (
    <>
      {/* Top Header Bar for Mobile & Desktop */}
      <header className="sticky top-0 z-40 bg-[#FFFDF7] border-b border-[#DDD8C9] px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <Link href={userRole === 'DATA_ENTRY' ? '/purchases' : '/'} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#3F6B3A] text-white flex items-center justify-center shadow-xs">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-[#283128] text-base leading-tight block">Groundnut SaaS</span>
              <span className="text-[10px] text-[#C8943D] font-bold tracking-wide uppercase">V1 Procurement</span>
            </div>
          </Link>
        </div>

        {/* User profile & Logout */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-xs font-bold text-[#283128]">{userName}</p>
            <p className="text-[10px] text-[#65705F]">
              {userRole === 'ADMIN' ? 'Owner / Admin' : 'Data Entry Operator'}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="p-2 text-[#65705F] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </form>
        </div>
      </header>

      {/* Mobile Slide-out Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/30 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation (Desktop Fixed, Mobile Drawer) */}
      <aside
        className={cn(
          'fixed top-14 bottom-0 left-0 z-40 w-64 bg-[#FFFDF7] border-r border-[#DDD8C9] flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 shadow-xs',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <div className="p-3 overflow-y-auto space-y-1">
          <p className="px-3 py-2 text-[10px] font-bold text-[#65705F] uppercase tracking-wider">
            Domain Modules
          </p>
          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all',
                  isActive
                    ? 'bg-[#3F6B3A] text-white shadow-xs'
                    : 'text-[#283128] hover:bg-[#F7F4EA] hover:text-[#3F6B3A]'
                )}
              >
                <Icon className={cn('w-5 h-5', isActive ? 'text-white' : 'text-[#65705F]')} />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>

        {/* Footer info in sidebar */}
        <div className="p-4 border-t border-[#DDD8C9] text-xs text-[#65705F] text-center">
          <p className="font-bold text-[#283128]">Groundnut SaaS V1</p>
          <p className="text-[10px] text-[#65705F] mt-0.5">Ref: 43kg Raw · 50kg Processed</p>
        </div>
      </aside>
    </>
  )
}
