'use client'

import { useState, useMemo } from 'react'
import {
  Tag,
  Plus,
  Star,
  Edit2,
  Archive,
  RotateCcw,
  Search,
  Scale,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import {
  createVarietyAction,
  updateVarietyAction,
  setDefaultVarietyAction,
  toggleVarietyStatusAction,
} from '@/modules/varieties/actions'
import type { VarietyItem, VarietyUsageStats } from '@/modules/varieties/types'

interface VarietiesClientViewProps {
  varieties: VarietyItem[]
  usageStats: Record<string, VarietyUsageStats>
}

export function VarietiesClientView({ varieties: initialVarieties, usageStats }: VarietiesClientViewProps) {
  const { t } = useTranslation()
  const [varieties, setVarieties] = useState<VarietyItem[]>(initialVarieties)
  const [search, setSearch] = useState('')
  const [filterActive, setFilterActive] = useState<'ALL' | 'ACTIVE' | 'ARCHIVED'>('ALL')

  // Modal State
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [isDefault, setIsDefault] = useState(false)
  const [isActive, setIsActive] = useState(true)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Derived KPI metrics
  const activeCount = useMemo(() => varieties.filter((v) => v.isActive).length, [varieties])
  const defaultVariety = useMemo(() => varieties.find((v) => v.isDefault)?.name || 'K6 (Kadiri-6)', [varieties])

  // Filtered varieties
  const filteredVarieties = useMemo(() => {
    return varieties.filter((v) => {
      if (filterActive === 'ACTIVE' && !v.isActive) return false
      if (filterActive === 'ARCHIVED' && v.isActive) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchName = v.name.toLowerCase().includes(q)
        const matchCode = v.code?.toLowerCase().includes(q)
        const matchDesc = v.description?.toLowerCase().includes(q)
        if (!matchName && !matchCode && !matchDesc) return false
      }
      return true
    })
  }, [varieties, filterActive, search])

  const openCreateModal = () => {
    setEditingId(null)
    setName('')
    setCode('')
    setDescription('')
    setIsDefault(false)
    setIsActive(true)
    setError(null)
    setModalOpen(true)
  }

  const openEditModal = (v: VarietyItem) => {
    setEditingId(v.id)
    setName(v.name)
    setCode(v.code || '')
    setDescription(v.description || '')
    setIsDefault(v.isDefault)
    setIsActive(v.isActive)
    setError(null)
    setModalOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setLoading(true)
    setError(null)

    const fd = new FormData()
    fd.append('name', name.trim())
    if (code.trim()) fd.append('code', code.trim())
    if (description.trim()) fd.append('description', description.trim())
    fd.append('isDefault', isDefault ? 'true' : 'false')
    fd.append('isActive', isActive ? 'true' : 'false')

    if (editingId) {
      fd.append('id', editingId)
      const res = await updateVarietyAction(null, fd)
      setLoading(false)
      if (res?.error) {
        setError(res.error)
      } else {
        setVarieties((prev) =>
          prev.map((v) =>
            v.id === editingId
              ? {
                  ...v,
                  name: name.trim(),
                  code: code.trim() || null,
                  description: description.trim() || null,
                  isDefault,
                  isActive,
                }
              : isDefault
              ? { ...v, isDefault: false }
              : v
          )
        )
        setModalOpen(false)
      }
    } else {
      const res = await createVarietyAction(null, fd)
      setLoading(false)
      if (res?.error) {
        setError(res.error)
      } else if (res?.variety) {
        const newV: VarietyItem = {
          id: res.variety.id,
          tenantId: null,
          name: res.variety.name,
          code: res.variety.code,
          description: description.trim() || null,
          isDefault: res.variety.isDefault,
          isActive: true,
          sortOrder: 50,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        setVarieties((prev) => (newV.isDefault ? [newV, ...prev.map((v) => ({ ...v, isDefault: false }))] : [newV, ...prev]))
        setModalOpen(false)
      }
    }
  }

  async function handleSetDefault(varietyId: string) {
    const res = await setDefaultVarietyAction(varietyId)
    if (res?.success) {
      setVarieties((prev) =>
        prev.map((v) => ({
          ...v,
          isDefault: v.id === varietyId,
          isActive: v.id === varietyId ? true : v.isActive,
        }))
      )
    }
  }

  async function handleToggleStatus(varietyId: string, currentActive: boolean) {
    const newActive = !currentActive
    if (!newActive && confirm(t('varieties.deleteConfirm'))) {
      const res = await toggleVarietyStatusAction(varietyId, false)
      if (res?.success) {
        setVarieties((prev) =>
          prev.map((v) => (v.id === varietyId ? { ...v, isActive: false, isDefault: false } : v))
        )
      }
    } else if (newActive) {
      const res = await toggleVarietyStatusAction(varietyId, true)
      if (res?.success) {
        setVarieties((prev) => prev.map((v) => (v.id === varietyId ? { ...v, isActive: true } : v)))
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('varieties.activeVarietiesCount')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#283128] mt-1">{activeCount}</div>
          <div className="text-xs text-[#65705F] mt-0.5">
            {varieties.length} {t('varieties.allVarieties').toLowerCase()}
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('varieties.defaultBadge')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#FAF4E6] text-[#C8943D] flex items-center justify-center">
              <Star className="w-4 h-4 fill-current" />
            </div>
          </div>
          <div className="text-lg font-black text-[#283128] mt-1 truncate">{defaultVariety}</div>
          <div className="text-xs text-[#C8943D] font-semibold mt-0.5">
            {t('varieties.isDefault')}
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              {t('varieties.totalKg')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#FAF8F2] text-[#8A5A32] flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#3F6B3A] mt-1">
            {Object.values(usageStats)
              .reduce((sum, u) => sum + u.currentStockKg, 0)
              .toLocaleString('en-IN')}{' '}
            <span className="text-xs text-[#65705F] font-semibold">kg</span>
          </div>
          <div className="text-xs text-[#65705F] mt-0.5">
            {t('varieties.linkedStock')}
          </div>
        </div>
      </div>

      {/* Main Section Header with Search & Add Button */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF8F2]">
          <div className="flex flex-1 items-center gap-2 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#65705F]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
            </div>

            <div className="flex items-center gap-1 bg-[#F7F4EA] p-1 rounded-xl border border-[#DDD8C9] text-xs font-semibold shrink-0">
              <button
                type="button"
                onClick={() => setFilterActive('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  filterActive === 'ALL' ? 'bg-white text-[#283128] shadow-2xs' : 'text-[#65705F]'
                }`}
              >
                {t('common.all')}
              </button>
              <button
                type="button"
                onClick={() => setFilterActive('ACTIVE')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  filterActive === 'ACTIVE' ? 'bg-white text-[#3F6B3A] shadow-2xs font-bold' : 'text-[#65705F]'
                }`}
              >
                {t('varieties.active')}
              </button>
              <button
                type="button"
                onClick={() => setFilterActive('ARCHIVED')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  filterActive === 'ARCHIVED' ? 'bg-white text-[#8A5A32] shadow-2xs font-bold' : 'text-[#65705F]'
                }`}
              >
                {t('varieties.archived')}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3F6B3A] hover:bg-[#33562E] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t('varieties.addNew')}</span>
          </button>
        </div>

        {/* Varieties Table */}
        {filteredVarieties.length === 0 ? (
          <div className="p-12 text-center text-[#65705F] space-y-2">
            <Tag className="w-8 h-8 mx-auto text-[#DDD8C9]" />
            <p className="text-sm font-semibold">{t('varieties.noVarietiesFound')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">Def</th>
                  <th className="py-3 px-4">{t('varieties.varietyName')}</th>
                  <th className="py-3 px-4">{t('varieties.varietyCode')}</th>
                  <th className="py-3 px-4">{t('varieties.description')}</th>
                  <th className="py-3 px-4 text-right">{t('varieties.linkedStock')}</th>
                  <th className="py-3 px-4 text-right">{t('varieties.linkedPurchases')}</th>
                  <th className="py-3 px-4 text-center">{t('varieties.status')}</th>
                  <th className="py-3 px-4 text-right">{t('varieties.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {filteredVarieties.map((v) => {
                  const stat = usageStats[v.name.trim()]
                  return (
                    <tr key={v.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleSetDefault(v.id)}
                          title={v.isDefault ? t('varieties.defaultBadge') : t('varieties.setAsDefault')}
                          className={`p-1 rounded-md transition-colors cursor-pointer ${
                            v.isDefault ? 'text-[#C8943D]' : 'text-gray-300 hover:text-[#C8943D]'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${v.isDefault ? 'fill-current' : ''}`} />
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#283128] flex items-center gap-1.5">
                          <span>{v.name}</span>
                          {v.isDefault && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                              DEFAULT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono font-semibold text-[#65705F]">
                        {v.code ? (
                          <span className="px-2 py-0.5 bg-[#FAF8F2] border border-[#DDD8C9] rounded-md">
                            {v.code}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#65705F] max-w-xs truncate">
                        {v.description || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-[#3F6B3A]">
                        {stat && stat.currentStockKg > 0 ? (
                          <div>
                            <div>{stat.currentStockKg.toLocaleString('en-IN')} kg</div>
                            <div className="text-[10px] font-normal text-[#65705F]">
                              ({stat.currentStockBags.toLocaleString('en-IN')} bgs)
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs font-normal text-[#65705F]">0 kg</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-medium text-[#283128]">
                        {stat && stat.totalPurchasesCount > 0 ? (
                          <div>
                            <span className="font-bold">{stat.totalPurchasesCount}</span>
                            <span className="text-[#65705F] ml-1">
                              ({stat.totalPurchasedKg.toLocaleString('en-IN')} kg)
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#65705F]">0</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {v.isActive ? (
                          <span className="inline-flex px-2 py-0.5 text-[10px] font-bold rounded-md bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                            ACTIVE
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 text-[10px] font-bold rounded-md bg-[#F7F4EA] text-[#65705F] border border-[#DDD8C9]">
                            ARCHIVED
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
                            title={t('varieties.editVariety')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(v.id, v.isActive)}
                            className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-lg transition-colors cursor-pointer"
                            title={v.isActive ? t('varieties.archive') : t('varieties.unarchive')}
                          >
                            {v.isActive ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                          </button>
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

      {/* CREATE / EDIT VARIETY MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#3F6B3A]" />
                <h3 className="text-base font-bold text-[#283128]">
                  {editingId ? t('varieties.editVariety') : t('varieties.addNew')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('varieties.varietyName')}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('varieties.varietyNamePlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('varieties.varietyCode')}
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t('varieties.varietyCodePlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('varieties.description')}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('varieties.descriptionPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A]"
                  />
                  <span className="font-semibold text-[#283128]">{t('varieties.isDefault')}</span>
                </label>

                {editingId && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 rounded text-[#3F6B3A] focus:ring-[#3F6B3A]"
                    />
                    <span className="font-semibold text-[#283128]">{t('varieties.active')}</span>
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading || !name.trim()}
                  className="px-5 py-2 bg-[#3F6B3A] hover:bg-[#33562E] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{loading ? t('varieties.saving') : t('varieties.saveVariety')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
