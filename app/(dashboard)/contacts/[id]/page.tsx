import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getContactById } from '@/modules/contacts/queries'
import { deleteContactAction } from '@/modules/contacts/actions'
import {
  ArrowLeft,
  Phone,
  MapPin,
  FileText,
  Calendar,
  Trash2,
  Edit,
  UserCheck,
  ShoppingBag,
  Tag,
  IndianRupee,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface ContactDetailPageProps {
  params: Promise<{
    id: string
  }>
}

const typeBadgeStyles: Record<string, string> = {
  FARMER: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  BROKER: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  TRADER: 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]',
  CUSTOMER: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  BOTH: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
}

export default async function ContactDetailPage({ params }: ContactDetailPageProps) {
  const { id } = await params
  const contact = await getContactById(id)

  if (!contact) {
    notFound()
  }

  async function handleDelete() {
    'use server'
    await deleteContactAction(id)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/contacts"
            className="p-2 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#283128]">{contact.name}</h1>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase',
                  typeBadgeStyles[contact.contactType] || 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]'
                )}
              >
                {contact.contactType}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              Contact ID: <code className="text-[#65705F]/80">{contact.id}</code>
            </p>
          </div>
        </div>

        {/* Delete Contact Form */}
        <form action={handleDelete}>
          <button
            type="submit"
            className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </form>
      </div>

      {/* Main Info Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Contact Info Details */}
        <div className="md:col-span-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#3F6B3A]" />
            <span>Contact Information</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Phone */}
            <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] font-extrabold text-[#65705F] uppercase">Phone Number</p>
              {contact.phone ? (
                <a
                  href={`tel:${contact.phone}`}
                  className="text-base font-bold text-[#3F6B3A] hover:underline flex items-center gap-2 mt-1"
                >
                  <Phone className="w-4 h-4" />
                  <span>{contact.phone}</span>
                </a>
              ) : (
                <p className="text-sm text-[#65705F]/60 mt-1">No phone number added</p>
              )}
            </div>

            {/* Location */}
            <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] font-extrabold text-[#65705F] uppercase">Location / Village</p>
              {contact.location ? (
                <p className="text-base font-semibold text-[#283128] flex items-center gap-2 mt-1">
                  <MapPin className="w-4 h-4 text-[#65705F]" />
                  <span>{contact.location}</span>
                </p>
              ) : (
                <p className="text-sm text-[#65705F]/60 mt-1">No location added</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9] space-y-1">
            <p className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#65705F]" />
              <span>Notes & Preferences</span>
            </p>
            <p className="text-sm text-[#283128] leading-relaxed">
              {contact.notes || <span className="text-[#65705F]/60 italic">No notes added.</span>}
            </p>
          </div>

          <div className="text-xs text-[#65705F] flex items-center gap-2 pt-2 border-t border-[#DDD8C9]">
            <Calendar className="w-4 h-4 text-[#65705F]" />
            <span>Registered on {new Date(contact.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
        </div>

        {/* Linked Financial & Transaction Summary (Placeholder for Phase 2 & 4) */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9]">
              Transaction History
            </h2>

            <div className="mt-4 space-y-3">
              <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#3F6B3A]" />
                  <span className="text-xs text-[#283128]">Purchases</span>
                </div>
                <span className="text-xs font-bold text-[#65705F]">Phase 2</span>
              </div>

              <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#C8943D]" />
                  <span className="text-xs text-[#283128]">Sales</span>
                </div>
                <span className="text-xs font-bold text-[#65705F]">Phase 4</span>
              </div>

              <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
                  <span className="text-xs text-[#283128]">Outstanding Balance</span>
                </div>
                <span className="text-xs font-bold text-[#283128]">₹0</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#65705F] pt-3 border-t border-[#DDD8C9] text-center">
            Transactions linked to this contact will automatically appear here once Phase 2 (Purchases) and Phase 4 (Sales) are active.
          </p>
        </div>
      </div>
    </div>
  )
}
