import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getPurchaseById } from '@/modules/procurement/queries'
import RecordPaymentModal from './record-payment-modal'
import {
  ArrowLeft,
  ShoppingBag,
  User,
  Scale,
  Phone,
  MapPin,
  Clock,
  CreditCard,
  Building,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const statusBadgeStyles: Record<string, string> = {
  UNPAID: 'bg-rose-50 text-rose-700 border-rose-200',
  PARTIAL: 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
  PAID: 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
}

interface PurchaseDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function PurchaseDetailPage({ params }: PurchaseDetailPageProps) {
  const { id } = await params
  const purchase = await getPurchaseById(id)

  if (!purchase) {
    notFound()
  }

  const totalAmount = Number(purchase.totalAmount)
  const amountPaid = Number(purchase.amountPaid)
  const amountDue = Number(purchase.amountDue)
  const weightKg = Number(purchase.totalWeightKg)
  const refBagKg = Number(purchase.referenceBagWeightKg)
  const equivalentBags = Number(purchase.equivalentBags)
  const ratePerBag = Number(purchase.ratePerBag)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Bar with Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases"
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-[#C8943D] text-xl">
                {purchase.purchaseNumber}
              </span>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase',
                  statusBadgeStyles[purchase.paymentStatus]
                )}
              >
                {purchase.paymentStatus}
              </span>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase flex items-center gap-1',
                  purchase.stockState === 'PROCESSED'
                    ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                    : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                )}
              >
                <span>{purchase.stockState === 'PROCESSED' ? '🌰 Processed Kernels' : '🥜 Raw Pods'}</span>
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              Recorded on{' '}
              {new Date(purchase.purchaseDate).toLocaleDateString('en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        {/* Record Payment CTA & Actions */}
        <div className="flex items-center gap-2">
          <RecordPaymentModal
            purchaseId={purchase.id}
            purchaseNumber={purchase.purchaseNumber}
            amountDue={amountDue}
            supplierName={purchase.supplier.name}
          />
        </div>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            Total Purchase Amount
          </span>
          <p className="text-2xl font-black text-[#283128] tracking-tight">
            ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#65705F]/80">
            {equivalentBags} bags @ ₹{ratePerBag.toLocaleString('en-IN')}/bag
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">
            Amount Paid
          </span>
          <p className="text-2xl font-black text-[#3F6B3A] tracking-tight">
            ₹{amountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#65705F]/80">{purchase.payments.length} payment records</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider">
            Balance Due (Payable)
          </span>
          <p
            className={cn(
              'text-2xl font-black tracking-tight',
              amountDue > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'
            )}
          >
            ₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#65705F]/80">
            {amountDue > 0 ? 'Payment follow-up pending' : 'Full payment cleared'}
          </p>
        </div>
      </div>

      {/* Digital Patti Transaction Details */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-lg font-bold text-[#283128]">Procurement Patti Details</h2>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 bg-[#F7F4EA] text-[#283128] rounded-lg border border-[#DDD8C9]">
            {purchase.sourceType.replace('_', ' ')}
          </span>
        </div>

        {/* Supplier & Broker Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#3F6B3A]" />
              <span>Supplier Details</span>
            </span>
            <div>
              <p className="font-bold text-[#283128] text-base">{purchase.supplier.name}</p>
              {purchase.supplier.phone && (
                <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-1">
                  <Phone className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                  <a href={`tel:${purchase.supplier.phone}`} className="hover:underline">
                    {purchase.supplier.phone}
                  </a>
                </p>
              )}
              {purchase.supplier.location && (
                <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#65705F] shrink-0" />
                  <span>{purchase.supplier.location}</span>
                </p>
              )}
            </div>
          </div>

          {purchase.broker && (
            <div className="space-y-2 border-t sm:border-t-0 sm:border-l border-[#DDD8C9] pt-3 sm:pt-0 sm:pl-6">
              <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-[#C8943D]" />
                <span>Broker Details</span>
              </span>
              <div>
                <p className="font-bold text-[#283128] text-base">{purchase.broker.name}</p>
                {purchase.broker.phone && (
                  <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-1">
                    <Phone className="w-3.5 h-3.5 text-[#C8943D] shrink-0" />
                    <span>{purchase.broker.phone}</span>
                  </p>
                )}
                {purchase.broker.location && (
                  <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#65705F] shrink-0" />
                    <span>{purchase.broker.location}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Weighment & Rate Breakdown Table */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-[#3F6B3A]" />
            <span>Weighment & Settlement Units</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">Groundnut Variety & State</span>
              <span className="font-bold text-[#283128] block">{purchase.variety}</span>
              <span className="text-[11px] font-bold text-[#8A5A32] block">
                {purchase.stockState === 'PROCESSED'
                  ? `🌰 Kernels (${(purchase as unknown as { quality?: string | null; sizeGrade?: string | null }).quality || 'Standard'} • ${(purchase as unknown as { quality?: string | null; sizeGrade?: string | null }).sizeGrade || 'Grade A'})`
                  : '🥜 Raw Pods in Shell'}
              </span>
            </div>

            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">Total Actual Weight</span>
              <span className="font-bold text-[#283128]">{weightKg.toLocaleString('en-IN')} kg</span>
              <span className="text-[10px] text-[#65705F] block">Measured physical weight</span>
            </div>

            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">Settlement Unit</span>
              <span className="font-bold text-[#C8943D]">{refBagKg} kg / bag</span>
              <span className="text-[10px] text-[#65705F] block">
                {purchase.stockState === 'PROCESSED' ? 'Wholesale Kernel Basis' : 'Raw Pod Basis'}
              </span>
            </div>

            <div className="bg-[#FFFDF7] p-3 rounded-xl border border-[#DDD8C9] space-y-1">
              <span className="text-[11px] font-semibold text-[#65705F] block">Derived Bags</span>
              <span className="font-black text-[#C8943D] text-base">{equivalentBags} bags</span>
              <span className="text-[10px] text-[#65705F] block">Auto-calculated</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {purchase.notes && (
          <div className="bg-[#F7F4EA] p-3.5 rounded-xl border border-[#DDD8C9] text-xs space-y-1">
            <span className="font-bold text-[#65705F] uppercase tracking-wider block">Notes & Remarks</span>
            <p className="text-[#283128] leading-relaxed">{purchase.notes}</p>
          </div>
        )}
      </div>

      {/* Additive Payment History Section */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-lg font-bold text-[#283128]">Payment History</h2>
          </div>
          <span className="text-xs font-bold text-[#65705F]">
            {purchase.payments.length} Transaction{purchase.payments.length === 1 ? '' : 's'}
          </span>
        </div>

        {purchase.payments.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2">
            <Clock className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">No payment transactions recorded yet</p>
            <p className="text-xs text-[#65705F]">
              Use the &quot;Record Payment&quot; button above to log advance or installment cash/UPI payments.
            </p>
          </div>
        ) : (
          <div className="bg-[#FFFDF7] rounded-xl border border-[#DDD8C9] overflow-hidden">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Amount Paid</th>
                  <th className="py-3 px-4">Notes / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {purchase.payments.map((pmt) => (
                  <tr key={pmt.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-[#283128]">
                      {new Date(pmt.paymentDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded font-bold text-[11px]">
                        {pmt.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#3F6B3A] text-base">
                      ₹{Number(pmt.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-[#65705F] text-xs">
                      {pmt.notes || <span className="text-[#65705F]/50">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Linked Supplier Tasks */}
      {purchase.tasks.length > 0 && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Linked Follow-up Task</span>
          </h3>
          <div className="space-y-2">
            {purchase.tasks.map((task) => (
              <div
                key={task.id}
                className="bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9] flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-[#283128]">{task.title}</p>
                  <p className="text-[#65705F] mt-0.5">
                    Due by:{' '}
                    {new Date(task.dueDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <span
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[10px] font-bold border uppercase',
                    task.status === 'DONE'
                      ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                      : 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                  )}
                >
                  {task.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
