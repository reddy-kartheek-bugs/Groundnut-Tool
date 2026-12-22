import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { getContactById } from '@/modules/contacts/queries'
import { getPurchases, getFarmerProcurementProfile } from '@/modules/procurement/queries'
import { getSales } from '@/modules/sales/queries'
import { getTranslations } from '@/lib/i18n/server'
import DeleteContactButton from './delete-contact-button'
import { EditContactModal } from './edit-contact-modal'
import { FarmerProcurementProfile } from './farmer-procurement-profile'
import { ContactFollowUpCard } from './contact-follow-up-card'
import { ShareStatementButton } from '@/components/contacts/share-statement-button'
import {
  ArrowLeft,
  Phone,
  MapPin,
  FileText,
  Calendar,
  UserCheck,
  ShoppingBag,
  Tag,
  IndianRupee,
  Factory,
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
  EXTERNAL_MILL: 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]',
}

export default async function ContactDetailPage({ params }: ContactDetailPageProps) {
  const { id } = await params
  const { t, locale } = await getTranslations()
  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'
  const contact = await getContactById(id)

  if (!contact) {
    notFound()
  }

  const { tenantId, role } = await getTenantContext()
  const isAdmin = role === 'ADMIN'

  const [purchases, sales, processings, farmerProfile, purchasePayments, contactTasks, tenant] = await Promise.all([
    getPurchases({ supplierId: id }),
    getSales({ customerId: id }),
    db.processing.findMany({
      where: {
        tenantId,
        OR: [
          { externalMillContactId: id },
          { externalMillName: { equals: contact.name, mode: 'insensitive' } },
        ],
      },
      orderBy: { processingDate: 'desc' },
    }),
    getFarmerProcurementProfile(id),
    db.purchasePayment.findMany({
      where: {
        tenantId,
        purchase: { supplierId: id },
      },
      include: { purchase: { select: { purchaseNumber: true } } },
      orderBy: { paymentDate: 'desc' },
      take: 10,
    }),
    db.task.findMany({
      where: {
        tenantId,
        relatedContactId: id,
        status: { not: 'DONE' },
      },
      orderBy: { dueDate: 'asc' },
    }),
    contact.tenantId
      ? db.tenant.findUnique({
          where: { id: contact.tenantId },
          select: { name: true, upiId: true },
        })
      : Promise.resolve(null),
  ])

  const totalPurchaseAmount = purchases.reduce((acc, p) => acc + Number(p.totalAmount), 0)
  const totalPurchaseDue = purchases.reduce((acc, p) => acc + Number(p.amountDue), 0)

  const totalSalesAmount = sales.reduce((acc, s) => acc + Number(s.totalAmount), 0)
  const totalSalesPaid = sales.reduce((acc, s) => acc + Number(s.amountPaid || 0), 0)
  const totalSalesDue = Math.max(0, Math.round((totalSalesAmount - totalSalesPaid) * 100) / 100)
  const customerCreditBalance = Math.max(0, Math.round((totalSalesPaid - totalSalesAmount) * 100) / 100)

  const totalProcessingCost = processings.reduce((acc, pr) => acc + Number(pr.processingCost || 0), 0)

  const isFarmer = contact.contactType === 'FARMER' || contact.contactType === 'BROKER'
  const statementTotal = isFarmer ? totalPurchaseAmount : totalSalesAmount
  const statementPaid = isFarmer ? (totalPurchaseAmount - totalPurchaseDue) : totalSalesPaid
  const statementDue = isFarmer ? totalPurchaseDue : totalSalesDue

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                {contact.contactType === 'FARMER'
                  ? t('contacts.typeFarmer')
                  : contact.contactType === 'BROKER'
                  ? t('contacts.typeBroker')
                  : contact.contactType === 'TRADER'
                  ? t('contacts.typeTrader')
                  : contact.contactType === 'CUSTOMER'
                  ? t('contacts.typeCustomer')
                  : contact.contactType === 'BOTH'
                  ? t('contacts.typeBoth')
                  : t('contacts.typeExternalMill')}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('contacts.contactIdLabel')} <code className="text-[#65705F]/80">{contact.id}</code>
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {(isAdmin || Boolean(contact.shareToken)) && (
            <ShareStatementButton
              contactId={contact.id}
              contactName={contact.name}
              contactPhone={contact.phone}
              contactType={contact.contactType}
              totalAmount={statementTotal}
              totalPaid={statementPaid}
              netDue={statementDue}
              businessName={tenant?.name}
              upiId={tenant?.upiId}
              initialToken={contact.shareToken}
              canCreateShareToken={isAdmin}
            />
          )}
          <EditContactModal contact={contact} />
          <DeleteContactButton contactId={contact.id} contactName={contact.name} />
        </div>
      </div>

      {/* Main Info Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Contact Info Details */}
        <div className="md:col-span-2 bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9] flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('contacts.contactInformation')}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Phone */}
            <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] font-extrabold text-[#65705F] uppercase">{t('contacts.contactPhone')}</p>
              {contact.phone ? (
                <a
                  href={`tel:${contact.phone}`}
                  className="text-base font-bold text-[#3F6B3A] hover:underline flex items-center gap-2 mt-1"
                >
                  <Phone className="w-4 h-4" />
                  <span>{contact.phone}</span>
                </a>
              ) : (
                <p className="text-sm text-[#65705F]/60 mt-1">{t('contacts.noPhoneNumberAdded')}</p>
              )}
            </div>

            {/* Location */}
            <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
              <p className="text-[10px] font-extrabold text-[#65705F] uppercase">{t('contacts.locationVillage')}</p>
              {contact.location ? (
                <p className="text-base font-semibold text-[#283128] flex items-center gap-2 mt-1">
                  <MapPin className="w-4 h-4 text-[#65705F]" />
                  <span>{contact.location}</span>
                </p>
              ) : (
                <p className="text-sm text-[#65705F]/60 mt-1">{t('contacts.noLocationAdded')}</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9] space-y-1">
            <p className="text-[10px] font-extrabold text-[#65705F] uppercase flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#65705F]" />
              <span>{t('contacts.notesAndPreferences')}</span>
            </p>
            <p className="text-sm text-[#283128] leading-relaxed">
              {contact.notes || <span className="text-[#65705F]/60 italic">{t('contacts.noNotesAdded')}</span>}
            </p>
          </div>

          <div className="text-xs text-[#65705F] flex items-center gap-2 pt-2 border-t border-[#DDD8C9]">
            <Calendar className="w-4 h-4 text-[#65705F]" />
            <span>
              {t('contacts.registeredOn', {
                date: new Date(contact.createdAt).toLocaleDateString(dateLocale, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }),
              })}
            </span>
          </div>
        </div>

        {/* Linked Financial & Transaction Summary */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9]">
              {t('contacts.transactionHistory')}
            </h2>

            <div className="mt-4 space-y-3">
              {/* Purchases summary */}
              <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#3F6B3A]" />
                  <span className="text-xs font-semibold text-[#283128]">{t('contacts.purchasesTab')}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-[#283128]">
                    {t('contacts.ordersCount', { count: purchases.length })}
                  </span>
                  {purchases.length > 0 && (
                    <p className="text-[10px] text-[#65705F]">
                      ₹{totalPurchaseAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              </div>

              {/* Sales summary */}
              <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#C8943D]" />
                  <span className="text-xs font-semibold text-[#283128]">{t('contacts.salesTab')}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-[#283128]">
                    {t('contacts.salesCount', { count: sales.length })}
                  </span>
                  {sales.length > 0 && (
                    <p className="text-[10px] text-[#65705F]">
                      ₹{totalSalesAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              </div>

              {/* Milling summary */}
              {(contact.contactType === 'EXTERNAL_MILL' || processings.length > 0) && (
                <div className="p-3 bg-[#FAF4E6] rounded-xl border border-[#E8D5AC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Factory className="w-4 h-4 text-[#8A5A32]" />
                    <span className="text-xs font-semibold text-[#283128]">{t('contacts.millingJobsTab')}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-[#283128]">
                      {t('contacts.millingBatchesCount', { count: processings.length })}
                    </span>
                    {totalProcessingCost > 0 && (
                      <p className="text-[10px] text-[#65705F]">
                        ₹{totalProcessingCost.toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Balance Summary */}
              {totalPurchaseDue > 0 && (
                <div className="p-3 bg-[#FAF4E6] rounded-xl border border-[#E8D5AC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#C8943D]" />
                    <div>
                      <p className="text-xs font-bold text-[#8C6418]">{t('contacts.weOwePayable')}</p>
                      <p className="text-[10px] text-[#8C6418]/70">{t('contacts.pendingToPaySupplier')}</p>
                    </div>
                  </div>
                  <span className="text-sm font-black text-[#8C6418]">
                    ₹{totalPurchaseDue.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {totalSalesDue > 0 && (
                <div className="p-3 bg-[#EBF2E8] rounded-xl border border-[#C6DCC3] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
                    <div>
                      <p className="text-xs font-bold text-[#3F6B3A]">{t('contacts.theyOweReceivable')}</p>
                      <p className="text-[10px] text-[#3F6B3A]/70">{t('contacts.outstandingCustomerBalance')}</p>
                    </div>
                  </div>
                  <span className="text-sm font-black text-[#3F6B3A]">
                    ₹{totalSalesDue.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {customerCreditBalance > 0 && (
                <div className="p-3 bg-[#FAF4E6] rounded-xl border border-[#D9AD55] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#8C6418]" />
                    <div>
                      <p className="text-xs font-bold text-[#8C6418]">Customer Credit / Advance</p>
                      <p className="text-[10px] text-[#65705F]">Excess paid or returns available</p>
                    </div>
                  </div>
                  <span className="text-sm font-black text-[#8C6418]">
                    ₹{customerCreditBalance.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              {totalPurchaseDue === 0 && totalSalesDue === 0 && customerCreditBalance === 0 && (
                <div className="p-3 bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#65705F]" />
                    <span className="text-xs text-[#283128]">{t('contacts.outstandingBalance')}</span>
                  </div>
                  <span className="text-xs font-bold text-[#65705F]">{t('contacts.allSettled')}</span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#DDD8C9] flex flex-col gap-2">
            {sales.length > 0 && (
              <Link
                href={`/sales?search=${encodeURIComponent(contact.name)}`}
                className="text-xs font-bold text-[#3F6B3A] hover:underline text-center"
              >
                {t('contacts.viewAllSalesFor', { name: contact.name })}
              </Link>
            )}
            {purchases.length > 0 && (
              <Link
                href={`/purchases?search=${encodeURIComponent(contact.name)}`}
                className="text-xs font-bold text-[#65705F] hover:underline text-center"
              >
                {t('contacts.viewAllPurchasesFor', { name: contact.name })}
              </Link>
            )}
            {processings.length > 0 && (
              <Link
                href={`/processing`}
                className="text-xs font-bold text-[#8A5A32] hover:underline text-center"
              >
                {t('contacts.viewMillingJobsFor', { name: contact.name })}
              </Link>
            )}
            {sales.length === 0 && purchases.length === 0 && processings.length === 0 && (
              <p className="text-[11px] text-[#65705F] text-center italic">
                {t('contacts.noTransactionsYet')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Payment Follow-up & Due Dates Section */}
      <ContactFollowUpCard
        contactId={contact.id}
        contactName={contact.name}
        contactType={contact.contactType}
        promisedPaymentDate={contact.promisedPaymentDate ? contact.promisedPaymentDate.toISOString() : null}
        nextFollowUpDate={contact.nextFollowUpDate ? contact.nextFollowUpDate.toISOString() : null}
        outstandingReceivable={totalSalesDue}
        outstandingPayable={totalPurchaseDue}
        outstandingSales={sales
          .filter((s) => Number(s.amountDue) > 0)
          .map((s) => ({
            id: s.id,
            number: s.saleNumber,
            date: s.saleDate instanceof Date ? s.saleDate.toISOString() : String(s.saleDate),
            totalAmount: Number(s.totalAmount),
            amountPaid: Number(s.amountPaid),
            amountDue: Number(s.amountDue),
            paymentStatus: s.paymentStatus,
            promisedPaymentDate: s.promisedPaymentDate
              ? new Date(s.promisedPaymentDate).toISOString()
              : null,
          }))}
        outstandingPurchases={purchases
          .filter((p) => Number(p.amountDue) > 0)
          .map((p) => ({
            id: p.id,
            number: p.purchaseNumber,
            date: p.purchaseDate instanceof Date ? p.purchaseDate.toISOString() : String(p.purchaseDate),
            totalAmount: Number(p.totalAmount),
            amountPaid: Number(p.amountPaid),
            amountDue: Number(p.amountDue),
            paymentStatus: p.paymentStatus,
            promisedPaymentDate: p.promisedPaymentDate
              ? new Date(p.promisedPaymentDate).toISOString()
              : null,
          }))}
        recentPayments={[
          ...sales.flatMap((s) =>
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (s.payments || []).map((p: any) => ({
              id: p.id,
              paymentDate: p.paymentDate instanceof Date ? p.paymentDate.toISOString() : String(p.paymentDate),
              amount: Number(p.amount),
              paymentMethod: p.paymentMethod,
              billNumber: s.saleNumber,
              notes: p.notes,
            }))
          ),
          ...purchasePayments.map((p) => ({
            id: p.id,
            paymentDate: p.paymentDate.toISOString(),
            amount: Number(p.amount),
            paymentMethod: p.paymentMethod,
            billNumber: p.purchase.purchaseNumber,
            notes: p.notes,
          })),
        ].sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime())}
        followUpTasks={contactTasks.map((t) => ({
          id: t.id,
          title: t.title,
          dueDate: t.dueDate.toISOString(),
          priority: t.priority,
          status: t.status,
          notes: t.notes,
        }))}
      />

      {/* Dedicated Farmer Procurement Intelligence Profile */}
      {farmerProfile && (farmerProfile.totalPurchases > 0 || contact.contactType === 'FARMER' || contact.contactType === 'BOTH') && (
        <FarmerProcurementProfile profile={farmerProfile} t={t} locale={locale} />
      )}
    </div>
  )
}
