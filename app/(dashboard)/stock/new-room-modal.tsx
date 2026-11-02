'use client'

import { useState } from 'react'
import { Plus, X, Building2 } from 'lucide-react'
import { createStorageLocationAction } from '@/modules/inventory/actions'
import { useTranslation } from '@/lib/i18n/context'

export function NewRoomModal() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    const res = await createStorageLocationAction(null, formData)

    setLoading(false)

    if (res?.error) {
      setError(res.error)
    } else if (res?.fieldErrors?.name?.[0]) {
      setError(res.fieldErrors.name[0])
    } else {
      setIsOpen(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#33562E] font-medium text-sm transition-colors shadow-xs cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        {t('stock.addStorageRoom')}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 w-full max-w-md shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center border border-[#C6DCC3]">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#283128]">{t('stock.newStorageLocation')}</h3>
                  <p className="text-xs text-[#65705F]">{t('stock.newStorageLocationDesc')}</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 rounded-lg hover:bg-[#F7F4EA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3.5 text-xs rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0] font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                  {t('stock.roomLocationName')}
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder={t('stock.roomLocationPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#283128] uppercase tracking-wider mb-1.5">
                  {t('stock.roomDescriptionNotes')}
                </label>
                <textarea
                  name="description"
                  rows={3}
                  placeholder={t('stock.roomDescriptionPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#65705F] hover:text-[#283128] rounded-xl hover:bg-[#F7F4EA] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#3F6B3A] hover:bg-[#33562E] rounded-xl shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? t('common.loading') : t('stock.saveStorageRoom')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
