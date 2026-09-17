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

interface EditContactModalProps {
  contact: Contact
}

const relationshipOptions: { id: ContactType; label: string; desc: string }[] = [
  { id: 'FARMER', label: 'Farmer', desc: 'Groundnut grower' },
  { id: 'BROKER', label: 'Broker', desc: 'Village intermediary' },
  { id: 'TRADER', label: 'Trader', desc: 'Raw / processed trader' },
  { id: 'CUSTOMER', label: 'Customer', desc: 'B2B kernel buyer' },
  { id: 'BOTH', label: 'Both', desc: 'Buys & sells stock' },
  { id: 'EXTERNAL_MILL', label: 'External Mill', desc: 'Job-work decortication mill' },
]

export function EditContactModal({ contact }: EditContactModalProps) {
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
      setError('Contact name is required.')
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
        <span>Edit Contact</span>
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
                  <h3 className="text-base font-bold text-[#283128]">Edit Contact Details</h3>
                  <p className="text-xs text-[#65705F]">
                    Update contact info, party name, and classification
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
                  Full Name / Party Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramu Farmer, Lakshmi Mill..."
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
                  Relationship Type *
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
                    Phone Number (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <Phone className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                    Village / Town / Location (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Kadiri Village"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <MapPin className="w-3.5 h-3.5 text-[#65705F] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1">
                  Notes & Preferences (Optional)
                </label>
                <div className="relative">
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Preferred decortication mill, charges ₹35/bag..."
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
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#345830] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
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
