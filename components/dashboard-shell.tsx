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
  Bell,
  ChevronDown,
  ChevronUp,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Sparkles,
  Shield,
} from 'lucide-react'
import { logoutAction } from '@/modules/auth/actions'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n/context'
import LanguageSwitcher from '@/components/language-switcher'
import { usePWA } from '@/components/pwa-provider'
import FloatingAIAssistant from '@/components/ai/floating-ai-assistant'

const navItems = [
  { key: 'dashboard', name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { key: 'contacts', name: 'Contacts', href: '/contacts', icon: Users },
  { key: 'purchases', name: 'Purchases', href: '/purchases', icon: ShoppingBag },
  { key: 'stock', name: 'Stock', href: '/stock', icon: Warehouse },
  { key: 'processing', name: 'Processing', href: '/processing', icon: Cog },
  { key: 'sales', name: 'Sales', href: '/sales', icon: Tag },
  { key: 'money', name: 'Money', href: '/money', icon: IndianRupee },
  { key: 'workers', name: 'Workers', href: '/workers', icon: HardHat },
  { key: 'expenses', name: 'Expenses', href: '/expenses', icon: Receipt },
  { key: 'tasks', name: 'Tasks', href: '/tasks', icon: CalendarCheck },
  { key: 'reports', name: 'Reports', href: '/reports', icon: BarChart3 },
  { key: 'assistant', name: 'AI Assistant', href: '/assistant', icon: Sparkles },
  { key: 'audit', name: 'Audit Log', href: '/audit', icon: History },
  { key: 'alerts', name: 'Alerts', href: '/alerts', icon: Bell },
  { key: 'settings', name: 'Settings', href: '/settings', icon: Settings },
]

export default function DashboardShell({
  children,
  userName,
  userRole = 'ADMIN',
  unreadAlertCount = 0,
  isPlatformAdmin = false,
  tenantName = 'FarmSaaS',
}: {
  children: React.ReactNode
  userName: string
  userRole?: 'ADMIN' | 'DATA_ENTRY'
  unreadAlertCount?: number
  isPlatformAdmin?: boolean
  tenantName?: string
}) {
  const pathname = usePathname()
  const { t } = useTranslation()
  const { isInstallable, promptInstall } = usePWA()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isFooterCollapsed, setIsFooterCollapsed] = useState(false)

  // Hydrate preferences from localStorage safely
  useEffect(() => {
    try {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768
      const savedSidebar = localStorage.getItem('farmsaas_sidebar_collapsed')
      if (isDesktop && savedSidebar === 'true') {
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

  const adminOnlyPaths = ['/', '/reports', '/settings', '/audit']
  const baseNavItems = isPlatformAdmin
    ? [
        ...navItems,
        { key: 'platformAdmin', name: 'Platform Admin', href: '/platform-admin', icon: Shield },
      ]
    : navItems

  const visibleNavItems =
    userRole === 'DATA_ENTRY'
      ? baseNavItems.filter((item) => !adminOnlyPaths.includes(item.href))
      : baseNavItems

  const activeItem = visibleNavItems.find(
    (item) => pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
  )

  const activeItemTitle = activeItem ? t('navigation.' + activeItem.key) : t('navigation.dashboard')

  return (
    <div className="min-h-screen bg-[#F7F4EA] text-[#283128] flex flex-col font-sans">
      {/* 1. Unified Full-Width Horizontal Header */}
      <header className="sticky top-0 z-40 min-h-16 pt-[env(safe-area-inset-top,0px)] w-full bg-[#FFFDF7] border-b border-[#DDD8C9] px-4 sm:px-6 flex items-center justify-between shadow-xs">
        {/* Left Section: Brand Logo + Sidebar Toggle + Breadcrumb with generous margins */}
        <div className="flex items-center">
          {/* Mobile Drawer Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 -ml-1 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors cursor-pointer"
            aria-label={t('navigation.toggleNavigation')}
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
              <span className="font-bold text-[#283128] text-base leading-tight block truncate max-w-[200px] sm:max-w-xs">{tenantName || 'FarmSaaS'}</span>
              <span className="text-[10px] text-[#C8943D] font-bold tracking-wide uppercase">{t('common.tagline')}</span>
            </div>
          </Link>

          {/* Desktop Sidebar Collapse / Expand Toggle Button */}
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden md:flex p-2 text-[#65705F] hover:text-[#283128] rounded-lg hover:bg-[#F7F4EA] transition-colors items-center justify-center ml-2 cursor-pointer"
            title={isSidebarCollapsed ? t('navigation.expandSidebar') : t('navigation.collapseSidebar')}
            aria-label={isSidebarCollapsed ? t('navigation.expandSidebar') : t('navigation.collapseSidebar')}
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
            <span className="uppercase tracking-wider">{t('navigation.activeOperations')}</span>
            <span className="text-[#DDD8C9] font-bold">/</span>
            <span className="text-sm font-bold text-[#283128]">{activeItemTitle}</span>
          </div>
        </div>

        {/* Right Section: Language Switcher, User profile & Logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Header Alerts Bell */}
          <Link
            href="/alerts"
            className="relative p-2 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
            title={t('navigation.alerts')}
            aria-label={t('navigation.alerts')}
          >
            <Bell className="w-5 h-5" />
            {unreadAlertCount > 0 ? (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-[#C8943D] rounded-full ring-2 ring-white">
                {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
              </span>
            ) : null}
          </Link>

          {/* Header Language Switcher */}
          <div className="hidden sm:flex items-center">
            <LanguageSwitcher variant="pill" showIcon={true} />
          </div>

          <div className="hidden sm:block text-right">
            <p className="text-xs font-bold text-[#283128]">{userName}</p>
            <p className="text-[10px] text-[#65705F]">
              {userRole === 'ADMIN' ? t('navigation.ownerAdmin') : t('navigation.dataEntry')}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="p-2 text-[#65705F] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              title={t('navigation.logout')}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t('navigation.logout')}</span>
            </button>
          </form>
        </div>
      </header>

      {/* 2. Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 top-[calc(4rem+env(safe-area-inset-top,0px))] z-40 bg-stone-900/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 3. Collapsible Sidebar (Desktop Fixed Under Header, Mobile Drawer) */}
      <aside
        className={cn(
          'fixed top-[calc(4rem+env(safe-area-inset-top,0px))] bottom-0 left-0 z-30 pb-[env(safe-area-inset-bottom,0px)] bg-[#FFFDF7] border-r border-[#DDD8C9] flex flex-col justify-between transition-all duration-300 ease-in-out shadow-xs',
          // Mobile state: full-width drawer
          mobileMenuOpen ? 'translate-x-0 w-72 max-w-[85vw] z-50' : '-translate-x-full md:translate-x-0',
          // Desktop collapsed vs expanded
          isSidebarCollapsed ? 'md:w-16' : 'md:w-64'
        )}
      >
        {/* Mobile Language Switcher Section */}
        {mobileMenuOpen && (
          <div className="md:hidden p-3 border-b border-[#DDD8C9] flex items-center justify-between bg-[#F7F4EA]/60">
            <span className="text-xs font-bold text-[#65705F]">{t('navigation.language')}</span>
            <LanguageSwitcher variant="pill" showIcon={false} />
          </div>
        )}

        {/* Navigation Items */}
        <div className="flex-1 p-2.5 overflow-y-auto space-y-1">
          <p className={cn(
            'px-3 py-2 text-[10px] font-bold text-[#65705F] uppercase tracking-wider',
            isSidebarCollapsed && 'md:hidden'
          )}>
            {t('navigation.domainModules')}
          </p>

          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
            const itemLabel = t('navigation.' + item.key)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                title={isSidebarCollapsed ? itemLabel : undefined}
                className={cn(
                  'flex items-center rounded-xl text-sm font-semibold transition-all relative group',
                  // Mobile is ALWAYS gap-3 px-3.5 py-2.5 with full label
                  'gap-3 px-3.5 py-2.5',
                  // Desktop only centers when collapsed
                  isSidebarCollapsed && 'md:justify-center md:px-2.5',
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

                {/* Text Label: Always visible on mobile, hidden on desktop only when sidebar is collapsed */}
                <span className={cn(
                  'truncate flex-1',
                  isSidebarCollapsed && 'md:hidden'
                )}>
                  {itemLabel}
                </span>

                {item.key === 'alerts' && unreadAlertCount > 0 ? (
                  <span className={cn(
                    'px-1.5 py-0.5 text-[10px] font-bold rounded-full',
                    isActive ? 'bg-white text-[#3F6B3A]' : 'bg-[#C8943D] text-white',
                    isSidebarCollapsed && 'md:hidden'
                  )}>
                    {unreadAlertCount > 99 ? '99+' : unreadAlertCount}
                  </span>
                ) : null}

                {/* Collapsed dot for alerts */}
                {item.key === 'alerts' && unreadAlertCount > 0 && isSidebarCollapsed && (
                  <span className="hidden md:block absolute top-2 right-2 w-2 h-2 rounded-full bg-[#C8943D]" />
                )}

                {/* Floating Tooltip when Collapsed (Desktop only) */}
                {isSidebarCollapsed && (
                  <span className="hidden md:group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-[#283128] text-white text-xs font-medium rounded-md shadow-md whitespace-nowrap z-50 pointer-events-none items-center">
                    {itemLabel}
                  </span>
                )}
              </Link>
            )
          })}

          {/* Optional PWA Install Action when supported */}
          {isInstallable && (
            <button
              type="button"
              onClick={promptInstall}
              title={isSidebarCollapsed ? t('common.installApp') : undefined}
              className={cn(
                'w-full flex items-center rounded-xl text-sm font-semibold transition-all group bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 text-[#3F6B3A] cursor-pointer mt-2 relative',
                'gap-3 px-3.5 py-2.5',
                isSidebarCollapsed && 'md:justify-center md:px-2.5'
              )}
            >
              <Download className="w-5 h-5 shrink-0 text-[#3F6B3A]" />
              <span className={cn('truncate', isSidebarCollapsed && 'md:hidden')}>
                {t('common.installApp')}
              </span>
              {isSidebarCollapsed && (
                <span className="hidden md:group-hover:flex absolute left-full ml-3 px-2.5 py-1 bg-[#283128] text-white text-xs font-medium rounded-md shadow-md whitespace-nowrap z-50 pointer-events-none items-center">
                  {t('common.installApp')}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Sidebar Footer Section */}
        <div className="border-t border-[#DDD8C9] bg-[#FFFDF7] p-2 shrink-0 transition-all">
          {/* Collapsed Sidebar Mode (Desktop Only): Icon Button */}
          {isSidebarCollapsed && (
            <div className="hidden md:flex flex-col items-center gap-2 py-1">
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
                className="p-2 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
                title={t('navigation.expandSidebar')}
                aria-label={t('navigation.expandSidebar')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Expanded Sidebar Mode (Always shown on mobile, on desktop when not collapsed) */}
          <div className={cn('space-y-2', isSidebarCollapsed && 'md:hidden')}>
            {isFooterCollapsed ? (
              /* Collapsed Footer Bar */
              <button
                type="button"
                onClick={toggleFooter}
                className="w-full flex items-center justify-between px-2 py-1.5 text-xs text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors group cursor-pointer"
                title={t('settings.refWeightsTitle')}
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
                      {t('settings.refWeightsTitle')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleFooter}
                    className="p-1 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-md transition-colors cursor-pointer"
                    title="Collapse footer"
                    aria-label="Collapse footer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-[#F7F4EA]/80 rounded-lg p-2 border border-[#DDD8C9]/60">
                  <div>
                    <span className="text-[10px] text-[#65705F] block">{t('stock.rawStock')}</span>
                    <span className="font-bold text-[#283128]">43 KG</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#65705F] block">{t('stock.processedStock')}</span>
                    <span className="font-bold text-[#283128]">50 KG</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#65705F] pt-0.5 px-0.5">
                  <span className="font-medium text-[#3F6B3A]">FarmSaaS</span>
                  <span className="text-[9px] text-[#65705F]/80">{t('navigation.systemStatus')}</span>
                </div>
              </div>
            )}

            {/* Mobile User Profile Section */}
            <div className="md:hidden pt-2 border-t border-[#DDD8C9]/60 flex items-center justify-between px-1">
              <div>
                <p className="text-xs font-bold text-[#283128]">{userName}</p>
                <p className="text-[10px] text-[#65705F]">
                  {userRole === 'ADMIN' ? t('navigation.ownerAdmin') : t('navigation.dataEntry')}
                </p>
              </div>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="px-2.5 py-1 text-[#65705F] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer border border-[#DDD8C9]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('navigation.logout')}</span>
                </button>
              </form>
            </div>

            {/* Bottom Quick Collapse Sidebar Action (Desktop Only) */}
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden md:flex w-full items-center justify-center gap-1.5 py-1.5 text-[11px] text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors border-t border-[#DDD8C9]/40 mt-1 cursor-pointer"
              title={t('navigation.collapseSidebar')}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{t('navigation.collapseSidebar')}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* 4. Main Content Area with Dynamic Responsive Offset */}
      <div
        className={cn(
          'flex-1 flex flex-col transition-all duration-300 ease-in-out',
          isSidebarCollapsed ? 'md:pl-16' : 'md:pl-64'
        )}
      >
        <main className="flex-1 p-4 sm:p-6 md:p-8 w-full">
          {children}
        </main>
      </div>

      {/* Global Floating AI Assistant Widget mounted at top-level body root */}
      <FloatingAIAssistant
        userRole={userRole}
        userName={userName}
        isSidebarCollapsed={isSidebarCollapsed}
      />
    </div>
  )
}
