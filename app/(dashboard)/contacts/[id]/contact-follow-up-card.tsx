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
              Payment Follow-ups & Due Dates
            </h2>
            <p className="text-xs text-[#65705F]">
              Promised schedule, payment follow-up reminders, and outstanding bills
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
            triggerText="Update Promised Date"
          />

          <CreateFollowUpTaskModal
            partyName={contactName}
            amountDue={totalOutstanding}
            taskType={isCustomer ? 'COLLECT_PAYMENT' : 'PAY_SUPPLIER'}
            relatedContactId={contactId}
            defaultDueDate={nextFollowUpDate || promisedPaymentDate}
            triggerText="+ Follow-Up Task"
          />
        </div>
      </div>

      {/* Promised Dates & Urgency Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Outstanding Dues */}
        <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
            Current Balance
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
              ? `${outstandingSales.length} unpaid sale bill${outstandingSales.length !== 1 ? 's' : ''}`
              : `${outstandingPurchases.length} unpaid purchase bill${outstandingPurchases.length !== 1 ? 's' : ''}`}
          </p>
        </div>

        {/* Promised Payment Due Date */}
        <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
            Promised Payment Due Date
          </p>
          {promisedPaymentDate ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#283128]">
                {new Date(promisedPaymentDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              {dueDateStatus === 'OVERDUE' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B94A4A]">
                  <AlertCircle className="w-3 h-3" />
                  <span>Overdue</span>
                </span>
              )}
              {dueDateStatus === 'DUE_TODAY' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C8943D]">
                  <Clock className="w-3 h-3" />
                  <span>Due Today</span>
                </span>
              )}
              {dueDateStatus === 'DUE_SOON' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8A5A32]">
                  <Clock className="w-3 h-3" />
                  <span>Due Soon</span>
                </span>
              )}
              {dueDateStatus === 'UPCOMING' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F6B3A]">
                  <Calendar className="w-3 h-3" />
                  <span>Upcoming</span>
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic mt-1">No due date recorded</p>
          )}
        </div>

        {/* Next Call / Follow-Up Reminder */}
        <div className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
            Next Follow-up Call Date
          </p>
          {nextFollowUpDate ? (
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#8A5A32]">
                {new Date(nextFollowUpDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              {followUpStatus === 'OVERDUE' && (
                <span className="text-[11px] font-bold text-[#B94A4A]">Overdue for call</span>
              )}
              {followUpStatus === 'TODAY' && (
                <span className="text-[11px] font-bold text-[#3F6B3A]">Call scheduled today</span>
              )}
              {followUpStatus === 'UPCOMING' && (
                <span className="text-[11px] text-[#65705F]">Upcoming reminder</span>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic mt-1">No follow-up date scheduled</p>
          )}
        </div>
      </div>

      {/* Active Tasks Section */}
      {followUpTasks.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#283128] uppercase tracking-wider flex items-center gap-1.5">
            <CalendarCheck className="w-4 h-4 text-[#3F6B3A]" />
            <span>Active Follow-Up Tasks ({followUpTasks.length})</span>
          </p>
          <div className="space-y-2">
            {followUpTasks.map((t) => (
              <div
                key={t.id}
                className="p-3 bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-[#283128]">{t.title}</p>
                  <p className="text-[11px] text-[#65705F]">
                    Due: {new Date(t.dueDate).toLocaleDateString('en-IN')} · Priority: {t.priority}
                  </p>
                </div>
                <Link
                  href={`/tasks/${t.id}`}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#DDD8C9] text-[11px] font-bold text-[#3F6B3A] hover:bg-[#F7F4EA]"
                >
                  View Task →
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
            <span>Outstanding Sales Bills ({outstandingSales.length})</span>
          </p>
          <div className="border border-[#DDD8C9] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[#65705F] font-bold text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">Sale #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Total Amount</th>
                  <th className="py-2.5 px-3">Paid</th>
                  <th className="py-2.5 px-3">Amount Due</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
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
                      {new Date(s.date).toLocaleDateString('en-IN', {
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
            <span>Outstanding Purchase Bills ({outstandingPurchases.length})</span>
          </p>
          <div className="border border-[#DDD8C9] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[#65705F] font-bold text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">Purchase #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Total Amount</th>
                  <th className="py-2.5 px-3">Paid</th>
                  <th className="py-2.5 px-3">Amount Due</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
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
                      {new Date(p.date).toLocaleDateString('en-IN', {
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
            <span>Recent Payment History</span>
          </p>
          <div className="border border-[#DDD8C9] rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] border-b border-[#DDD8C9] text-[#65705F] font-bold text-[11px]">
                <tr>
                  <th className="py-2 px-3">Payment Date</th>
                  <th className="py-2 px-3">Amount</th>
                  <th className="py-2 px-3">Method</th>
                  <th className="py-2 px-3">Bill / Ref</th>
                  <th className="py-2 px-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {recentPayments.slice(0, 5).map((pay) => (
                  <tr key={pay.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-2.5 px-3">
                      {new Date(pay.paymentDate).toLocaleDateString('en-IN', {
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
