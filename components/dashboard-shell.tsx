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
  PanelLeftClose,
  PanelLeftOpen,
  ChevronLeft,
  ChevronRight,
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

export default function DashboardShell({
  children,
  userName,
  userRole = 'ADMIN',
}: {
  children: React.ReactNode
  userName: string
  userRole?: 'ADMIN' | 'DATA_ENTRY'
}) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isFooterCollapsed, setIsFooterCollapsed] = useState(false)

  // Hydrate preferences from localStorage safely
  useEffect(() => {
    try {
      const savedSidebar = localStorage.getItem('farmsaas_sidebar_collapsed')
      if (savedSidebar === 'true') {
        window.requestAnimationFrame(() => {
          setIsSidebarCollapsed(true)
        })
      }
      const savedFooter = localStorage.getItem('farmsaas_sidebar_footer_collapsed')
      if (savedFooter === 'true') {
        window.requestAnimationFrame(() => {
          setIsFooterCollapsed(true)
        })
      }
    } catch {
      // Ignore if localStorage unavailable
    }
  }, [])

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('farmsaas_sidebar_collapsed', String(next))
      } catch {
        // Ignore
      }
      return next
    })
  }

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
    <div className="min-h-screen bg-[#F7F4EA] text-[#283128] flex flex-col font-sans">
      {/* 1. Unified Full-Width Horizontal Header */}
      <header className="sticky top-0 z-40 h-16 w-full bg-[#FFFDF7] border-b border-[#DDD8C9] px-4 sm:px-6 flex items-center justify-between shadow-xs">
        {/* Left Section: Brand Logo + Sidebar Toggle + Breadcrumb with generous margins */}
        <div className="flex items-center">
          {/* Mobile Drawer Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 -ml-1 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* FarmSaaS Brand Logo & Title (Horizontal in Header) */}
          <Link
            href={userRole === 'DATA_ENTRY' ? '/purchases' : '/'}
            className="flex items-center gap-2.5 group mr-2"
          >
            <div className="w-9 h-9 rounded-xl bg-[#3F6B3A] text-white flex items-center justify-center shadow-xs group-hover:bg-[#2F562C] transition-colors shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-[#283128] text-base leading-tight block">FarmSaaS</span>
              <span className="text-[10px] text-[#C8943D] font-bold tracking-wide uppercase">Groundnut Ops</span>
            </div>
          </Link>

          {/* Desktop Sidebar Collapse / Expand Toggle Button */}
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden md:flex p-2 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors items-center justify-center ml-2"
            title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-5 h-5 text-[#3F6B3A]" />
            ) : (
              <PanelLeftClose className="w-5 h-5" />
            )}
          </button>

          {/* Vertical Divider with Generous Margin */}
          <div className="hidden sm:block h-5 w-px bg-[#DDD8C9] mx-4" />

          {/* Breadcrumb Navigation with Generous Margin */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-[#65705F]">
            <span className="uppercase tracking-wider">Groundnut Ops</span>
            <span className="text-[#DDD8C9] font-bold">/</span>
            <span className="text-sm font-bold text-[#283128]">{activeItem?.name || 'Dashboard'}</span>
          </div>
        </div>

        {/* Right Section: User profile & Logout */}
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

      {/* 2. Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 top-16 z-40 bg-stone-900/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 3. Collapsible Sidebar (Desktop Fixed Under Header, Mobile Drawer) */}
      <aside
        className={cn(
          'fixed top-16 bottom-0 left-0 z-30 bg-[#FFFDF7] border-r border-[#DDD8C9] flex flex-col justify-between transition-all duration-300 ease-in-out shadow-xs',
          // Mobile state
          mobileMenuOpen ? 'translate-x-0 w-64 z-50' : '-translate-x-full md:translate-x-0',
          // Desktop collapsed vs expanded
          isSidebarCollapsed ? 'md:w-16' : 'md:w-64'
        )}
      >
        {/* Navigation Items */}
        <div className="flex-1 p-2.5 overflow-y-auto space-y-1">
          {!isSidebarCollapsed && (
            <p className="px-3 py-2 text-[10px] font-bold text-[#65705F] uppercase tracking-wider">
              Domain Modules
            </p>
          )}

          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                title={isSidebarCollapsed ? item.name : undefined}
                className={cn(
                  'flex items-center rounded-xl text-sm font-semibold transition-all relative group',
                  isSidebarCollapsed
                    ? 'justify-center p-2.5'
                    : 'gap-3 px-3 py-2.5',
                  isActive
                    ? 'bg-[#3F6B3A] text-white shadow-xs'
                    : 'text-[#283128] hover:bg-[#F7F4EA] hover:text-[#3F6B3A]'
                )}
              >
                <Icon
                  className={cn(
                    'w-5 h-5 shrink-0',
                    isActive ? 'text-white' : 'text-[#65705F] group-hover:text-[#3F6B3A]'
                  )}
                />

                {/* Text Label when Expanded */}
                {!isSidebarCollapsed && (
                  <span className="truncate">{item.name}</span>
                )}

                {/* Floating Tooltip when Collapsed */}
                {isSidebarCollapsed && (
                  <span className="hidden md:group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-[#283128] text-white text-xs font-medium rounded-md shadow-md whitespace-nowrap z-50 pointer-events-none items-center">
                    {item.name}
                  </span>
                )}
              </Link>
            )
          })}
        </div>

        {/* Sidebar Footer Section */}
        <div className="border-t border-[#DDD8C9] bg-[#FFFDF7] p-2 shrink-0 transition-all">
          {/* Collapsed Sidebar Mode: Icon Button */}
          {isSidebarCollapsed ? (
            <div className="flex flex-col items-center gap-2 py-1">
              {/* Specs Tooltip Indicator */}
              <div
                className="relative group p-2 text-[#65705F] hover:text-[#3F6B3A] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
                title="Ref: 43kg Raw · 50kg Processed"
              >
                <Info className="w-4 h-4 text-[#3F6B3A]" />
                <div className="hidden md:group-hover:block absolute left-full ml-3 bottom-0 p-2.5 bg-[#283128] text-white text-xs rounded-lg shadow-lg whitespace-nowrap z-50 pointer-events-none">
                  <p className="font-bold text-[#D9AD55] mb-0.5">Reference Specs</p>
                  <p className="text-[11px] text-stone-200">Raw Bag: 43 KG</p>
                  <p className="text-[11px] text-stone-200">Processed: 50 KG</p>
                </div>
              </div>

              {/* Quick Expand Toggle */}
              <button
                type="button"
                onClick={toggleSidebar}
                className="p-2 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            /* Expanded Sidebar Mode: Collapsible Specs Card */
            <div className="space-y-2">
              {isFooterCollapsed ? (
                /* Collapsed Footer Bar */
                <button
                  type="button"
                  onClick={toggleFooter}
                  className="w-full flex items-center justify-between px-2 py-1.5 text-xs text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors group"
                  title="Expand reference specs"
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-[#3F6B3A]" />
                    <span className="text-[11px] font-medium text-[#283128]">Ref: 43kg / 50kg</span>
                  </div>
                  <ChevronUp className="w-3.5 h-3.5 text-[#65705F] group-hover:text-[#3F6B3A]" />
                </button>
              ) : (
                /* Expanded Footer Details */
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

              {/* Bottom Quick Collapse Sidebar Action */}
              <button
                type="button"
                onClick={toggleSidebar}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors border-t border-[#DDD8C9]/40 mt-1"
                title="Collapse sidebar to icons"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Collapse Sidebar</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* 4. Main Content Area with Dynamic Responsive Offset */}
      <div
        className={cn(
          'flex-1 flex flex-col transition-all duration-300 ease-in-out',
          isSidebarCollapsed ? 'md:pl-16' : 'md:pl-64'
        )}
      >
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full">
          {children}
        </main>
      </div>
    </div>
  )
}
