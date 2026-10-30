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
  Eye,
  Phone,
  Mail,
  Clock,
  UserCheck,
  ExternalLink,
  RefreshCw,
  KeyRound,
} from 'lucide-react'
import { TenantListItem } from '@/modules/tenants/types'
import {
  createTenantAction,
  updateTenantStatusAction,
  updateTenantProfileAction,
  deleteTenantAction,
  resendInvitationAction,
} from '@/modules/tenants/actions'
import { generatePasswordResetLinkAction } from '@/modules/auth/password-reset'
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
  const [viewingTenant, setViewingTenant] = useState<TenantListItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TenantListItem | null>(null)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [currentTimestamp] = useState(() => Date.now())

  // Creation form state
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    rawBagWeightKg: 43,
    processedBagWeightKg: 50,
    lowStockThresholdBags: '',
  })
  const [generatedInvite, setGeneratedInvite] = useState<{
    tenantName: string
    url: string
  } | null>(null)
  const [resetLink, setResetLink] = useState<{
    userName: string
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

  const handleResendInvite = (tenantId: string) => {
    startTransition(async () => {
      const res = await resendInvitationAction(tenantId)
      if (res.success && res.invitationUrl) {
        const fullUrl = `${window.location.origin}${res.invitationUrl}`
        const token = res.invitationUrl.split('token=')[1] || ''
        setGeneratedInvite({
          tenantName: tenants.find((t) => t.id === tenantId)?.name || 'Business Workspace',
          url: fullUrl,
        })
        setFeedback({
          type: 'success',
          message: 'New 7-day invitation link generated! You can copy and send it.',
        })

        setTenants((prev) =>
          prev.map((t) => {
            if (t.id === tenantId && t.latestInvitation) {
              return {
                ...t,
                latestInvitation: {
                  ...t.latestInvitation,
                  token,
                  isAccepted: false,
                  isExpired: false,
                  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                },
              }
            }
            return t
          })
        )

        if (viewingTenant && viewingTenant.id === tenantId && viewingTenant.latestInvitation) {
          setViewingTenant({
            ...viewingTenant,
            latestInvitation: {
              ...viewingTenant.latestInvitation,
              token,
              isAccepted: false,
              isExpired: false,
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
          })
        }
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to regenerate invitation link.',
        })
      }
    })
  }

  const handleGenerateResetLink = (userId: string, userName: string) => {
    startTransition(async () => {
      const res = await generatePasswordResetLinkAction(userId)
      if (res.success && res.resetUrl) {
        const fullUrl = `${window.location.origin}${res.resetUrl}`
        setResetLink({
          userName,
          url: fullUrl,
        })
        setFeedback({
          type: 'success',
          message: `Password reset link generated for ${userName}! You can copy or share it below.`,
        })
      } else {
        setFeedback({
          type: 'error',
          message: res.error || 'Failed to generate password reset link.',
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
    fd.set('ownerPhone', createForm.ownerPhone)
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
          ownerPhone: '',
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
                      <div className="font-medium text-[#283128] flex items-center gap-1.5">
                        <span>{t.owners[0]?.name || t.latestInvitation?.name || 'Pending Invite'}</span>
                        {t.latestInvitation?.isAccepted ? (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded-full border border-emerald-300">
                            <Check className="w-2.5 h-2.5" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded-full border border-amber-300">
                            <Clock className="w-2.5 h-2.5" />
                            <span>Pending</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#65705F]">
                        {t.owners[0]?.email || t.latestInvitation?.email || 'N/A'}
                      </div>
                      {(t.owners[0]?.phone || t.latestInvitation?.phone || t.phone) && (
                        <div className="text-[10px] text-[#3F6B3A] font-semibold flex items-center gap-1 mt-0.5">
                          <Phone className="w-2.5 h-2.5" />
                          <span>{t.owners[0]?.phone || t.latestInvitation?.phone || t.phone}</span>
                        </div>
                      )}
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
                        <button
                          type="button"
                          onClick={() => setViewingTenant(t)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 text-[#3F6B3A] rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                          title="View customer details, invitation link, and usage"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>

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

              <div>
                <label className="block text-xs font-semibold text-[#283128] mb-1">
                  Owner Phone / WhatsApp Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +91 9876543210"
                  value={createForm.ownerPhone}
                  onChange={(e) => setCreateForm((p) => ({ ...p, ownerPhone: e.target.value }))}
                  className="w-full text-xs px-3 py-2 bg-white border border-[#DDD8C9] rounded-lg focus:outline-hidden focus:border-[#3F6B3A]"
                />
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

      {/* Customer View Details Modal */}
      {viewingTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#F7F4EA] border-b border-[#DDD8C9] shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-[#3F6B3A] text-white">
                  <Building2 className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-bold text-base text-[#283128] flex items-center gap-2">
                    <span>{viewingTenant.name}</span>
                    <span
                      className={cn(
                        'text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider',
                        statusBadgeStyles[viewingTenant.status]
                      )}
                    >
                      {viewingTenant.status}
                    </span>
                  </h3>
                  <p className="text-xs text-[#65705F] font-mono mt-0.5">
                    slug: {viewingTenant.slug}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewingTenant(null)
                  setResetLink(null)
                }}
                className="text-[#65705F] hover:text-[#283128] p-1.5 rounded-lg hover:bg-[#DDD8C9]/40 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {/* Customer / Owner Card */}
              <div className="bg-white border border-[#DDD8C9] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#DDD8C9]/60 pb-2.5">
                  <h4 className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#3F6B3A]" />
                    <span>Customer & Account Contact</span>
                  </h4>
                  <span className="text-[11px] font-semibold text-[#65705F]">
                    Role: Business Owner
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[#65705F] block font-medium">Customer Name</span>
                    <span className="font-bold text-[#283128] text-sm">
                      {viewingTenant.owners[0]?.name || viewingTenant.latestInvitation?.name || 'Onboarding Contact'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-[#65705F] block font-medium">Login Email</span>
                    <span className="font-medium text-[#283128] flex items-center gap-1 mt-0.5">
                      <Mail className="w-3.5 h-3.5 text-[#65705F]" />
                      <a
                        href={`mailto:${viewingTenant.owners[0]?.email || viewingTenant.latestInvitation?.email}`}
                        className="hover:underline text-[#3F6B3A]"
                      >
                        {viewingTenant.owners[0]?.email || viewingTenant.latestInvitation?.email || 'N/A'}
                      </a>
                    </span>
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-[11px] text-[#65705F] block font-medium">Phone / WhatsApp Number</span>
                    {viewingTenant.owners[0]?.phone || viewingTenant.latestInvitation?.phone || viewingTenant.phone ? (
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="font-semibold text-[#283128] flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                          <span>{viewingTenant.owners[0]?.phone || viewingTenant.latestInvitation?.phone || viewingTenant.phone}</span>
                        </span>
                        <a
                          href={`https://wa.me/${(viewingTenant.owners[0]?.phone || viewingTenant.latestInvitation?.phone || viewingTenant.phone || '').replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[11px] font-semibold border border-emerald-300 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Message on WhatsApp</span>
                        </a>
                      </div>
                    ) : (
                      <span className="text-[#65705F] italic">No phone number recorded</span>
                    )}
                  </div>
                </div>

                {/* Reset Password Action for Active Customer */}
                {viewingTenant.owners[0] && (
                  <div className="pt-2.5 border-t border-[#DDD8C9]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#283128] flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-[#3F6B3A]" />
                        <span>Password Assistance</span>
                      </span>
                      <span className="text-[11px] text-[#65705F]">
                        If this customer forgot their password, generate a secure 24-hr link for them to set a new one.
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleGenerateResetLink(viewingTenant.owners[0].userId, viewingTenant.owners[0].name)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
                    >
                      {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                      <span>Send Password Reset Link</span>
                    </button>
                  </div>
                )}

                {/* Generated Reset Link Banner */}
                {resetLink && (
                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-800" />
                        <span>Password Reset Link for {resetLink.userName} (Valid for 24 hours)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setResetLink(null)}
                        className="text-amber-800 hover:text-amber-950 p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={resetLink.url}
                        className="w-full text-xs font-mono px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-amber-950 select-all"
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(resetLink.url)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors shadow-2xs"
                      >
                        {copiedToken === resetLink.url ? (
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

                    {(viewingTenant.owners[0]?.phone || viewingTenant.phone) && (
                      <div className="pt-1 flex items-center justify-end">
                        <a
                          href={`https://wa.me/${(viewingTenant.owners[0]?.phone || viewingTenant.phone || '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${resetLink.userName}, here is your secure link to set your new password for Groundnut Business OS (valid for 24 hours): ${resetLink.url}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold transition-colors shadow-2xs"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Share Link via WhatsApp</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Login Invitation & Usage Status Card */}
              {(() => {
                const isAccepted = Boolean(viewingTenant.owners.length > 0 || viewingTenant.latestInvitation?.isAccepted)
                const joinedDate = viewingTenant.owners[0]?.joinedAt || viewingTenant.latestInvitation?.acceptedAt
                const inviteUrl = viewingTenant.latestInvitation?.token
                  ? `${typeof window !== 'undefined' ? window.location.origin : ''}/accept-invitation?token=${viewingTenant.latestInvitation.token}`
                  : null

                if (isAccepted) {
                  const daysActive = joinedDate
                    ? Math.max(0, Math.floor((currentTimestamp - new Date(joinedDate).getTime()) / (1000 * 60 * 60 * 24)))
                    : 0

                  return (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                          <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                            Active Customer (Invitation Accepted)
                          </h4>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                          {daysActive === 0 ? 'Joined Today' : `Using for ${daysActive} day${daysActive > 1 ? 's' : ''}`}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[11px] text-emerald-800 block font-medium">Using System Since</span>
                          <span className="font-bold text-emerald-950 text-sm flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-emerald-700" />
                            {joinedDate
                              ? new Date(joinedDate).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Active'}
                          </span>
                        </div>

                        <div>
                          <span className="text-[11px] text-emerald-800 block font-medium">Onboarded Members</span>
                          <span className="font-bold text-emerald-950 text-sm mt-0.5 block">
                            {viewingTenant.membersCount} active user{viewingTenant.membersCount === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-emerald-800 leading-relaxed bg-emerald-100/60 p-2.5 rounded-lg border border-emerald-200">
                        Customer has successfully completed account onboarding and has active, isolated access to purchases, inventory, sales, milling operations, and reports.
                      </p>
                    </div>
                  )
                }

                return (
                  <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-700" />
                        <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                          Invitation Pending Acceptance
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                        Awaiting First Sign-In
                      </span>
                    </div>

                    <p className="text-xs text-amber-900 leading-relaxed">
                      The customer has been provisioned but has not activated their login yet. Share the invitation link below with them to set up their password.
                    </p>

                    {inviteUrl ? (
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold text-amber-900">
                          Direct Customer Login Invitation Link:
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            readOnly
                            value={inviteUrl}
                            className="w-full text-xs font-mono px-3 py-2 bg-white border border-amber-300 rounded-lg text-amber-950 select-all"
                            onClick={(e) => (e.target as HTMLInputElement).select()}
                          />
                          <button
                            type="button"
                            onClick={() => handleCopy(inviteUrl)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors shadow-2xs"
                          >
                            {copiedToken === inviteUrl ? (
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

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-amber-800">
                          <span>
                            {viewingTenant.latestInvitation?.expiresAt
                              ? `Valid until: ${new Date(viewingTenant.latestInvitation.expiresAt).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })}`
                              : 'Expires in 7 days'}
                          </span>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleResendInvite(viewingTenant.id)}
                            className="inline-flex items-center gap-1 text-amber-900 font-bold hover:underline cursor-pointer"
                          >
                            <RefreshCw className={cn('w-3 h-3', isPending && 'animate-spin')} />
                            <span>Regenerate Fresh 7-Day Link</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-amber-800 italic">No active invite token found.</span>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleResendInvite(viewingTenant.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-700 text-white rounded-lg text-xs font-semibold cursor-pointer hover:bg-amber-800 shadow-2xs"
                        >
                          <RefreshCw className={cn('w-3.5 h-3.5', isPending && 'animate-spin')} />
                          <span>Generate Fresh Invitation</span>
                        </button>
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* Workspace Bag Standards & Alert Thresholds */}
              <div className="bg-white border border-[#DDD8C9] rounded-xl p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-[#283128] uppercase tracking-wider">
                  Workspace Standards & Rules
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 bg-[#F7F4EA] rounded-lg">
                    <span className="text-[10px] text-[#65705F] block font-semibold">Raw Groundnut Ref</span>
                    <span className="font-bold text-[#3F6B3A] text-sm">
                      {viewingTenant.rawBagWeightKg} KG / bag
                    </span>
                  </div>
                  <div className="p-2.5 bg-[#F7F4EA] rounded-lg">
                    <span className="text-[10px] text-[#65705F] block font-semibold">Processed Kernel Ref</span>
                    <span className="font-bold text-[#C8943D] text-sm">
                      {viewingTenant.processedBagWeightKg} KG / bag
                    </span>
                  </div>
                  <div className="p-2.5 bg-[#F7F4EA] rounded-lg col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-[#65705F] block font-semibold">Low Stock Threshold</span>
                    <span className="font-bold text-[#283128] text-sm">
                      {viewingTenant.lowStockThresholdBags ? `${viewingTenant.lowStockThresholdBags} Bags` : 'Not Set'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Discreet Workspace Deletion Zone */}
              <div className="pt-2 border-t border-[#DDD8C9]/80 flex items-center justify-between text-xs">
                {viewingTenant.id === 'tenant-primary-001' ? (
                  <span className="text-[11px] text-[#65705F] italic">
                    Primary business organization (protected from deletion)
                  </span>
                ) : (
                  <>
                    <span className="text-[11px] text-[#65705F]">
                      Danger zone:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingTenant
                        setViewingTenant(null)
                        setDeleteTarget(target)
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-rose-700 hover:text-white hover:bg-rose-600 rounded-lg text-xs font-semibold transition-colors cursor-pointer border border-rose-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Workspace</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-[#F7F4EA] border-t border-[#DDD8C9] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  setViewingTenant(null)
                  setResetLink(null)
                }}
                className="px-4 py-2 text-xs font-semibold text-[#283128] bg-white border border-[#DDD8C9] hover:bg-[#DDD8C9]/20 rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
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
