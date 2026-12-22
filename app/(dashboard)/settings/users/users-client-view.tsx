'use client'

import { useState } from 'react'
import {
  Users,
  UserPlus,
  ShieldCheck,
  UserCheck,
  KeyRound,
  Edit2,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  Eye,
  EyeOff,
  Settings,
  Trash2,
  Copy,
  Check,
} from 'lucide-react'
import { SafeUser } from '@/modules/users/queries'
import {
  createUserAction,
  updateUserAction,
  resetPasswordAction,
  toggleUserStatusAction,
  deleteUserAction,
  UserActionState,
} from '@/modules/users/actions'
import { generatePasswordResetLinkAction } from '@/modules/auth/password-reset'
import { SettingsSubnav } from '@/components/settings-subnav'
import { useTranslation } from '@/lib/i18n/context'

interface UsersClientViewProps {
  users: SafeUser[]
  currentUserId: string
  currentUserEmail: string
}

export function UsersClientView({
  users: initialUsers,
  currentUserId,
  currentUserEmail,
}: UsersClientViewProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'
  const dateLocale = isTe ? 'te-IN' : 'en-IN'
  const [users, setUsers] = useState<SafeUser[]>(initialUsers)

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false)
  const [isDisableConfirmOpen, setIsDisableConfirmOpen] = useState(false)
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  // Selected user for Edit / Reset Password / Status Toggle
  const [selectedUser, setSelectedUser] = useState<SafeUser | null>(null)

  // Form states
  const [formLoading, setFormLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formSuccess, setFormSuccess] = useState<string | null>(null)

  // Create User Form fields
  const [createName, setCreateName] = useState('')
  const [createEmail, setCreateEmail] = useState('')
  const [createPassword, setCreatePassword] = useState('')
  const [createRole, setCreateRole] = useState<'ADMIN' | 'DATA_ENTRY'>('DATA_ENTRY')
  const [createIsActive, setCreateIsActive] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  // Edit User Form fields
  const [editName, setEditName] = useState('')
  const [editRole, setEditRole] = useState<'ADMIN' | 'DATA_ENTRY'>('DATA_ENTRY')
  const [editIsActive, setEditIsActive] = useState(true)

  // Reset Password fields
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [resetLink, setResetLink] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isGeneratingLink, setIsGeneratingLink] = useState(false)

  // Derived counts
  const totalUsers = users.length
  const adminCount = users.filter((u) => u.role === 'ADMIN' && u.isActive).length
  const staffCount = users.filter((u) => u.role === 'DATA_ENTRY').length
  const activeCount = users.filter((u) => u.isActive).length

  // Handlers
  const openCreateModal = () => {
    setCreateName('')
    setCreateEmail('')
    setCreatePassword('')
    setCreateRole('DATA_ENTRY')
    setCreateIsActive(true)
    setFormError(null)
    setFormSuccess(null)
    setShowPassword(false)
    setIsCreateOpen(true)
  }

  const openEditModal = (user: SafeUser) => {
    setSelectedUser(user)
    setEditName(user.name)
    setEditRole(user.role)
    setEditIsActive(user.isActive)
    setFormError(null)
    setFormSuccess(null)
    setIsEditOpen(true)
  }

  const openResetPasswordModal = (user: SafeUser) => {
    setSelectedUser(user)
    setNewPassword('')
    setConfirmPassword('')
    setFormError(null)
    setFormSuccess(null)
    setShowNewPassword(false)
    setResetLink(null)
    setCopiedLink(false)
    setIsResetPasswordOpen(true)
  }

  const handleGenerateLink = async () => {
    if (!selectedUser) return
    setIsGeneratingLink(true)
    setFormError(null)
    const res = await generatePasswordResetLinkAction(selectedUser.id)
    setIsGeneratingLink(false)
    if (res.success && res.resetUrl) {
      setResetLink(`${window.location.origin}${res.resetUrl}`)
    } else {
      setFormError(res.error || 'Failed to generate reset link.')
    }
  }

  const openDisableConfirmModal = (user: SafeUser) => {
    setSelectedUser(user)
    setFormError(null)
    setIsDisableConfirmOpen(true)
  }

  const openDeleteConfirmModal = (user: SafeUser) => {
    setSelectedUser(user)
    setFormError(null)
    setIsDeleteConfirmOpen(true)
  }

  const handleDeleteUser = async () => {
    if (!selectedUser) return
    setFormLoading(true)
    setFormError(null)

    const res = await deleteUserAction(selectedUser.id)
    setFormLoading(false)

    if (res.error) {
      setFormError(res.error)
    } else {
      setUsers((prev) => prev.filter((u) => u.id !== selectedUser.id))
      setIsDeleteConfirmOpen(false)
      setFormSuccess(`User ${selectedUser.name} (${selectedUser.email}) was removed from your business workspace.`)
    }
  }

  // Handle Create User Submit
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormLoading(true)
    setFormError(null)
    setFormSuccess(null)

    const formData = new FormData()
    formData.append('name', createName)
    formData.append('email', createEmail)
    formData.append('password', createPassword)
    formData.append('role', createRole)
    formData.append('isActive', String(createIsActive))

    const res: UserActionState = await createUserAction(null, formData)
    setFormLoading(false)

    if (res.error) {
      setFormError(res.error)
    } else if (res.fieldErrors) {
      const firstKey = Object.keys(res.fieldErrors)[0]
      setFormError(res.fieldErrors[firstKey]?.[0] || 'Validation error.')
    } else if (res.user) {
      const created: SafeUser = {
        id: res.user.id,
        name: res.user.name,
        email: res.user.email,
        role: res.user.role as 'ADMIN' | 'DATA_ENTRY',
        isActive: res.user.isActive,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      setUsers((prev) => [created, ...prev])
      setIsCreateOpen(false)
      setFormSuccess(`User ${created.name} (${created.email}) created successfully.`)
    }
  }

  // Handle Edit User Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) return

    setFormLoading(true)
    setFormError(null)

    const formData = new FormData()
    formData.append('id', selectedUser.id)
    formData.append('name', editName)
    formData.append('role', editRole)
    formData.append('isActive', editIsActive ? 'true' : 'false')

    const res: UserActionState = await updateUserAction(null, formData)
    setFormLoading(false)

    if (res.error) {
      setFormError(res.error)
    } else if (res.fieldErrors) {
      const firstKey = Object.keys(res.fieldErrors)[0]
      setFormError(res.fieldErrors[firstKey]?.[0] || 'Validation error.')
    } else if (res.user) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUser.id
            ? {
                ...u,
                name: res.user!.name,
                role: res.user!.role as 'ADMIN' | 'DATA_ENTRY',
                isActive: res.user!.isActive,
                updatedAt: new Date(),
              }
            : u
        )
      )
      setIsEditOpen(false)
      setFormSuccess(`User ${res.user.name} updated successfully.`)
    }
  }

  // Handle Reset Password Submit
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) return

    if (
      newPassword.length < 8 ||
      newPassword.length > 100 ||
      !/^(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)
    ) {
      setFormError('Password must be 8-100 characters with at least one letter and one number.')
      return
    }

    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    setFormLoading(true)
    setFormError(null)

    const formData = new FormData()
    formData.append('id', selectedUser.id)
    formData.append('newPassword', newPassword)

    const res: UserActionState = await resetPasswordAction(null, formData)
    setFormLoading(false)

    if (res.error) {
      setFormError(res.error)
    } else if (res.success) {
      setIsResetPasswordOpen(false)
      setFormSuccess(
        `Password for ${selectedUser.name} has been reset. Active sessions for this user have been invalidated.`
      )
    }
  }

  // Handle Toggle Status Direct Execution
  const handleToggleStatus = async (user: SafeUser) => {
    setFormLoading(true)
    const res = await toggleUserStatusAction(user.id)
    setFormLoading(false)

    if (!res.success) {
      setFormError(res.error || 'Failed to update user status.')
      setIsDisableConfirmOpen(false)
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, isActive: res.isActive ?? !u.isActive } : u
        )
      )
      setIsDisableConfirmOpen(false)
      setFormSuccess(
        `User ${user.name} is now ${res.isActive ? 'Active' : 'Disabled'}.`
      )
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <SettingsSubnav activeAdminCount={totalUsers} />

      {/* Header with Title and Create Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-[#3F6B3A]" />
            <span>{t('users.title')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('users.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-sm font-bold shadow-xs transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('users.createNewUser')}</span>
        </button>
      </div>

      {/* Notification Banners */}
      {formSuccess && (
        <div className="p-3.5 rounded-xl bg-[#3F6B3A]/10 border border-[#3F6B3A]/25 text-[#3F6B3A] text-xs font-bold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{formSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormSuccess(null)}
            className="text-[#3F6B3A] hover:text-[#2F562C]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {formError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
          <button
            type="button"
            onClick={() => setFormError(null)}
            className="text-red-700 hover:text-red-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block">
            {t('users.totalUsers')}
          </span>
          <span className="text-2xl font-bold text-[#283128] mt-1 block">
            {totalUsers}
          </span>
        </div>
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-[#3F6B3A] uppercase tracking-wider block">
            {t('users.activeAdmins')}
          </span>
          <span className="text-2xl font-bold text-[#3F6B3A] mt-1 block">
            {adminCount}
          </span>
        </div>
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-sky-700 uppercase tracking-wider block">
            {t('users.staffDataEntry')}
          </span>
          <span className="text-2xl font-bold text-sky-700 mt-1 block">
            {staffCount}
          </span>
        </div>
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold text-[#C8943D] uppercase tracking-wider block">
            {t('users.activeAccounts')}
          </span>
          <span className="text-2xl font-bold text-[#C8943D] mt-1 block">
            {activeCount}
          </span>
        </div>
      </div>

      {/* User List Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#FAF7EE]/50">
          <h2 className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('users.registeredAccounts')} ({users.length})</span>
          </h2>
          <span className="text-xs text-[#65705F]">
            {t('users.hashedNotice')}
          </span>
        </div>

        {users.length === 0 ? (
          <div className="p-8 text-center text-[#65705F] text-sm">
            {t('users.noUsersFound')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDD8C9] bg-[#F7F4EA]/40 text-[11px] font-bold text-[#65705F] uppercase tracking-wider">
                  <th className="py-3 px-4">{t('users.thUser')}</th>
                  <th className="py-3 px-4">{t('users.thRole')}</th>
                  <th className="py-3 px-4">{t('users.thStatus')}</th>
                  <th className="py-3 px-4">{t('users.thCreatedDate')}</th>
                  <th className="py-3 px-4 text-right">{t('users.thActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60 text-xs text-[#283128]">
                {users.map((u) => {
                  const isCurrentUser = u.id === currentUserId || u.email === currentUserEmail
                  const isLastAdmin = u.role === 'ADMIN' && u.isActive && adminCount <= 1

                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-[#F7F4EA]/30 transition-colors ${
                        !u.isActive ? 'opacity-70 bg-stone-50/60' : ''
                      }`}
                    >
                      {/* Name & Email */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                              u.role === 'ADMIN'
                                ? 'bg-[#3F6B3A]/15 text-[#3F6B3A]'
                                : 'bg-sky-100 text-sky-700'
                            }`}
                          >
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 font-bold text-[#283128]">
                              <span>{u.name}</span>
                              {isCurrentUser && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] bg-[#3F6B3A] text-white font-bold tracking-wider">
                                  {t('users.youBadge')}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#65705F] block font-mono">
                              {u.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        {u.role === 'ADMIN' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3F6B3A]/10 text-[#3F6B3A] border border-[#3F6B3A]/20 font-bold text-[11px]">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#3F6B3A]" />
                            <span>{t('users.adminOwner')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 font-bold text-[11px]">
                            <UserCheck className="w-3.5 h-3.5 text-sky-600" />
                            <span>{t('users.staffDataEntryRole')}</span>
                          </span>
                        )}
                      </td>

                      {/* Active Status Badge */}
                      <td className="py-3.5 px-4">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            <span>{t('users.activeBadge')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 border border-stone-300 font-bold text-[10px] uppercase tracking-wider">
                            <Lock className="w-3 h-3 text-stone-500" />
                            <span>{t('users.disabledBadge')}</span>
                          </span>
                        )}
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-4 text-[#65705F] font-mono text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString(dateLocale, {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {/* Edit User Button */}
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="p-1.5 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] border border-transparent hover:border-[#DDD8C9] transition-colors"
                            title={t('users.editUserTitle')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Reset Password Button */}
                          <button
                            type="button"
                            onClick={() => openResetPasswordModal(u)}
                            className="p-1.5 rounded-lg text-[#65705F] hover:text-[#3F6B3A] hover:bg-[#3F6B3A]/10 border border-transparent hover:border-[#3F6B3A]/20 transition-colors"
                            title={t('users.resetPasswordTitle')}
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {/* Enable / Disable Button */}
                          {u.isActive ? (
                            <button
                              type="button"
                              disabled={isLastAdmin}
                              onClick={() => openDisableConfirmModal(u)}
                              className={`p-1.5 rounded-lg border transition-colors ${
                                isLastAdmin
                                  ? 'opacity-30 cursor-not-allowed text-stone-400 border-transparent'
                                  : 'text-rose-600 hover:text-rose-800 hover:bg-rose-50 border-transparent hover:border-rose-200'
                              }`}
                              title={
                                isLastAdmin
                                  ? t('users.cannotDisableLastAdmin')
                                  : t('users.disableUserTitle')
                              }
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-colors"
                              title={t('users.enableUserTitle')}
                            >
                              <Unlock className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {!isCurrentUser && !isLastAdmin && (
                            <button
                              type="button"
                              onClick={() => openDeleteConfirmModal(u)}
                              className="p-1.5 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                              title={t('users.deleteUserTitle')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Role Explanations Notice */}
      <div className="p-4 rounded-2xl bg-[#F7F4EA] border border-[#DDD8C9] text-xs space-y-2">
        <h3 className="font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
          <Settings className="w-3.5 h-3.5 text-[#3F6B3A]" />
          <span>{t('users.rolePermissionsTitle')}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[#65705F]">
          <div>
            <span className="font-bold text-[#3F6B3A]">{t('users.adminOwner')}:</span> {t('users.adminDesc')}
          </div>
          <div>
            <span className="font-bold text-sky-700">{t('users.staffDataEntryRole')}:</span> {t('users.staffDesc')}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. CREATE USER MODAL */}
      {/* ========================================================================= */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#FAF7EE]">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#3F6B3A]" />
                <h3 className="font-bold text-sm text-[#283128]">{t('users.modalCreateTitle')}</h3>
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
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.fullName')}
                </label>
                <input
                  type="text"
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder={t('users.fullNamePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20"
                />
              </div>

              {/* Login Email */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.loginEmail')}
                </label>
                <input
                  type="email"
                  required
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                  placeholder={t('users.loginEmailPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.initialPassword')}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={100}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder={t('users.initialPasswordPlaceholder')}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#65705F] hover:text-[#283128]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.systemRole')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateRole('DATA_ENTRY')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      createRole === 'DATA_ENTRY'
                        ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                        : 'border-[#DDD8C9] bg-white hover:bg-[#F7F4EA]/50'
                    }`}
                  >
                    <div className="font-bold text-xs text-sky-800 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{t('users.staffRoleTitle')}</span>
                    </div>
                    <span className="text-[10px] text-[#65705F] mt-0.5 block">
                      {t('users.staffRoleDesc')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreateRole('ADMIN')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      createRole === 'ADMIN'
                        ? 'border-[#3F6B3A] bg-[#3F6B3A]/10 ring-1 ring-[#3F6B3A]'
                        : 'border-[#DDD8C9] bg-white hover:bg-[#F7F4EA]/50'
                    }`}
                  >
                    <div className="font-bold text-xs text-[#3F6B3A] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{t('users.adminRoleTitle')}</span>
                    </div>
                    <span className="text-[10px] text-[#65705F] mt-0.5 block">
                      {t('users.adminRoleDesc')}
                    </span>
                  </button>
                </div>
              </div>

              {/* Active Status */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={createIsActive}
                  onChange={(e) => setCreateIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A]"
                />
                <span className="text-xs font-medium text-[#283128]">
                  {t('users.activeImmediately')}
                </span>
              </label>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
                >
                  {t('users.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {formLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('users.saveCreateUser')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. EDIT USER MODAL */}
      {/* ========================================================================= */}
      {isEditOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#FAF7EE]">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[#3F6B3A]" />
                <h3 className="font-bold text-sm text-[#283128]">
                  {t('users.modalEditTitle', { name: selectedUser.name })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="text-[#65705F] hover:text-[#283128]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Login Email Display (read-only) */}
              <div>
                <label className="block text-xs font-bold text-[#65705F] uppercase tracking-wider mb-1">
                  {t('users.loginIdentifier')}
                </label>
                <input
                  type="text"
                  disabled
                  value={selectedUser.email}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-sm text-[#65705F] font-mono cursor-not-allowed"
                />
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.fullName')}
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20"
                />
              </div>

              {/* Role Selection */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.roleAssignment')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditRole('DATA_ENTRY')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      editRole === 'DATA_ENTRY'
                        ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                        : 'border-[#DDD8C9] bg-white hover:bg-[#F7F4EA]/50'
                    }`}
                  >
                    <div className="font-bold text-xs text-sky-800 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{t('users.staffRoleTitle')}</span>
                    </div>
                    <span className="text-[10px] text-[#65705F] mt-0.5 block">
                      {t('users.staffRoleDesc')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditRole('ADMIN')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      editRole === 'ADMIN'
                        ? 'border-[#3F6B3A] bg-[#3F6B3A]/10 ring-1 ring-[#3F6B3A]'
                        : 'border-[#DDD8C9] bg-white hover:bg-[#F7F4EA]/50'
                    }`}
                  >
                    <div className="font-bold text-xs text-[#3F6B3A] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{t('users.adminRoleTitle')}</span>
                    </div>
                    <span className="text-[10px] text-[#65705F] mt-0.5 block">
                      {t('users.adminRoleDesc')}
                    </span>
                  </button>
                </div>
              </div>

              {/* Active Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={editIsActive}
                  onChange={(e) => setEditIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A]"
                />
                <span className="text-xs font-medium text-[#283128]">
                  {t('users.accountIsActive')}
                </span>
              </label>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
                >
                  {t('users.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {formLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('users.saveChanges')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. RESET PASSWORD MODAL */}
      {/* ========================================================================= */}
      {isResetPasswordOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#FAF7EE]">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#3F6B3A]" />
                <h3 className="font-bold text-sm text-[#283128]">
                  {t('users.modalResetTitle', { name: selectedUser.name })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsResetPasswordOpen(false)}
                className="text-[#65705F] hover:text-[#283128]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="p-5 space-y-4">
              <p className="text-xs text-[#65705F]">
                {t('users.resetPasswordWarning')}
              </p>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.newPasswordMin')}
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={100}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('users.newPasswordPlaceholder')}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#65705F] hover:text-[#283128]"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('users.confirmNewPassword')}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={100}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('users.confirmNewPasswordPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20"
                />
              </div>

              {/* Or Send Link via WhatsApp/SMS */}
              <div className="pt-2 border-t border-[#DDD8C9] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#283128]">{t('users.preferSendingLink')}</span>
                  <button
                    type="button"
                    disabled={isGeneratingLink}
                    onClick={handleGenerateLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#3F6B3A]/10 hover:bg-[#3F6B3A]/20 text-[#3F6B3A] rounded-lg text-xs font-semibold cursor-pointer border border-[#3F6B3A]/20 transition-colors"
                  >
                    {isGeneratingLink ? <Loader2 className="w-3 h-3 animate-spin" /> : <KeyRound className="w-3 h-3" />}
                    <span>{t('users.generateResetLink')}</span>
                  </button>
                </div>

                {resetLink && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl space-y-2 animate-in fade-in">
                    <span className="text-[11px] font-bold text-amber-900 block">
                      {t('users.shareLinkWith', { name: selectedUser.name })}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={resetLink}
                        className="w-full text-xs font-mono px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-amber-950 select-all"
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(resetLink)
                          setCopiedLink(true)
                          setTimeout(() => setCopiedLink(false), 2000)
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer shadow-2xs"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedLink ? t('users.copied') : t('users.copy')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsResetPasswordOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
                >
                  {t('users.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-4 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {formLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('users.resetSavePassword')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. DISABLE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {isDisableConfirmOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xl w-full max-w-md overflow-hidden p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#283128]">
                  {t('users.modalDisableTitle', { name: selectedUser.name })}
                </h3>
                <span className="text-xs text-[#65705F] block">{selectedUser.email}</span>
              </div>
            </div>

            <p className="text-xs text-[#65705F] leading-relaxed">
              {t('users.disableWarning')}
            </p>

            <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] text-[11px] text-[#65705F]">
              <strong className="text-[#283128]">{t('reports.thSourceObligation')}:</strong> {t('users.auditableNotice')}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDisableConfirmOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors"
              >
                {t('users.cancel')}
              </button>
              <button
                type="button"
                disabled={formLoading}
                onClick={() => handleToggleStatus(selectedUser)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {formLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t('users.confirmDisable')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. DELETE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {isDeleteConfirmOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-rose-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#283128]">
                  {t('users.modalDeleteTitle', { name: selectedUser.name })}
                </h3>
                <span className="text-xs text-[#65705F] block font-mono">{selectedUser.email}</span>
              </div>
            </div>

            <p className="text-xs text-[#283128] leading-relaxed">
              {t('users.deleteQuestion', { name: selectedUser.name })}
            </p>

            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <span>⚠️ {t('users.immediateRevocation')}</span>
              </p>
              <p className="text-[11px] leading-snug">
                {t('users.deleteNotice')}
              </p>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#DDD8C9]/60">
              <button
                type="button"
                disabled={formLoading}
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#65705F] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
              >
                {t('users.cancel')}
              </button>
              <button
                type="button"
                disabled={formLoading}
                onClick={handleDeleteUser}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {formLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t('users.deleting')}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t('users.deleteUser')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
