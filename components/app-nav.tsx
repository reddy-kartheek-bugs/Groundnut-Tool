'use client'

import { useState, useEffect } from 'react'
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
  ChevronDown,
  ChevronUp,
  Info,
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
  const [isFooterCollapsed, setIsFooterCollapsed] = useState(false)

  // Hydrate footer collapsed state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('farmsaas_sidebar_footer_collapsed')
      if (saved === 'true') {
        window.requestAnimationFrame(() => {
          setIsFooterCollapsed(true)
        })
      }
    } catch {
      // Ignore if localStorage is unavailable
    }
  }, [])

  const toggleFooter = () => {
    setIsFooterCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('farmsaas_sidebar_footer_collapsed', String(next))
      } catch {
        // Ignore
      }
      return next
    })
  }

  const adminOnlyPaths = ['/', '/reports', '/settings']
  const visibleNavItems =
    userRole === 'DATA_ENTRY'
      ? navItems.filter((item) => !adminOnlyPaths.includes(item.href))
      : navItems

  const activeItem = visibleNavItems.find(
    (item) => pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
  )

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-900/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (Desktop Fixed Full Height, Mobile Drawer) */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-[#FFFDF7] border-r border-[#DDD8C9] flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 shadow-xs',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Sidebar Header: Brand Logo & Title (and Mobile Close Button) */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#DDD8C9] bg-[#FFFDF7] shrink-0">
          <Link
            href={userRole === 'DATA_ENTRY' ? '/purchases' : '/'}
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 rounded-xl bg-[#3F6B3A] text-white flex items-center justify-center shadow-xs group-hover:bg-[#2F562C] transition-colors">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-[#283128] text-base leading-tight block">FarmSaaS</span>
              <span className="text-[10px] text-[#C8943D] font-bold tracking-wide uppercase">Groundnut Ops</span>
            </div>
          </Link>

          {/* Close button for Mobile drawer */}
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items (Scrollable) */}
        <div className="flex-1 p-3 overflow-y-auto space-y-1">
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

        {/* Collapsible Footer in Sidebar */}
        <div className="border-t border-[#DDD8C9] bg-[#FFFDF7] p-2.5 shrink-0 transition-all">
          {isFooterCollapsed ? (
            /* Collapsed View */
            <button
              type="button"
              onClick={toggleFooter}
              className="w-full flex items-center justify-between px-2.5 py-2 text-xs text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors group"
              title="Expand reference specs"
            >
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#3F6B3A]" />
                <span className="text-[11px] font-medium text-[#283128]">Ref: 43kg / 50kg</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#65705F] group-hover:text-[#3F6B3A]">
                <ChevronUp className="w-3.5 h-3.5" />
              </div>
            </button>
          ) : (
            /* Expanded View */
            <div className="space-y-2 p-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#3F6B3A]" />
                  <span className="text-[11px] font-bold text-[#283128] uppercase tracking-wider">
                    Ref Weights
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleFooter}
                  className="p-1 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-md transition-colors"
                  title="Collapse footer"
                  aria-label="Collapse footer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-[#F7F4EA]/80 rounded-lg p-2 border border-[#DDD8C9]/60">
                <div>
                  <span className="text-[10px] text-[#65705F] block">Raw Bag</span>
                  <span className="font-bold text-[#283128]">43 KG</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#65705F] block">Processed</span>
                  <span className="font-bold text-[#283128]">50 KG</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-[#65705F] pt-0.5 px-0.5">
                <span className="font-medium text-[#3F6B3A]">FarmSaaS v1.2</span>
                <span className="text-[9px] text-[#65705F]/80">Neon PG · Active</span>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Top Header Bar for Mobile & Desktop */}
      <header className="sticky top-0 z-30 h-16 bg-[#FFFDF7]/95 backdrop-blur-xs border-b border-[#DDD8C9] md:pl-64 flex items-center justify-between px-4 sm:px-6 shadow-xs">
        {/* Mobile: Hamburger & Brand */}
        <div className="flex items-center gap-3 md:hidden">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <Link href={userRole === 'DATA_ENTRY' ? '/purchases' : '/'} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#3F6B3A] text-white flex items-center justify-center shadow-xs">
              <Store className="w-4.5 h-4.5" />
            </div>
            <div>
              <span className="font-bold text-[#283128] text-sm leading-tight block">FarmSaaS</span>
              <span className="text-[9px] text-[#C8943D] font-bold tracking-wide uppercase">Groundnut Ops</span>
            </div>
          </Link>
        </div>

        {/* Desktop: Active Module Breadcrumb / Title */}
        <div className="hidden md:flex items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#65705F]">Groundnut Ops</span>
          <span className="text-[#DDD8C9] font-medium">/</span>
          <span className="text-sm font-bold text-[#283128]">{activeItem?.name || 'Overview'}</span>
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
              className="p-2 text-[#65705F] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </form>
        </div>
      </header>
    </>
  )
}
