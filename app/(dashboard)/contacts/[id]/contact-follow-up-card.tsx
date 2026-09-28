'use client'

import Link from 'next/link'
import {
  CalendarClock,
  CalendarCheck,
  AlertCircle,
  Clock,
  Calendar,
  Tag,
  ShoppingBag,
  IndianRupee,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { UpdatePromisedDateModal } from '@/components/money/update-promised-date-modal'
import { CreateFollowUpTaskModal } from '@/components/money/create-follow-up-task-modal'
import { RecordPaymentModal as CustomerPaymentModal } from '@/app/(dashboard)/sales/[id]/record-payment-modal'
import SupplierPaymentModal from '@/app/(dashboard)/purchases/[id]/record-payment-modal'
import { calculateDueDateStatus, calculateFollowUpStatus, DueDateStatus } from '@/modules/finance/follow-up-rules'

import { useTranslation } from '@/lib/i18n/context'

interface OutstandingBill {
  id: string
  number: string
  date: string
  totalAmount: number
  amountPaid: number
  amountDue: number
  paymentStatus: string
  promisedPaymentDate?: string | null
}

interface PaymentHistoryItem {
  id: string
  paymentDate: string
  amount: number
  paymentMethod: string
  billNumber?: string
  notes?: string | null
}

interface FollowUpTaskItem {
  id: string
  title: string
  dueDate: string
  priority: string
  status: string
  notes?: string | null
}

interface ContactFollowUpCardProps {
  contactId: string
  contactName: string
  contactType: string
  promisedPaymentDate: string | null
  nextFollowUpDate: string | null
  outstandingReceivable: number
  outstandingPayable: number
  outstandingSales: OutstandingBill[]
  outstandingPurchases: OutstandingBill[]
  recentPayments: PaymentHistoryItem[]
  followUpTasks: FollowUpTaskItem[]
}

export function ContactFollowUpCard({
  contactId,
  contactName,
  contactType,
  promisedPaymentDate,
  nextFollowUpDate,
  outstandingReceivable,
  outstandingPayable,
  outstandingSales,
  outstandingPurchases,
  recentPayments,
  followUpTasks,
}: ContactFollowUpCardProps) {
  const { t, locale } = useTranslation()
  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'

  const isCustomer = contactType === 'CUSTOMER' || contactType === 'BOTH' || outstandingReceivable > 0
  const isSupplier = contactType === 'FARMER' || contactType === 'BROKER' || contactType === 'TRADER' || contactType === 'BOTH' || outstandingPayable > 0

  const totalOutstanding = isCustomer ? outstandingReceivable : outstandingPayable
  const dueDateStatus: DueDateStatus = calculateDueDateStatus(promisedPaymentDate)
  const followUpStatus = calculateFollowUpStatus(nextFollowUpDate)

  return (
    <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDD8C9]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] flex items-center justify-center text-[#C8943D]">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#283128]">
              {t.contacts.paymentFollowUpsTitle}
            </h2>
            <p className="text-xs text-[#65705F]">
              {t.contacts.paymentFollowUpsSubtitle}
            </p>
          </div>
        </div>

        {/* Quick Action Modals */}
        <div className="flex items-center gap-2">
          <UpdatePromisedDateModal
            targetType="CONTACT"
            targetId={contactId}
            targetName={contactName}
            amountDue={totalOutstanding}
            initialPromisedDate={promisedPaymentDate}
            initialFollowUpDate={nextFollowUpDate}
            triggerText={t.contacts.updatePromisedDateBtn}
          />

          <CreateFollowUpTaskModal
            partyName={contactName}
            amountDue={totalOutstanding}
            taskType={isCustomer ? 'COLLECT_PAYMENT' : 'PAY_SUPPLIER'}
            relatedContactId={contactId}
            defaultDueDate={nextFollowUpDate || promisedPaymentDate}
            triggerText={t.contacts.followUpTaskBtn}
          />
        </div>
      </div>

      {/* Promised Dates & Urgency Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Outstanding Dues */}
        <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
            {t.contacts.currentBalance}
          </p>
          <p
            className={cn(
              'text-xl font-black',
              isCustomer ? 'text-[#3F6B3A]' : 'text-[#B94A4A]'
            )}
          >
            ₹{totalOutstanding.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {isCustomer
              ? t.contacts.unpaidSaleBills.replace('{count}', String(outstandingSales.length))
              : t.contacts.unpaidPurchaseBills.replace('{count}', String(outstandingPurchases.length))}
          </p>
        </div>

        {/* Promised Payment Due Date */}
        <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
            {t.contacts.promisedPaymentDueDate}
          </p>
          {promisedPaymentDate ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#283128]">
                {new Date(promisedPaymentDate).toLocaleDateString(dateLocale, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              {dueDateStatus === 'OVERDUE' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B94A4A]">
                  <AlertCircle className="w-3 h-3" />
                  <span>{t.contacts.overdueBadge}</span>
                </span>
              )}
              {dueDateStatus === 'DUE_TODAY' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C8943D]">
                  <Clock className="w-3 h-3" />
                  <span>{t.contacts.dueTodayBadge}</span>
                </span>
              )}
              {dueDateStatus === 'DUE_SOON' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8A5A32]">
                  <Clock className="w-3 h-3" />
                  <span>{t.contacts.dueSoonBadge}</span>
                </span>
              )}
              {dueDateStatus === 'UPCOMING' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A]">
                  <Calendar className="w-3 h-3" />
                  <span>{t.contacts.upcomingBadge}</span>
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic mt-1">{t.contacts.noDueDateRecorded}</p>
          )}
        </div>

        {/* Next Call / Follow-Up Reminder */}
        <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
            {t.contacts.nextFollowUpCallDate}
          </p>
          {nextFollowUpDate ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#8A5A32]">
                {new Date(nextFollowUpDate).toLocaleDateString(dateLocale, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              {followUpStatus === 'OVERDUE' && (
                <span className="text-[11px] font-bold text-[#B94A4A]">{t.contacts.overdueForCall}</span>
              )}
              {followUpStatus === 'TODAY' && (
                <span className="text-[11px] font-bold text-[#3F6B3A]">{t.contacts.callScheduledToday}</span>
              )}
              {followUpStatus === 'UPCOMING' && (
                <span className="text-[11px] text-[#65705F]">{t.contacts.upcomingReminder}</span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic mt-1">{t.contacts.noFollowUpScheduled}</p>
          )}
        </div>
      </div>

      {/* Active Tasks Section */}
      {followUpTasks.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
            <CalendarCheck className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t.contacts.activeFollowUpTasks.replace('{count}', String(followUpTasks.length))}</span>
          </p>
          <div className="space-y-2">
            {followUpTasks.map((task) => (
              <div
                key={task.id}
                className="p-3 bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-[#283128]">{task.title}</p>
                  <p className="text-[11px] text-[#65705F]">
                    {t.contacts.dueColon} {new Date(task.dueDate).toLocaleDateString(dateLocale)} · {t.contacts.priorityColon} {task.priority}
                  </p>
                </div>
                <Link
                  href={`/tasks/${task.id}`}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#DDD8C9] text-[11px] font-bold text-[#3F6B3A] hover:bg-[#F7F4EA]"
                >
                  {t.contacts.viewTaskLink}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Outstanding Bills Table */}
      {isCustomer && outstandingSales.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t.contacts.outstandingSalesBills.replace('{count}', String(outstandingSales.length))}</span>
          </p>
          <div className="border border-[#DDD8C9] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[#65705F] font-bold text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">{t.contacts.saleNumberTh}</th>
                  <th className="py-2.5 px-3">{t.common.date}</th>
                  <th className="py-2.5 px-3">{t.common.total}</th>
                  <th className="py-2.5 px-3">{t.contacts.paidTh}</th>
                  <th className="py-2.5 px-3">{t.contacts.amountDueTh}</th>
                  <th className="py-2.5 px-3 text-right">{t.contacts.actionTh}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {outstandingSales.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-2.5 px-3 font-bold">
                      <Link href={`/sales/${s.id}`} className="hover:underline text-[#3F6B3A]">
                        {s.number}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-[#65705F]">
                      {new Date(s.date).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </td>
                    <td className="py-2.5 px-3">₹{s.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 text-[#65705F]">₹{s.amountPaid.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 font-bold text-[#3F6B3A]">
                      ₹{s.amountDue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <CustomerPaymentModal
                        saleId={s.id}
                        saleNumber={s.number}
                        customerName={contactName}
                        amountDue={s.amountDue}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isSupplier && outstandingPurchases.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[#B94A4A]" />
            <span>{t.contacts.outstandingPurchaseBills.replace('{count}', String(outstandingPurchases.length))}</span>
          </p>
          <div className="border border-[#DDD8C9] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[#65705F] font-bold text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">{t.contacts.purchaseNumberTh}</th>
                  <th className="py-2.5 px-3">{t.common.date}</th>
                  <th className="py-2.5 px-3">{t.common.total}</th>
                  <th className="py-2.5 px-3">{t.contacts.paidTh}</th>
                  <th className="py-2.5 px-3">{t.contacts.amountDueTh}</th>
                  <th className="py-2.5 px-3 text-right">{t.contacts.actionTh}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {outstandingPurchases.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-2.5 px-3 font-bold">
                      <Link href={`/purchases/${p.id}`} className="hover:underline text-[#B94A4A]">
                        {p.number}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-[#65705F]">
                      {new Date(p.date).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </td>
                    <td className="py-2.5 px-3">₹{p.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 text-[#65705F]">₹{p.amountPaid.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-3 font-bold text-[#B94A4A]">
                      ₹{p.amountDue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <SupplierPaymentModal
                        purchaseId={p.id}
                        purchaseNumber={p.number}
                        amountDue={p.amountDue}
                        supplierName={contactName}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment History */}
      {recentPayments.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
            <IndianRupee className="w-4 h-4 text-[#C8943D]" />
            <span>{t.contacts.recentPaymentHistory}</span>
          </p>
          <div className="border border-[#DDD8C9] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[#65705F] font-bold text-[11px]">
                <tr>
                  <th className="py-2 px-3">{t.contacts.paymentDateTh}</th>
                  <th className="py-2 px-3">{t.contacts.amountTh}</th>
                  <th className="py-2 px-3">{t.contacts.methodTh}</th>
                  <th className="py-2 px-3">{t.contacts.billRefTh}</th>
                  <th className="py-2 px-3">{t.contacts.notesTh}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {recentPayments.slice(0, 5).map((pay) => (
                  <tr key={pay.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-2.5 px-3">
                      {new Date(pay.paymentDate).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#283128]">
                      ₹{pay.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-black/5 text-[#65705F] font-mono text-[10px]">
                        {pay.paymentMethod}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#65705F]">{pay.billNumber || '-'}</td>
                    <td className="py-2.5 px-3 text-[#65705F] italic">{pay.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
