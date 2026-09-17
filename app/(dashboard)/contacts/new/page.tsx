'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { createContactAction } from '@/modules/contacts/actions'
import { ArrowLeft, UserPlus, Phone, MapPin } from 'lucide-react'

export default function NewContactPage() {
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
            <span>Add New Contact</span>
          </h1>
          <p className="text-xs text-[#65705F] mt-0.5">Register a farmer, broker, trader, or customer</p>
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
            Full Name / Party Name <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            name="name"
            required
            placeholder="e.g. Farmer Ramu, Lakshmi Traders"
            className="w-full px-4 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          {state?.fieldErrors?.name && (
            <p className="mt-1 text-xs text-rose-600">{state.fieldErrors.name[0]}</p>
          )}
        </div>

        {/* Contact Relationship Type Selection */}
        <div>
          <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-2">
            Relationship Type <span className="text-rose-600">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'FARMER', label: 'Farmer', desc: 'Groundnut grower' },
              { id: 'BROKER', label: 'Broker', desc: 'Village intermediary' },
              { id: 'TRADER', label: 'Trader', desc: 'Raw / processed trader' },
              { id: 'CUSTOMER', label: 'Customer', desc: 'B2B kernel buyer' },
              { id: 'BOTH', label: 'Both', desc: 'Buys & sells stock' },
              { id: 'EXTERNAL_MILL', label: 'External Mill', desc: 'Job-work decortication mill' },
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
              Phone Number
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <Phone className="w-4 h-4" />
              </div>
              <input
                type="tel"
                name="phone"
                placeholder="e.g. 9876543210"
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
              Village / Town / Location
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
                <MapPin className="w-4 h-4" />
              </div>
              <input
                type="text"
                name="location"
                placeholder="e.g. Anantapur Village"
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
            Notes / Observations
          </label>
          <textarea
            name="notes"
            rows={3}
            placeholder="Optional notes e.g., preferred payment terms, quality preferences..."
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
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="px-6 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            {isPending ? 'Saving Contact...' : 'Save Contact'}
          </button>
        </div>
      </form>
    </div>
  )
}
