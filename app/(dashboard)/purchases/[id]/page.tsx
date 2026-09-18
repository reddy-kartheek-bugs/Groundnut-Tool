import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getPurchaseById, getProcurementTrips } from '@/modules/procurement/queries'
import RecordPaymentModal from './record-payment-modal'
import { PurchaseTripCard } from './purchase-trip-card'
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
  Warehouse,
  Factory,
  Receipt,
  Wheat,
  Layers,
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
  const [purchase, allTrips] = await Promise.all([
    getPurchaseById(id),
    getProcurementTrips(),
  ])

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
            href={`/purchases?type=${purchase.stockState}`}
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
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase flex items-center gap-1.5',
                  purchase.stockState === 'PROCESSED'
                    ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                    : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                )}
              >
                {purchase.stockState === 'PROCESSED' ? (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    <span>Processed Kernels (50kg ref)</span>
                  </>
                ) : (
                  <>
                    <Wheat className="w-3.5 h-3.5" />
                    <span>Raw Pods (43kg ref)</span>
                  </>
                )}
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
            {equivalentBags} bags ({refBagKg}kg ref) @ ₹{ratePerBag.toLocaleString('en-IN')}/bag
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

      {/* Procurement Trip Logistics Link & Action Card */}
      <PurchaseTripCard
        purchaseId={purchase.id}
        purchaseNumber={purchase.purchaseNumber}
        currentTrip={
          purchase.procurementTrip
            ? {
                id: purchase.procurementTrip.id,
                tripNumber: purchase.procurementTrip.tripNumber,
                village: purchase.procurementTrip.village,
                vehicle: purchase.procurementTrip.vehicle,
                driver: purchase.procurementTrip.driver,
              }
            : null
        }
        availableTrips={allTrips.map((t) => ({
          id: t.id,
          tripNumber: t.tripNumber,
          village: t.village,
          tripDate: (t.tripDate instanceof Date ? t.tripDate : new Date(t.tripDate)).toISOString(),
        }))}
      />

      {/* Digital Patti Transaction Details */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-lg font-bold text-[#283128]">
              {purchase.stockState === 'PROCESSED'
                ? 'Processed Kernels Purchase Patti'
                : 'Raw Pods Procurement Patti'}
            </h2>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 bg-[#F7F4EA] text-[#283128] rounded-lg border border-[#DDD8C9]">
            {purchase.stockState === 'PROCESSED' ? 'Processed Wholesale' : purchase.sourceType.replace('_', ' ')}
          </span>
        </div>

        {/* Supplier & Broker Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F7F4EA] p-4 rounded-xl border border-[#DDD8C9]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#3F6B3A]" />
              <span>{purchase.stockState === 'PROCESSED' ? 'Trader / Supplier Details' : 'Farmer / Supplier Details'}</span>
            </span>
            <div>
              <Link
                href={`/contacts/${purchase.supplier.id}`}
                className="font-bold text-[#283128] text-base hover:text-[#3F6B3A] hover:underline inline-flex items-center gap-1.5"
              >
                <span>{purchase.supplier.name}</span>
                <span className="text-xs font-semibold text-[#3F6B3A]">→</span>
              </Link>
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
              <p className="text-xs text-[#65705F] flex items-center gap-1.5 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#3F6B3A] shrink-0" />
                <span>
                  Sourcing Village:{' '}
                  <strong className="text-[#283128]">
                    {purchase.village || purchase.supplier.location || 'Unknown / Not recorded'}
                  </strong>
                </span>
              </p>
              {purchase.procurementTrip && (
                <div className="mt-2 pt-2 border-t border-[#DDD8C9]/60">
                  <Link
                    href={`/purchases/trips/${purchase.procurementTrip.id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFDF7] hover:bg-[#FAF4E6] text-[#8A5A32] border border-[#E8D5AC] rounded-lg text-xs font-bold transition-colors"
                  >
                    <span>Procurement Trip: {purchase.procurementTrip.tripNumber}</span>
                    {purchase.procurementTrip.village && (
                      <span className="text-[#65705F] font-normal">({purchase.procurementTrip.village})</span>
                    )}
                  </Link>
                </div>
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

        {/* 100g Raw Pod Sample Testing Intelligence */}
        <div className="space-y-2.5 bg-[#FFFDF7] p-4 rounded-xl border border-[#DDD8C9]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Wheat className="w-4 h-4 text-[#3F6B3A]" />
              <span>100g Pod Sample Testing & Kernel Yield</span>
            </h3>
            {purchase.sampleTested && purchase.kernelPercentage !== null ? (
              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                {Number(purchase.kernelPercentage).toFixed(1)}% Kernel Yield
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#F7F4EA] text-[#65705F] border border-[#DDD8C9]">
                No sample recorded
              </span>
            )}
          </div>

          {purchase.sampleTested && purchase.kernelPercentage !== null ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">Sample Pod Weight</span>
                <span className="font-bold text-[#283128] text-sm">
                  {purchase.sampleWeightGrams ? Number(purchase.sampleWeightGrams) : 100} g
                </span>
              </div>
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">Kernel Weight Extracted</span>
                <span className="font-bold text-[#3F6B3A] text-sm">
                  {purchase.kernelWeightGrams ? Number(purchase.kernelWeightGrams) : 0} g
                </span>
              </div>
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">Kernel Outturn / Yield</span>
                <span className="font-black text-[#3F6B3A] text-sm">
                  {Number(purchase.kernelPercentage).toFixed(2)}%
                </span>
              </div>
              <div className="bg-[#F7F4EA] p-2.5 rounded-lg border border-[#DDD8C9]">
                <span className="text-[11px] text-[#65705F] block">Shell / Waste Ratio</span>
                <span className="font-bold text-[#8A5A32] text-sm">
                  {(100 - Number(purchase.kernelPercentage)).toFixed(2)}%
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#65705F] italic">
              No physical 100g raw pod cracking sample was logged for this batch at the time of procurement weighment.
            </p>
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
              <div className="text-[11px] font-bold block">
                {purchase.stockState === 'PROCESSED' ? (
                  <span className="inline-flex items-center gap-1 text-[#8A5A32]">
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>Kernels ({(purchase as unknown as { quality?: string | null; sizeGrade?: string | null }).quality || 'Standard'} • {(purchase as unknown as { quality?: string | null; sizeGrade?: string | null }).sizeGrade || 'Grade A'})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#3F6B3A]">
                    <Wheat className="w-3.5 h-3.5 shrink-0" />
                    <span>Raw Pods in Shell</span>
                  </span>
                )}
              </div>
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

      {/* Traceability & Lifecycle Audit Trail */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider flex items-center gap-1.5">
            <Warehouse className="w-4 h-4" />
            <span>Traceability & Stock Lifecycle (Purchase → Stock → Processing → Sales)</span>
          </h3>
          <p className="text-xs text-[#65705F] mt-0.5">
            Full audit trail of inventory lots created from this procurement and subsequent downstream processing or sales.
          </p>
        </div>

        {(!purchase.stocks || purchase.stocks.length === 0) ? (
          <div className="p-4 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs text-[#65705F]">
            No direct stock inventory record found for this purchase lot.
          </div>
        ) : (
          <div className="space-y-3">
            {purchase.stocks.map((stk) => {
              const directSales = stk.saleItems || []
              const downstreamProcessings = stk.processings || []

              return (
                <div
                  key={stk.id}
                  className="bg-[#F7F4EA]/70 border border-[#DDD8C9] rounded-xl p-4 space-y-3 text-xs"
                >
                  {/* Stock Lot Info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#DDD8C9]">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#283128] text-sm">
                        Lot Room: {stk.storageLocation.name}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#FFFDF7] text-[#3F6B3A] border-[#C6DCC3]">
                        {stk.status}
                      </span>
                    </div>
                    <div className="font-medium text-[#65705F]">
                      Current In-Godown: <strong className="text-[#283128]">{Number(stk.quantityKg).toLocaleString('en-IN')} kg</strong> (≈ {Number(stk.equivalentBags).toLocaleString('en-IN')} bags)
                    </div>
                  </div>

                  {/* Downstream Processing Runs */}
                  {downstreamProcessings.length > 0 && (
                    <div className="space-y-2">
                      <div className="font-bold text-[#3F6B3A] flex items-center gap-1">
                        <Factory className="w-3.5 h-3.5" />
                        <span>Downstream Processing Milling ({downstreamProcessings.length} run{downstreamProcessings.length === 1 ? '' : 's'})</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {downstreamProcessings.map((pr) => (
                          <div
                            key={pr.id}
                            className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-lg p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between font-medium">
                              <span className="font-bold text-[#283128]">
                                Run #{pr.processingNumber} ({pr.millType.replace('_', ' ')})
                              </span>
                              <span className="text-[#65705F]">
                                Input: {Number(pr.inputQuantityKg).toLocaleString('en-IN')} kg
                              </span>
                            </div>

                            {/* Outputs and Sales from this Processing run */}
                            {pr.outputs.map((out) => (
                              <div
                                key={out.id}
                                className="pl-3 border-l-2 border-[#C6DCC3] py-0.5 space-y-1 text-[11px]"
                              >
                                <div className="flex items-center justify-between text-[#65705F]">
                                  <span>
                                    Output: <strong className="text-[#283128]">{out.quality} ({out.sizeGrade})</strong> in {out.storageLocation.name}
                                  </span>
                                  <span className="font-semibold text-[#3F6B3A]">
                                    {Number(out.quantityKg).toLocaleString('en-IN')} kg (≈ {Number(out.equivalentBags)} bags)
                                  </span>
                                </div>
                                {out.stocks.flatMap((s) => s.saleItems).length > 0 && (
                                  <div className="text-[10px] text-[#8A5A32] flex flex-wrap gap-2 pt-0.5">
                                    <span>Sold to:</span>
                                    {out.stocks.flatMap((s) => s.saleItems).map((si) => (
                                      <Link
                                        key={si.id}
                                        href={`/sales/${si.sale.id}`}
                                        className="underline hover:text-[#3F6B3A] font-medium"
                                      >
                                        Sale {si.sale.saleNumber} ({si.sale.customer.name})
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Direct Sales (Raw Pods or Already-Processed Kernels sold directly) */}
                  {directSales.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="font-bold text-[#C8943D] flex items-center gap-1">
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Direct Sales from this Lot ({directSales.length})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {directSales.map((si) => (
                          <Link
                            key={si.id}
                            href={`/sales/${si.sale.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FFFDF7] border border-[#DDD8C9] rounded-lg text-xs font-medium text-[#283128] hover:border-[#3F6B3A]"
                          >
                            <span>Sale #{si.sale.saleNumber}</span>
                            <span className="text-[#65705F]">({si.sale.customer.name})</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {downstreamProcessings.length === 0 && directSales.length === 0 && (
                    <div className="text-[11px] text-[#65705F] italic">
                      Stock is currently stored in godown room awaiting milling or dispatch.
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
