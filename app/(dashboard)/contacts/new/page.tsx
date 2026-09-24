'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { createContactAction } from '@/modules/contacts/actions'
import { ArrowLeft, UserPlus, Phone, MapPin } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'

export default function NewContactPage() {
  const { t } = useTranslation()
  const [state, formAction, isPending] = useActionState(createContactAction, null)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-4">
        <Link
          href="/contacts"
          className="p-2 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-[#3F6B3A]" />
            <span>{t('contacts.addNewContact')}</span>
          </h1>
          <p className="text-xs text-[#65705F] mt-0.5">{t('contacts.subtitle')}</p>
        </div>
      </div>

      {/* Global Error Banner */}
      {state?.error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <span className="font-semibold">Error: </span>
          {state.error}
        </div>
      )}

      {/* Contact Form */}
      <form action={formAction} className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-5">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
            {t('contacts.fullNameParty')} <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            name="name"
            required
            placeholder={t('contacts.namePlaceholder')}
            className="w-full px-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          {state?.fieldErrors?.name && (
            <p className="mt-1 text-xs text-rose-600">{state.fieldErrors.name[0]}</p>
          )}
        </div>

        {/* Contact Relationship Type Selection */}
        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
            {t('contacts.relationshipType')} <span className="text-rose-600">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'FARMER', label: t('contacts.typeFarmer'), desc: t('contacts.descFarmer') },
              { id: 'BROKER', label: t('contacts.typeBroker'), desc: t('contacts.descBroker') },
              { id: 'TRADER', label: t('contacts.typeTrader'), desc: t('contacts.descTrader') },
              { id: 'CUSTOMER', label: t('contacts.typeCustomer'), desc: t('contacts.descCustomer') },
              { id: 'BOTH', label: t('contacts.typeBoth'), desc: t('contacts.descBoth') },
              { id: 'EXTERNAL_MILL', label: t('contacts.typeExternalMill'), desc: t('contacts.descExternalMill') },
            ].map((item) => (
              <label
                key={item.id}
                className="relative flex flex-col p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] hover:border-[#3F6B3A] cursor-pointer transition-all has-[:checked]:border-[#3F6B3A] has-[:checked]:bg-[#EBF2E8]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#283128]">{item.label}</span>
                  <input
                    type="radio"
                    name="contactType"
                    value={item.id}
                    defaultChecked={item.id === 'FARMER'}
                    className="accent-[#3F6B3A] w-4 h-4 cursor-pointer"
                  />
                </div>
                <span className="text-[10px] text-[#65705F] mt-1">{item.desc}</span>
              </label>
            ))}
          </div>
          {state?.fieldErrors?.contactType && (
            <p className="mt-1 text-xs text-rose-600">{state.fieldErrors.contactType[0]}</p>
          )}
        </div>

        {/* Phone & Location Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Phone Number */}
          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
              {t('contacts.contactPhone')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <Phone className="w-4 h-4" />
              </div>
              <input
                type="tel"
                name="phone"
                placeholder={t('contacts.phonePlaceholder')}
                className="w-full pl-10 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
              />
            </div>
            {state?.fieldErrors?.phone && (
              <p className="mt-1 text-xs text-rose-600">{state.fieldErrors.phone[0]}</p>
            )}
          </div>

          {/* Location / Village */}
          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
              {t('contacts.villageTownLocation')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <MapPin className="w-4 h-4" />
              </div>
              <input
                type="text"
                name="location"
                placeholder={t('contacts.locationPlaceholder')}
                className="w-full pl-10 pr-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
              />
            </div>
            {state?.fieldErrors?.location && (
              <p className="mt-1 text-xs text-rose-600">{state.fieldErrors.location[0]}</p>
            )}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
            {t('contacts.notes')}
          </label>
          <textarea
            name="notes"
            rows={3}
            placeholder={t('contacts.notesPlaceholder')}
            className="w-full px-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          {state?.fieldErrors?.notes && (
            <p className="mt-1 text-xs text-rose-600">{state.fieldErrors.notes[0]}</p>
          )}
        </div>

        {/* Submit Actions */}
        <div className="pt-4 border-t border-[#DDD8C9] flex items-center justify-end gap-3">
          <Link
            href="/contacts"
            className="px-5 py-2.5 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] font-bold rounded-xl text-sm transition-colors border border-[#DDD8C9] cursor-pointer"
          >
            {t('common.cancel')}
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {isPending ? t('contacts.savingContact') : t('contacts.saveContact')}
          </button>
        </div>
      </form>
    </div>
  )
}
