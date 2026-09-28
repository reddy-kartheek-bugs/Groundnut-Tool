'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Edit3,
  User,
  Phone,
  MapPin,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react'
import { updateContactAction } from '@/modules/contacts/actions'
import { Contact, ContactType } from '@/modules/contacts/rules'
import { useTranslation } from '@/lib/i18n/context'

interface EditContactModalProps {
  contact: Contact
}

export function EditContactModal({ contact }: EditContactModalProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)

  const [name, setName] = useState(contact.name)
  const [phone, setPhone] = useState(contact.phone || '')
  const [location, setLocation] = useState(contact.location || '')
  const [contactType, setContactType] = useState<ContactType>(contact.contactType)
  const [notes, setNotes] = useState(contact.notes || '')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})

  const relationshipOptions: { id: ContactType; label: string; desc: string }[] = [
    { id: 'FARMER', label: t.contacts.typeFarmer, desc: t.contacts.descFarmer },
    { id: 'BROKER', label: t.contacts.typeBroker, desc: t.contacts.descBroker },
    { id: 'TRADER', label: t.contacts.typeTrader, desc: t.contacts.descTrader },
    { id: 'CUSTOMER', label: t.contacts.typeCustomer, desc: t.contacts.descCustomer },
    { id: 'BOTH', label: t.contacts.typeBoth, desc: t.contacts.descBoth },
    { id: 'EXTERNAL_MILL', label: t.contacts.typeExternalMill, desc: t.contacts.descExternalMill },
  ]

  function openModal() {
    setName(contact.name)
    setPhone(contact.phone || '')
    setLocation(contact.location || '')
    setContactType(contact.contactType)
    setNotes(contact.notes || '')
    setError(null)
    setFieldErrors({})
    setIsOpen(true)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    if (!name.trim()) {
      setError(t.contacts.contactNameRequired)
      return
    }

    setLoading(true)

    const formData = new FormData()
    formData.append('name', name.trim())
    if (phone.trim()) formData.append('phone', phone.trim())
    if (location.trim()) formData.append('location', location.trim())
    formData.append('contactType', contactType)
    if (notes.trim()) formData.append('notes', notes.trim())

    const res = await updateContactAction(contact.id, null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
      if (res.fieldErrors) setFieldErrors(res.fieldErrors)
    } else {
      setIsOpen(false)
      router.refresh()
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] border border-[#DDD8C9] text-xs font-bold text-[#283128] rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Edit3 className="w-4 h-4 text-[#3F6B3A]" />
        <span>{t.contacts.editContact}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in overflow-y-auto">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 my-8 text-left">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#EBF2E8] text-[#3F6B3A]">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#283128]">{t.contacts.editContactDetails}</h3>
                  <p className="text-xs text-[#65705F]">
                    {t.contacts.editContactSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-[#FDF2F2] border border-[#F4C7C7] rounded-xl flex items-center gap-2.5 text-xs text-[#B94A4A] font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t.contacts.fullNameParty} *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.contacts.namePlaceholder}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs font-semibold text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                  <User className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                </div>
                {fieldErrors.name && (
                  <p className="text-[11px] text-[#B94A4A] mt-0.5">{fieldErrors.name[0]}</p>
                )}
              </div>

              {/* Relationship Type Selection */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
                  {t.contacts.relationshipType} *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {relationshipOptions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setContactType(item.id)}
                      className={`p-2.5 rounded-xl border text-left flex flex-col transition-all cursor-pointer ${
                        contactType === item.id
                          ? 'border-[#3F6B3A] bg-[#EBF2E8] text-[#283128] ring-2 ring-[#3F6B3A]/20'
                          : 'border-[#DDD8C9] bg-white text-[#65705F] hover:bg-[#F7F4EA]'
                      }`}
                    >
                      <span className="text-xs font-bold text-[#283128]">{item.label}</span>
                      <span className="text-[10px] text-[#65705F] mt-0.5">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Phone & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {t.contacts.phoneNumberOptional}
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.contacts.phonePlaceholder}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <Phone className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    {t.contacts.locationOptional}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={t.contacts.locationPlaceholder}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <MapPin className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t.contacts.notesAndPreferencesOptional}
                </label>
                <div className="relative">
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.contacts.notesPlaceholder}
                    className="w-full p-2.5 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD8C9] text-xs font-bold text-[#65705F] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#345830] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{t.contacts.savingChanges}</span>
                    </>
                  ) : (
                    <span>{t.contacts.saveChanges}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
