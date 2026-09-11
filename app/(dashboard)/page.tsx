import Link from 'next/link'
import {
  IndianRupee,
  Warehouse,
  ShoppingBag,
  Tag,
  UserPlus,
  ArrowUpRight,
  ArrowDownLeft,
  CalendarCheck,
  Users,
  Plus,
} from 'lucide-react'
import { getContactCounts } from '@/modules/contacts/queries'

export default async function DashboardPage() {
  const contactCounts = await getContactCounts()

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight">Business Overview</h1>
          <p className="text-sm text-[#65705F] mt-1">Groundnut procurement, processing & credit tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/contacts/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Contact</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Receivables KPI */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">To Receive</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">₹0</p>
            <p className="text-xs text-[#65705F] mt-1">Customer credit outstanding</p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F]">Phase 4 feature</span>
            <Link href="/sales" className="text-[#3F6B3A] hover:underline font-bold">View Sales →</Link>
          </div>
        </div>

        {/* Payables KPI */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#B94A4A] uppercase tracking-wider">To Pay</span>
            <div className="w-10 h-10 rounded-xl bg-[#FDF2F2] border border-[#F4C7C7] flex items-center justify-center text-[#B94A4A]">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">₹0</p>
            <p className="text-xs text-[#65705F] mt-1">Suppliers & labor payables</p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F]">Phase 2 feature</span>
            <Link href="/purchases" className="text-[#B94A4A] hover:underline font-bold">View Purchases →</Link>
          </div>
        </div>

        {/* Raw Stock KPI */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider">Raw Stock</span>
            <div className="w-10 h-10 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
              <Warehouse className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">0 kg</p>
            <p className="text-xs text-[#65705F] mt-1">0 equiv. bags (43kg ref)</p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F]">Phase 3 feature</span>
            <Link href="/stock" className="text-[#C8943D] hover:underline font-bold">Check Storage →</Link>
          </div>
        </div>

        {/* Processed Stock KPI */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">Processed Stock</span>
            <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] flex items-center justify-center text-[#3F6B3A]">
              <Warehouse className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-[#283128]">0 kg</p>
            <p className="text-xs text-[#65705F] mt-1">Graded kernels & pods</p>
          </div>
          <div className="mt-4 pt-3 border-t border-[#DDD8C9] flex items-center justify-between text-xs">
            <span className="text-[#65705F]">Phase 3 feature</span>
            <Link href="/processing" className="text-[#3F6B3A] hover:underline font-bold">View Graded Stock →</Link>
          </div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs">
        <h2 className="text-xs font-bold text-[#65705F] uppercase tracking-wider mb-4">Quick Shortcuts</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            href="/contacts/new"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#EBF2E8] hover:border-[#3F6B3A] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#3F6B3A] text-white flex items-center justify-center group-hover:bg-[#2F562C] transition-colors">
              <Plus className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">New Contact</p>
              <p className="text-[10px] text-[#65705F]">Add party/farmer</p>
            </div>
          </Link>

          <Link
            href="/purchases"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF4E6] hover:border-[#C8943D] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">Record Purchase</p>
              <p className="text-[10px] text-[#65705F]">Procurement patti</p>
            </div>
          </Link>

          <Link
            href="/sales"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#EBF2E8] hover:border-[#3F6B3A] text-[#283128] transition-all group opacity-75"
          >
            <div className="w-8 h-8 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">Record Sale</p>
              <p className="text-[10px] text-[#65705F]">Phase 4</p>
            </div>
          </Link>

          <Link
            href="/money"
            className="flex items-center gap-3 p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:bg-[#FAF4E6] hover:border-[#C8943D] text-[#283128] transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold">Payables / Dues</p>
              <p className="text-[10px] text-[#65705F]">Supplier balances</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Main Grid: Phase 1 Active Module (Contacts Summary) & Tasks Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Module Status: Contacts */}
        <div className="lg:col-span-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#3F6B3A]" />
              <h2 className="text-base font-bold text-[#283128]">Directory Contacts (Phase 1)</h2>
            </div>
            <Link href="/contacts" className="text-xs text-[#3F6B3A] hover:underline font-bold">
              Manage Contacts ({contactCounts.ALL}) →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Farmers</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.FARMER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Brokers</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.BROKER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Traders</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.TRADER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Customers</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.CUSTOMER}</p>
            </div>
            <div className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] uppercase font-bold text-[#65705F]">Both (Buy & Sell)</p>
              <p className="text-xl font-extrabold text-[#283128] mt-1">{contactCounts.BOTH}</p>
            </div>
            <div className="bg-[#EBF2E8] p-3 rounded-xl border border-[#C6DCC3]">
              <p className="text-[10px] uppercase font-bold text-[#3F6B3A]">Total Active</p>
              <p className="text-xl font-extrabold text-[#3F6B3A] mt-1">{contactCounts.ALL}</p>
            </div>
          </div>

          <p className="text-xs text-[#65705F] pt-2">
            Unified contact database active. Contact records link to purchases, payments, and sales transactions.
          </p>
        </div>

        {/* Tasks & Follow-ups Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-[#DDD8C9]">
              <CalendarCheck className="w-5 h-5 text-[#C8943D]" />
              <h2 className="text-base font-bold text-[#283128]">Daily Follow-ups</h2>
            </div>
            <div className="mt-4 text-center py-6 text-[#65705F] space-y-2">
              <CalendarCheck className="w-8 h-8 mx-auto text-[#65705F]/60" />
              <p className="text-sm font-bold text-[#283128]">No urgent follow-ups today</p>
              <p className="text-xs text-[#65705F] max-w-xs mx-auto">
                Payment collection & supplier payables tasks are auto-generated when transactions with balances are saved.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-[#DDD8C9] text-center">
            <span className="text-xs text-[#65705F]">Tasks module activates in Phase 6</span>
          </div>
        </div>
      </div>
    </div>
  )
}
