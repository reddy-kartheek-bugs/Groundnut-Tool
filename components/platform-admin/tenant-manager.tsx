'use client'

import { useState, useTransition } from 'react'
import {
  Building2,
  Plus,
  Search,
  Shield,
  Copy,
  Check,
  Settings,
  X,
  Loader2,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import { TenantListItem } from '@/modules/tenants/types'
import {
  createTenantAction,
  updateTenantStatusAction,
  updateTenantProfileAction,
  deleteTenantAction,
} from '@/modules/tenants/actions'
import { TenantStatus } from '@prisma/client'
import { cn } from '@/lib/utils'

interface TenantManagerProps {
  initialTenants: TenantListItem[]
}

const statusBadgeStyles: Record<TenantStatus, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  SUSPENDED: 'bg-amber-100 text-amber-800 border-amber-300',
  DISABLED: 'bg-rose-100 text-rose-800 border-rose-300',
}

export default function TenantManager({ initialTenants }: TenantManagerProps) {
  const [tenants, setTenants] = useState<TenantListItem[]>(initialTenants)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TenantStatus | 'ALL'>('ALL')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<TenantListItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TenantListItem | null>(null)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Creation form state
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    ownerName: '',
    ownerEmail: '',
    rawBagWeightKg: 43,
    processedBagWeightKg: 50,
    lowStockThresholdBags: '',
  })
  const [generatedInvite, setGeneratedInvite] = useState<{
    tenantName: string
    url: string
  } | null>(null)

  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      search.trim() === '' ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase()) ||
      t.owners.some((o) => o.email.toLowerCase().includes(search.toLowerCase()))

    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedToken(text)
    setTimeout(() => setCopiedToken(null), 3000)
  }

  const handleStatusChange = (tenantId: string, newStatus: TenantStatus) => {
    startTransition(async () => {
      const res = await updateTenantStatusAction(tenantId, newStatus)
      if (res.success) {
        setTenants((prev) =>
          prev.map((t) => (t.id === tenantId ? { ...t, status: newStatus } : t))
        )
        setFeedback({
          type: 'success',
          message: `Tenant status updated to ${newStatus}.`,
        })
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to update tenant status.',
        })
      }
    })
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    const targetName = deleteTarget.name
    startTransition(async () => {
      const res = await deleteTenantAction(targetId)
      if (res.success) {
        setTenants((prev) => prev.filter((t) => t.id !== targetId))
        setFeedback({
          type: 'success',
          message: `Business workspace "${targetName}" and its isolated data were permanently deleted.`,
        })
        setDeleteTarget(null)
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to delete workspace.',
        })
      }
    })
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData()
    fd.set('name', createForm.name)
    fd.set('slug', createForm.slug)
    fd.set('ownerName', createForm.ownerName)
    fd.set('ownerEmail', createForm.ownerEmail)
    fd.set('rawBagWeightKg', String(createForm.rawBagWeightKg))
    fd.set('processedBagWeightKg', String(createForm.processedBagWeightKg))
    if (createForm.lowStockThresholdBags) {
      fd.set('lowStockThresholdBags', createForm.lowStockThresholdBags)
    }

    startTransition(async () => {
      const res = await createTenantAction(null, fd)
      if (res.success && res.invitationUrl) {
        const fullUrl = `${window.location.origin}${res.invitationUrl}`
        setGeneratedInvite({
          tenantName: createForm.name,
          url: fullUrl,
        })
        setFeedback({
          type: 'success',
          message: `Business workspace "${createForm.name}" created! Invitation link generated.`,
        })
        // Reset form
        setCreateForm({
          name: '',
          slug: '',
          ownerName: '',
          ownerEmail: '',
          rawBagWeightKg: 43,
          processedBagWeightKg: 50,
          lowStockThresholdBags: '',
        })
        setIsCreateOpen(false)
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to create tenant workspace.',
        })
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#3F6B3A] text-white">
              <Shield className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#283128]">
              Platform Admin: Multi-Tenant Workspace Hub
            </h1>
          </div>
          <p className="text-sm text-[#65705F] mt-1">
            Authoritatively create, configure, suspend, and supervise business tenants. Strict data isolation enforced across all 22 domain tables.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsCreateOpen(true)
            setGeneratedInvite(null)
            setFeedback(null)
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer self-start md:self-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Provision New Business</span>
        </button>
      </div>

      {/* Generated Invitation Alert Banner */}
      {generatedInvite && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="space-y-1">
            <span className="text-xs font-bold text-emerald-900 uppercase tracking-wide">
              Invitation Link for {generatedInvite.tenantName}
            </span>
            <p className="text-xs text-emerald-800 break-all font-mono">
              {generatedInvite.url}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(generatedInvite.url)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors shadow-2xs"
          >
            {copiedToken === generatedInvite.url ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={cn(
            'p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between',
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          )}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-stone-500 hover:text-stone-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-[#65705F]" />
          <input
            type="text"
            placeholder="Search by business name, slug, or owner email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F7F4EA] border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A] text-[#283128]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#65705F] font-semibold">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TenantStatus | 'ALL')}
            className="text-xs bg-[#F7F4EA] border border-[#DDD8C9] rounded-lg px-2.5 py-1.5 text-[#283128] focus:outline-hidden"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DISABLED">Disabled</option>
          </select>
        </div>
      </div>

      {/* Tenants Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#283128]">
            <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[11px] font-bold text-[#65705F] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Business / Tenant</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Owner / Members</th>
                <th className="py-3 px-4">Ref Bag Weights</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8C9]/60">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#65705F]">
                    No business tenants found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#283128]">{t.name}</div>
                      <div className="text-[11px] font-mono text-[#65705F]">
                        slug: {t.slug}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase',
                          statusBadgeStyles[t.status]
                        )}
                      >
                        {t.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#283128]">
                        {t.owners[0]?.name || 'Pending Invite'}
                      </div>
                      <div className="text-[11px] text-[#65705F]">
                        {t.owners[0]?.email || `${t.pendingInvitationsCount} invite(s) pending`}
                      </div>
                      <div className="text-[10px] text-[#65705F]/80">
                        {t.membersCount} active member(s)
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-[11px]">
                        Raw: <span className="font-bold text-[#3F6B3A]">{t.rawBagWeightKg} KG</span>
                      </div>
                      <div className="text-[11px]">
                        Processed: <span className="font-bold text-[#C8943D]">{t.processedBagWeightKg} KG</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-[#65705F]">
                      {new Date(t.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {t.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleStatusChange(t.id, 'SUSPENDED')}
                            className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                            title="Suspend tenant (revokes login sessions)"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleStatusChange(t.id, 'ACTIVE')}
                            className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                            title="Activate tenant"
                          >
                            Activate
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTenant(t)
                            setIsEditOpen(true)
                          }}
                          className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#DDD8C9]/40 rounded-lg transition-colors cursor-pointer"
                          title="Edit settings"
                        >
                          <Settings className="w-4 h-4" />
                        </button>

                        {t.id !== 'tenant-primary-001' && (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeleteTarget(t)}
                            className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete business workspace"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provision New Tenant Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#F7F4EA] border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#3F6B3A]" />
                <h3 className="font-bold text-sm text-[#283128]">
                  Provision New Business Tenant
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-[#65705F] hover:text-[#283128]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#283128] mb-1">
                  Business Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sri Balaji Groundnut Mill"
                  value={createForm.name}
                  onChange={(e) => {
                    const name = e.target.value
                    const slug = name
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/(^-|-$)+/g, '')
                    setCreateForm((p) => ({ ...p, name, slug: p.slug || slug }))
                  }}
                  className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#283128] mb-1">
                  Tenant Slug (Unique URL identifier) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. balaji-mill"
                  value={createForm.slug}
                  onChange={(e) => setCreateForm((p) => ({ ...p, slug: e.target.value }))}
                  className="w-full text-xs font-mono px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#283128] mb-1">
                    Initial Owner Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Reddy"
                    value={createForm.ownerName}
                    onChange={(e) => setCreateForm((p) => ({ ...p, ownerName: e.target.value }))}
                    className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#283128] mb-1">
                    Owner Login Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. ramesh@groundnut.com"
                    value={createForm.ownerEmail}
                    onChange={(e) => setCreateForm((p) => ({ ...p, ownerEmail: e.target.value }))}
                    className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-[#283128] mb-1">
                    Raw Ref Bag (KG)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={createForm.rawBagWeightKg}
                    onChange={(e) => setCreateForm((p) => ({ ...p, rawBagWeightKg: parseFloat(e.target.value) || 43 }))}
                    className="w-full text-xs px-2.5 py-1.5 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#283128] mb-1">
                    Proc Ref Bag (KG)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={createForm.processedBagWeightKg}
                    onChange={(e) => setCreateForm((p) => ({ ...p, processedBagWeightKg: parseFloat(e.target.value) || 50 }))}
                    className="w-full text-xs px-2.5 py-1.5 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-semibold text-[#283128] mb-1">
                    Low Stock Alert (Bags)
                  </label>
                  <input
                    type="number"
                    placeholder="Optional"
                    value={createForm.lowStockThresholdBags}
                    onChange={(e) => setCreateForm((p) => ({ ...p, lowStockThresholdBags: e.target.value }))}
                    className="w-full text-xs px-2.5 py-1.5 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-bold bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create Workspace & Generate Invite</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Tenant Settings Modal */}
      {isEditOpen && selectedTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#F7F4EA] border-b border-[#DDD8C9]">
              <h3 className="font-bold text-sm text-[#283128]">
                Edit Tenant Settings: {selectedTenant.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="text-[#65705F] hover:text-[#283128]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                const name = fd.get('name') as string
                const raw = parseFloat(fd.get('rawBagWeightKg') as string)
                const proc = parseFloat(fd.get('processedBagWeightKg') as string)
                const threshRaw = fd.get('lowStockThresholdBags') as string
                const thresh = threshRaw ? parseInt(threshRaw, 10) : null

                startTransition(async () => {
                  const res = await updateTenantProfileAction(selectedTenant.id, {
                    name,
                    rawBagWeightKg: raw,
                    processedBagWeightKg: proc,
                    lowStockThresholdBags: thresh,
                  })
                  if (res.success) {
                    setTenants((prev) =>
                      prev.map((t) =>
                        t.id === selectedTenant.id
                          ? { ...t, name, rawBagWeightKg: raw, processedBagWeightKg: proc, lowStockThresholdBags: thresh }
                          : t
                      )
                    )
                    setIsEditOpen(false)
                    setFeedback({ type: 'success', message: 'Tenant settings saved.' })
                  }
                })
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-[#283128] mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  name="name"
                  defaultValue={selectedTenant.name}
                  required
                  className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#283128] mb-1">
                    Raw Ref Bag (KG)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    name="rawBagWeightKg"
                    defaultValue={selectedTenant.rawBagWeightKg}
                    required
                    className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#283128] mb-1">
                    Proc Ref Bag (KG)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    name="processedBagWeightKg"
                    defaultValue={selectedTenant.processedBagWeightKg}
                    required
                    className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#283128] mb-1">
                  Low Stock Threshold (Bags)
                </label>
                <input
                  type="number"
                  name="lowStockThresholdBags"
                  defaultValue={selectedTenant.lowStockThresholdBags ?? ''}
                  placeholder="Optional"
                  className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-[#65705F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-bold bg-[#3F6B3A] text-white rounded-xl shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#FFFDF7] border border-rose-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#283128]">Delete Business Workspace</h3>
                <p className="text-xs text-[#65705F]">Permanent deletion</p>
              </div>
            </div>

            <p className="text-xs text-[#283128] leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-rose-700 font-bold">{deleteTarget.name}</strong> (<code className="font-mono text-[11px] bg-[#F7F4EA] px-1 py-0.5 rounded border border-[#DDD8C9]">{deleteTarget.slug}</code>)?
            </p>

            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <span>⚠️ Warning: Irreversible Action</span>
              </p>
              <p className="text-[11px] leading-snug">
                All data under this business (inventory, purchases, sales, contacts, payments, and member logins) will be permanently purged from the database.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DDD8C9] hover:bg-[#F7F4EA] text-xs font-semibold text-[#283128] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Delete Workspace</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
