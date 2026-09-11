'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Printer,
  Share2,
  Check,
  Phone,
  MapPin,
  Warehouse,
  IndianRupee,
  Clock,
} from 'lucide-react'
import { RecordPaymentModal } from './record-payment-modal'

interface SaleItemData {
  id: string
  variety: string
  quality: string
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  ratePerBag: number
  amount: number
  storageLocation: {
    id: string
    name: string
  }
}

interface SalePaymentData {
  id: string
  amount: number
  paymentDate: Date
  paymentMethod: string
  notes?: string | null
}

interface SaleDetailProps {
  sale: {
    id: string
    saleNumber: string
    saleDate: Date
    totalAmount: number
    amountPaid: number
    amountDue: number
    paymentStatus: string
    notes?: string | null
    customer: {
      id: string
      name: string
      phone?: string | null
      location?: string | null
      contactType: string
    }
    items: SaleItemData[]
    payments: SalePaymentData[]
    totalWeightKg: number
    totalBags: number
  }
}

export function DigitalPatti({ sale }: SaleDetailProps) {
  const [copied, setCopied] = useState(false)

  const formattedDate = new Date(sale.saleDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  function handlePrint() {
    window.print()
  }

  function handleShareWhatsApp() {
    const lines = [
      `🌾 *GROUNDNUT SALE PATTI — ${sale.saleNumber}*`,
      `📅 Date: ${formattedDate}`,
      `👤 Customer: ${sale.customer.name}${sale.customer.phone ? ` (${sale.customer.phone})` : ''}`,
      sale.customer.location ? `📍 Location: ${sale.customer.location}` : '',
      `─────────────────`,
      `*ITEMS SOLD:*`,
      ...sale.items.map(
        (it) =>
          `• ${it.quality} (${it.sizeGrade}): ${it.quantityKg.toLocaleString('en-IN')} kg ≈ ${it.equivalentBags} bags @ ₹${it.ratePerBag.toLocaleString('en-IN')}/bag = ₹${it.amount.toLocaleString('en-IN')}`
      ),
      `─────────────────`,
      `📦 Total Weight: ${sale.totalWeightKg.toLocaleString('en-IN')} kg`,
      `🎒 Total Units: ${sale.totalBags} bags (50kg ref)`,
      `💰 *Total Sale Value: ₹${sale.totalAmount.toLocaleString('en-IN')}*`,
      `✅ *Amount Paid: ₹${sale.amountPaid.toLocaleString('en-IN')}*`,
      sale.amountDue > 0
        ? `⚠️ *Balance Due: ₹${sale.amountDue.toLocaleString('en-IN')}*`
        : `🎉 *Status: Fully Settled (PAID)*`,
      `─────────────────`,
    ]
      .filter(Boolean)
      .join('\n')

    navigator.clipboard.writeText(lines)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Controls (Hidden during print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link
            href="/sales"
            className="p-2.5 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight">
                Sale Patti {sale.saleNumber}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase ${
                  sale.paymentStatus === 'PAID'
                    ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                    : sale.paymentStatus === 'PARTIAL'
                    ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                    : 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]'
                }`}
              >
                {sale.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">Recorded on {formattedDate}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] text-xs font-bold text-[#283128] hover:bg-[#F7F4EA] transition-colors shadow-xs cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#3F6B3A]" />
                <span className="text-[#3F6B3A]">Patti Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#C8943D]" />
                <span>Copy WhatsApp Patti</span>
              </>
            )}
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] text-xs font-bold text-[#283128] hover:bg-[#F7F4EA] transition-colors shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#65705F]" />
            <span>Print Patti</span>
          </button>

          <RecordPaymentModal
            saleId={sale.id}
            saleNumber={sale.saleNumber}
            customerName={sale.customer.name}
            amountDue={sale.amountDue}
          />
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            Total Sale Value
          </div>
          <div className="text-2xl font-black text-[#283128] mt-1">
            ₹{sale.totalAmount.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-medium text-[#65705F] mt-0.5">
            {sale.totalBags} bags ({sale.totalWeightKg.toLocaleString('en-IN')} kg)
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            Amount Received
          </div>
          <div className="text-2xl font-black text-[#3F6B3A] mt-1">
            ₹{sale.amountPaid.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-semibold text-[#3F6B3A] mt-0.5">
            {sale.payments.length} installment{sale.payments.length === 1 ? '' : 's'} recorded
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            Balance Due
          </div>
          <div
            className={`text-2xl font-black mt-1 ${
              sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'
            }`}
          >
            ₹{sale.amountDue.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-medium text-[#65705F] mt-0.5">
            {sale.amountDue > 0 ? 'Credit outstanding' : 'Fully paid & settled'}
          </div>
        </div>
      </div>

      {/* DIGITAL PATTI CARD (Specially styled for on-screen & print) */}
      <div className="bg-[#FFFDF7] border-2 border-[#DDD8C9] rounded-2xl shadow-sm p-6 sm:p-8 space-y-6 print:border-none print:p-0 print:shadow-none">
        {/* Patti Header */}
        <div className="border-b-2 border-[#DDD8C9] pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#EBF2E8] border border-[#C6DCC3] text-xs font-black text-[#3F6B3A] tracking-wider uppercase mb-1.5">
              Commercial B2B Patti
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
              Groundnut Sales Patti
            </h2>
            <div className="text-xs text-[#65705F] mt-1 flex flex-wrap items-center gap-3">
              <span>
                Patti No: <strong className="text-[#283128]">{sale.saleNumber}</strong>
              </span>
              <span>•</span>
              <span>
                Date: <strong className="text-[#283128]">{formattedDate}</strong>
              </span>
            </div>
          </div>

          <div className="p-3.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs space-y-1 sm:text-right">
            <div className="font-bold text-[#283128] text-sm">{sale.customer.name}</div>
            {sale.customer.phone && (
              <div className="text-[#65705F] flex sm:justify-end items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                {sale.customer.phone}
              </div>
            )}
            {sale.customer.location && (
              <div className="text-[#65705F] flex sm:justify-end items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#C8943D]" />
                {sale.customer.location}
              </div>
            )}
          </div>
        </div>

        {/* Patti Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#283128]">
            <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-y border-[#DDD8C9]">
              <tr>
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Quality / Variety</th>
                <th className="py-3 px-3">Grade</th>
                <th className="py-3 px-3">Godown Room</th>
                <th className="py-3 px-3 text-right">Weight (KG)</th>
                <th className="py-3 px-3 text-right">Bags (50kg)</th>
                <th className="py-3 px-3 text-right">Rate / Bag</th>
                <th className="py-3 px-3 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8C9]/60">
              {sale.items.map((item, index) => (
                <tr key={item.id} className="hover:bg-[#F7F4EA]/30">
                  <td className="py-3.5 px-3 text-xs text-[#65705F] font-bold">{index + 1}</td>
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-[#283128]">{item.quality}</div>
                    <div className="text-xs text-[#65705F]">{item.variety}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                      {item.sizeGrade}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#65705F]">{item.storageLocation.name}</td>
                  <td className="py-3.5 px-3 text-right font-black text-[#283128]">
                    {item.quantityKg.toLocaleString('en-IN')} kg
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-[#3F6B3A]">
                    {item.equivalentBags}
                  </td>
                  <td className="py-3.5 px-3 text-right font-semibold text-[#283128]">
                    ₹{item.ratePerBag.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-3 text-right font-black text-[#283128]">
                    ₹{item.amount.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#FAF4E6] border-t-2 border-[#DDD8C9] font-black">
              <tr>
                <td colSpan={4} className="py-3.5 px-3 text-xs uppercase text-[#966B24]">
                  Totals
                </td>
                <td className="py-3.5 px-3 text-right text-xs text-[#283128]">
                  {sale.totalWeightKg.toLocaleString('en-IN')} kg
                </td>
                <td className="py-3.5 px-3 text-right text-xs text-[#3F6B3A]">
                  {sale.totalBags} bags
                </td>
                <td className="py-3.5 px-3 text-right text-xs text-[#65705F]">—</td>
                <td className="py-3.5 px-3 text-right text-base text-[#283128]">
                  ₹{sale.totalAmount.toLocaleString('en-IN')}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Financial Settlement Box */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#DDD8C9]">
          <div className="text-xs text-[#65705F] space-y-1">
            {sale.notes && (
              <div>
                <strong className="text-[#283128]">Notes:</strong> {sale.notes}
              </div>
            )}
            <p className="text-[11px] text-[#65705F]/80">
              * Units derived based on standard 50 kg reference bag settlement unit.
            </p>
          </div>

          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-[#283128]">
              <span className="font-semibold">Gross Total Amount:</span>
              <span className="font-bold">₹{sale.totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center justify-between text-[#3F6B3A]">
              <span className="font-semibold">Total Amount Received:</span>
              <span className="font-bold">₹{sale.amountPaid.toLocaleString('en-IN')}</span>
            </div>
            <div className="pt-2 border-t border-[#DDD8C9] flex items-center justify-between font-black text-base">
              <span className={sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'}>
                Balance Due:
              </span>
              <span className={sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'}>
                ₹{sale.amountDue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* PAYMENT HISTORY (Additive records) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden print:hidden">
        <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[#283128] text-base flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
              Installment Payment History
            </h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              Additive records of all partial and full settlements received for this sale
            </p>
          </div>
          <RecordPaymentModal
            saleId={sale.id}
            saleNumber={sale.saleNumber}
            customerName={sale.customer.name}
            amountDue={sale.amountDue}
          />
        </div>

        {sale.payments.length === 0 ? (
          <div className="p-8 text-center text-[#65705F] space-y-1">
            <Clock className="w-6 h-6 mx-auto text-[#DDD8C9]" />
            <p className="text-sm font-medium">No payments received yet.</p>
            <p className="text-xs">Full sale balance of ₹{sale.totalAmount.toLocaleString('en-IN')} remains outstanding on credit.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Amount Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {sale.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-3.5 px-4 font-semibold text-[#283128]">
                      {new Date(p.paymentDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#65705F]">
                      {p.notes || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-[#3F6B3A]">
                      +₹{p.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stock Inventory Traceability Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3 print:hidden">
        <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
          <Warehouse className="w-4 h-4 text-[#3F6B3A]" />
          Inventory Deduction Audit Trail
        </h3>
        <p className="text-xs text-[#65705F]">
          Upon confirmation of this sale, the following processed stock was atomically deducted from inventory:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {sale.items.map((item, i) => (
            <div
              key={item.id}
              className="p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs space-y-1"
            >
              <div className="font-bold text-[#283128]">
                Item #{i + 1}: {item.quality} ({item.sizeGrade})
              </div>
              <div className="text-[#65705F]">
                Deducted from: <strong className="text-[#283128]">{item.storageLocation.name}</strong>
              </div>
              <div className="text-[#3F6B3A] font-bold">
                Deducted: {item.quantityKg.toLocaleString('en-IN')} kg (≈ {item.equivalentBags} bags)
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
