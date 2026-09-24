import Link from 'next/link'
import { getContacts, getContactCounts, type Contact } from '@/modules/contacts/queries'
import { ContactType } from '@/modules/contacts/rules'
import {
  Users,
  Search,
  UserPlus,
  Phone,
  MapPin,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getTranslations } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'

const typeBadgeStyles: Record<string, string> = {
  FARMER: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  BROKER: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  TRADER: 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]',
  CUSTOMER: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
  BOTH: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  EXTERNAL_MILL: 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]',
}

interface ContactsPageProps {
  searchParams: Promise<{
    search?: string
    type?: string
  }>
}

export default async function ContactsPage({ searchParams }: ContactsPageProps) {
  const { t } = await getTranslations()
  const params = await searchParams
  const search = params.search || ''
  const selectedType = (params.type as ContactType | 'ALL') || 'ALL'

  const [contacts, counts] = await Promise.all([
    getContacts({ search, contactType: selectedType }),
    getContactCounts(),
  ])

  const tabs: { label: string; value: ContactType | 'ALL'; count: number }[] = [
    { label: t('contacts.allContacts'), value: 'ALL', count: counts.ALL },
    { label: t('contacts.farmers'), value: 'FARMER', count: counts.FARMER },
    { label: t('contacts.brokers'), value: 'BROKER', count: counts.BROKER },
    { label: t('contacts.traders'), value: 'TRADER', count: counts.TRADER },
    { label: t('contacts.customers'), value: 'CUSTOMER', count: counts.CUSTOMER },
    { label: t('contacts.both'), value: 'BOTH', count: counts.BOTH },
    { label: t('contacts.externalMills'), value: 'EXTERNAL_MILL', count: counts.EXTERNAL_MILL },
  ]

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-[#3F6B3A]" />
            <span>{t('contacts.title')}</span>
          </h1>
          <p className="text-sm text-[#65705F] mt-1">
            {t('contacts.subtitle')}
          </p>
        </div>
        <Link
          href="/contacts/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t('contacts.addNewContact')}</span>
        </Link>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-4">
        {/* Search Input Form */}
        <form method="GET" action="/contacts" className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#65705F]">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder={t('contacts.searchPlaceholder')}
            className="w-full pl-11 pr-24 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm transition-all"
          />
          {selectedType !== 'ALL' && <input type="hidden" name="type" value={selectedType} />}
          <button
            type="submit"
            className="absolute right-2 top-2 bottom-2 px-3 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] font-bold rounded-lg text-xs transition-colors border border-[#DDD8C9] cursor-pointer"
          >
            {t('common.search')}
          </button>
        </form>

        {/* Contact Type Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-t border-[#DDD8C9] pt-3">
          <Filter className="w-4 h-4 text-[#65705F] shrink-0 mr-1" />
          {tabs.map((tab) => {
            const isActive = selectedType === tab.value
            return (
              <Link
                key={tab.value}
                href={`/contacts?${new URLSearchParams({
                  ...(search ? { search } : {}),
                  ...(tab.value !== 'ALL' ? { type: tab.value } : {}),
                }).toString()}`}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5',
                  isActive
                    ? 'bg-[#3F6B3A] text-white shadow-xs'
                    : 'bg-[#F7F4EA] text-[#283128] hover:bg-[#EBF2E8] hover:text-[#3F6B3A] border border-[#DDD8C9]'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-md text-[10px] font-extrabold',
                    isActive ? 'bg-white/20 text-white' : 'bg-[#FFFDF7] text-[#65705F]'
                  )}
                >
                  {tab.count}
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Contacts List Output */}
      {contacts.length === 0 ? (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-12 text-center space-y-3">
          <Users className="w-12 h-12 text-[#65705F]/60 mx-auto" />
          <h3 className="text-lg font-bold text-[#283128]">{t('contacts.emptyContacts')}</h3>
          <p className="text-sm text-[#65705F] max-w-sm mx-auto">
            {search || selectedType !== 'ALL'
              ? 'Try adjusting your search criteria or category filter.'
              : 'Get started by creating your first farmer, broker, or customer contact record.'}
          </p>
          <div className="pt-2">
            <Link
              href="/contacts/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-bold rounded-xl text-sm transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('contacts.addNewContact')}</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile View: Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {contacts.map((contact: Contact) => (
              <Link
                key={contact.id}
                href={`/contacts/${contact.id}`}
                className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl p-4 shadow-xs hover:border-[#3F6B3A] transition-all flex items-center justify-between gap-3 group"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#283128] text-base truncate">{contact.name}</span>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase shrink-0',
                        typeBadgeStyles[contact.contactType] || 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]'
                      )}
                    >
                      {contact.contactType}
                    </span>
                  </div>

                  {contact.phone && (
                    <p className="text-xs text-[#283128] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                      <span>{contact.phone}</span>
                    </p>
                  )}

                  {contact.location && (
                    <p className="text-xs text-[#65705F] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#65705F] shrink-0" />
                      <span className="truncate">{contact.location}</span>
                    </p>
                  )}
                </div>
                <ChevronRight className="w-5 h-5 text-[#65705F] group-hover:text-[#3F6B3A] transition-colors shrink-0" />
              </Link>
            ))}
          </div>

          {/* Desktop View: Clean Table */}
          <div className="hidden md:block bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-[#283128] min-w-[720px]">
              <thead className="bg-[#F7F4EA] text-xs font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3.5 px-4">{t('contacts.contactName')}</th>
                  <th className="py-3.5 px-4">{t('contacts.contactType')}</th>
                  <th className="py-3.5 px-4">{t('contacts.contactPhone')}</th>
                  <th className="py-3.5 px-4">{t('contacts.contactLocation')}</th>
                  <th className="py-3.5 px-4">{t('contacts.notes')}</th>
                  <th className="py-3.5 px-4 text-right">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {contacts.map((contact: Contact) => (
                  <tr key={contact.id} className="hover:bg-[#F7F4EA]/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-[#283128]">
                      <Link href={`/contacts/${contact.id}`} className="hover:text-[#3F6B3A]">
                        {contact.name}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          'px-2.5 py-1 rounded-md text-xs font-bold border uppercase inline-block',
                          typeBadgeStyles[contact.contactType] || 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]'
                        )}
                      >
                        {contact.contactType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#283128]">
                      {contact.phone ? (
                        <a href={`tel:${contact.phone}`} className="hover:text-[#3F6B3A] flex items-center gap-1.5 font-medium">
                          <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                          <span>{contact.phone}</span>
                        </a>
                      ) : (
                        <span className="text-[#65705F]/60">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#283128]">
                      {contact.location ? (
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#65705F]" />
                          <span>{contact.location}</span>
                        </span>
                      ) : (
                        <span className="text-[#65705F]/60">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#65705F] max-w-xs truncate">
                      {contact.notes || <span className="text-[#65705F]/60">—</span>}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/contacts/${contact.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#3F6B3A] hover:text-[#2F562C]"
                      >
                        <span>{t('common.view')}</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
      )}
    </div>
  )
}
