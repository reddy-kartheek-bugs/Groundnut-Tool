import Link from 'next/link'
import { Settings, Scale, Users, ChevronRight, ShieldCheck } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { getReferenceBagWeights } from '@/modules/settings/queries'
import { getActiveAdminCount } from '@/modules/users/queries'
import { ReferenceWeightsForm } from './reference-weights-form'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  await requireAdmin()
  const { rawBagWeightKg, processedBagWeightKg } = await getReferenceBagWeights()
  const activeAdmins = await getActiveAdminCount()

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
        <Link
          href="/settings"
          className="px-4 py-2 rounded-xl text-xs font-bold text-[#3F6B3A] bg-[#FFFDF7] border border-[#DDD8C9] shadow-xs flex items-center gap-2"
        >
          <Scale className="w-4 h-4 text-[#3F6B3A]" />
          <span>Weight Parameters</span>
        </Link>
        <Link
          href="/settings/users"
          className="px-4 py-2 rounded-xl text-xs font-bold text-[#65705F] hover:text-[#283128] hover:bg-[#FFFDF7] border border-transparent hover:border-[#DDD8C9] transition-all flex items-center gap-2"
        >
          <Users className="w-4 h-4 text-[#65705F]" />
          <span>User Management</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#3F6B3A]/10 text-[#3F6B3A] font-bold">
            {activeAdmins} active
          </span>
        </Link>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-[#3F6B3A]" />
          <span>System Settings</span>
        </h1>
        <p className="text-sm text-[#65705F] mt-1">Configure business defaults, reference weights, and user credentials</p>
      </div>

      {/* Quick Navigation Card to User Management */}
      <Link
        href="/settings/users"
        className="block p-5 bg-[#FFFDF7] hover:bg-[#FAF7EE] border border-[#DDD8C9] hover:border-[#3F6B3A] rounded-2xl shadow-xs transition-all group"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center group-hover:bg-[#3F6B3A] group-hover:text-white transition-colors">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#283128] group-hover:text-[#3F6B3A] transition-colors">
                  User Management & Staff Accounts
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#3F6B3A]/10 text-[#3F6B3A] text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Admin Only</span>
                </span>
              </div>
              <p className="text-xs text-[#65705F] mt-0.5">
                Create Staff / Data Entry accounts, manage passwords, assign roles, and enable or disable access.
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#65705F] group-hover:text-[#3F6B3A] group-hover:translate-x-0.5 transition-all" />
        </div>
      </Link>

      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
        <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9] flex items-center gap-2">
          <Scale className="w-4 h-4 text-[#3F6B3A]" />
          <span>Weight & Bag Settlement Parameters</span>
        </h2>

        <ReferenceWeightsForm
          initialRawWeight={rawBagWeightKg}
          initialProcessedWeight={processedBagWeightKg}
        />

        <p className="text-xs text-[#65705F] italic pt-2 border-t border-[#DDD8C9]/60">
          Note: Actual physical kilograms are always the authoritative source of truth. Equivalent bag settlement weights configure the bag division factors (<code className="text-[#3F6B3A] font-bold">weight ÷ reference kg</code>) for procurement and sales accounting.
        </p>
      </div>
    </div>
  )
}
