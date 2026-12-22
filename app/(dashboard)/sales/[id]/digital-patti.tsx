'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  Printer,
  Check,
  Phone,
  MapPin,
  Warehouse,
  IndianRupee,
  Clock,
  RotateCcw,
  GitMerge,
  MessageSquare,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { RecordPaymentModal } from './record-payment-modal'
import { SalesReturnModal } from './sales-return-modal'
import { UpiQrCard } from '@/components/sales/upi-qr-card'
import { getWhatsAppShareUrl } from '@/lib/whatsapp'

interface SaleItemData {
  id: string
  variety: string
  quality: string | null
  sizeGrade: string
  stockState?: 'RAW' | 'PROCESSED'
  stockId?: string | null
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

interface SaleReturnData {
  id: string
  returnNumber: string
  returnDate: Date
  variety: string
  quality: string
  sizeGrade: string
  status: string
  quantityKg: number
  equivalentBags: number
  ratePerBag: number
  deductedAmount: number
  saleItemId?: string | null
  reason: string
  userName: string
  destinationLocation: {
    id: string
    name: string
  }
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
    returns?: SaleReturnData[]
    totalWeightKg: number
    totalBags: number
    grossAmount?: number
    totalReturnedAmount?: number
    grossWeightKg?: number
    returnedWeightKg?: number
    grossBags?: number
    returnedBags?: number
    customerCredit?: number
  }
  isAdmin?: boolean
  storageLocations?: Array<{
    id: string
    name: string
  }>
  upiSettings?: {
    upiId: string | null
    upiPayeeName: string | null
  }
}

export function DigitalPatti({
  sale,
  isAdmin = false,
  storageLocations = [],
  upiSettings,
}: SaleDetailProps) {
  const { t, locale } = useTranslation()
  const [copied, setCopied] = useState(false)

  const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'
  const formattedDate = new Date(sale.saleDate).toLocaleDateString(dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const hasReturns = Boolean(sale.returns && sale.returns.length > 0)
  const grossAmount = sale.grossAmount ?? sale.items.reduce((sum, it) => sum + it.amount, 0)
  const totalReturnedAmount =
    sale.totalReturnedAmount ??
    (sale.returns || []).reduce((sum, ret) => sum + (ret.deductedAmount || 0), 0)
  const grossWeightKg = sale.grossWeightKg ?? sale.items.reduce((sum, it) => sum + it.quantityKg, 0)
  const returnedWeightKg =
    sale.returnedWeightKg ?? (sale.returns || []).reduce((sum, ret) => sum + ret.quantityKg, 0)
  const grossBags = sale.grossBags ?? sale.items.reduce((sum, it) => sum + it.equivalentBags, 0)
  const returnedBags =
    sale.returnedBags ?? (sale.returns || []).reduce((sum, ret) => sum + ret.equivalentBags, 0)
  const customerCredit =
    sale.customerCredit ?? Math.max(0, Math.round((sale.amountPaid - sale.totalAmount) * 100) / 100)

  function handlePrint() {
    window.print()
  }

  function handleShareWhatsApp() {
    const isTe = locale === 'te'
    const lines = [
      `*${isTe ? 'వేరుశనగ అమ్మకం పట్టీ' : 'GROUNDNUT SALE PATTI'} — ${sale.saleNumber}*`,
      `${t('common.date')}: ${formattedDate}`,
      `${t('sales.customer')}: ${sale.customer.name}${sale.customer.phone ? ` (${sale.customer.phone})` : ''}`,
      sale.customer.location ? `${t('common.location')}: ${sale.customer.location}` : '',
      `─────────────────`,
      `*${t('sales.itemsSold')}:*`,
      ...sale.items.map(
        (it) =>
          `• [${it.stockState === 'RAW' ? t('sales.rawPods') : 'PROCESSED'}] ${it.quality} (${it.sizeGrade}): ${it.quantityKg.toLocaleString('en-IN')} kg ≈ ${it.equivalentBags} bags @ ₹${it.ratePerBag.toLocaleString('en-IN')}/bag = ₹${it.amount.toLocaleString('en-IN')}`
      ),
      ...(hasReturns
        ? [
            `─────────────────`,
            `*${t('sales.returnedStockDeductions')}:*`,
            ...sale.returns!.map(
              (ret) =>
                `• [${ret.returnNumber}] ${ret.quality} (${ret.sizeGrade}): -${ret.quantityKg.toLocaleString('en-IN')} kg (-${ret.equivalentBags} bags) @ ₹${ret.ratePerBag.toLocaleString('en-IN')}/bag = -₹${ret.deductedAmount.toLocaleString('en-IN')}`
            ),
            `─────────────────`,
            `${t('sales.grossTotalAmount')} ₹${grossAmount.toLocaleString('en-IN')}`,
            `${t('sales.lessReturnedStockDeduction')} -₹${totalReturnedAmount.toLocaleString('en-IN')}`,
            `*${t('sales.netBillableSaleTotal')} ₹${sale.totalAmount.toLocaleString('en-IN')}*`,
            `*${t('sales.netDeliverablesAndTotal')}: ${sale.totalWeightKg.toLocaleString('en-IN')} kg (${sale.totalBags} bags)*`,
          ]
        : [
            `─────────────────`,
            `${t('common.weight')}: ${sale.totalWeightKg.toLocaleString('en-IN')} kg`,
            `${t('common.bags')}: ${sale.totalBags}`,
            `*${t('sales.totalSaleAmount')}: ₹${sale.totalAmount.toLocaleString('en-IN')}*`,
          ]),
      `*${t('sales.amountReceived')}: ₹${sale.amountPaid.toLocaleString('en-IN')}*`,
      sale.amountDue > 0
        ? `*${t('sales.balanceDue')}: ₹${sale.amountDue.toLocaleString('en-IN')}*`
        : customerCredit > 0
        ? `*${t('common.status')}: ${t('sales.fullyPaidAndSettled')} (${t('sales.customerCreditRefundBalance')} ₹${customerCredit.toLocaleString('en-IN')})*`
        : `*${t('common.status')}: ${t('sales.fullyPaidAndSettled')}*`,
      ...(sale.amountDue > 0 && upiSettings?.upiId
        ? [
            `─────────────────`,
            `*💳 ${isTe ? 'UPI ద్వారా చెల్లించండి' : 'PAY VIA UPI'} (GPay / PhonePe / Paytm):*`,
            `UPI ID: ${upiSettings.upiId}`,
            `Pay Link: upi://pay?pa=${encodeURIComponent(upiSettings.upiId.trim())}&pn=${encodeURIComponent(
              upiSettings.upiPayeeName?.trim() || 'Business'
            )}&am=${sale.amountDue.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Patti_${sale.saleNumber}`)}`,
          ]
        : []),
      `─────────────────`,
    ]
      .filter(Boolean)
      .join('\n')

    navigator.clipboard.writeText(lines)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)

    const url = getWhatsAppShareUrl(sale.customer.phone, lines)
    window.open(url, '_blank', 'noopener,noreferrer')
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
                {t('sales.salePatti')} {sale.saleNumber}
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
                {sale.paymentStatus === 'PAID'
                  ? t('common.statusPaid')
                  : sale.paymentStatus === 'PARTIAL'
                  ? t('common.statusPartial')
                  : t('common.statusUnpaid')}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('sales.recordedOn', { date: formattedDate })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
            title="Share Sale Patti on WhatsApp"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>{t('sales.pattiCopied')}</span>
              </>
            ) : (
              <>
                <MessageSquare className="w-4 h-4 fill-white" />
                <span>{locale === 'te' ? 'వాట్సాప్‌లో పంపండి' : 'Share on WhatsApp'}</span>
              </>
            )}
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFDF7] border border-[#DDD8C9] text-xs font-bold text-[#283128] hover:bg-[#F7F4EA] transition-colors shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#65705F]" />
            <span>{t('sales.printPatti')}</span>
          </button>

          {isAdmin && (
            <SalesReturnModal
              saleId={sale.id}
              items={sale.items}
              storageLocations={storageLocations}
            />
          )}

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
            {t('sales.totalSaleValue')}
          </div>
          <div className="text-2xl font-black text-[#283128] mt-1">
            ₹{sale.totalAmount.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-medium text-[#65705F] mt-0.5">
            {sale.totalBags} {t('common.bags')} ({sale.totalWeightKg.toLocaleString('en-IN')} {t('common.kg')})
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            {t('sales.amountReceived')}
          </div>
          <div className="text-2xl font-black text-[#3F6B3A] mt-1">
            ₹{sale.amountPaid.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-semibold text-[#3F6B3A] mt-0.5">
            {t('sales.installmentsRecorded', { count: sale.payments.length })}
          </div>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
          <div className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
            {t('sales.balanceDue')}
          </div>
          <div
            className={`text-2xl font-black mt-1 ${
              sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'
            }`}
          >
            ₹{sale.amountDue.toLocaleString('en-IN')}
          </div>
          <div className="text-xs font-medium text-[#65705F] mt-0.5">
            {sale.amountDue > 0 ? t('sales.creditOutstanding') : t('sales.fullyPaidAndSettled')}
          </div>
        </div>
      </div>

      {/* DIGITAL PATTI CARD (Specially styled for on-screen & print) */}
      <div className="bg-[#FFFDF7] border-2 border-[#DDD8C9] rounded-2xl shadow-sm p-6 sm:p-8 space-y-6 print:border-none print:p-0 print:shadow-none">
        {/* Patti Header */}
        <div className="border-b-2 border-[#DDD8C9] pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#EBF2E8] border border-[#C6DCC3] text-xs font-black text-[#3F6B3A] tracking-wider uppercase mb-1.5">
              {t('sales.commercialB2bPatti')}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#283128] tracking-tight">
              {t('sales.groundnutSalesPatti')}
            </h2>
            <div className="text-xs text-[#65705F] mt-1 flex flex-wrap items-center gap-3">
              <span>
                {t('sales.pattiNo')} <strong className="text-[#283128]">{sale.saleNumber}</strong>
              </span>
              <span>•</span>
              <span>
                {t('sales.dateLabel')} <strong className="text-[#283128]">{formattedDate}</strong>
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
                <th className="py-3 px-3">{t('sales.hashTh')}</th>
                <th className="py-3 px-3">{t('sales.qualityVarietyTh')}</th>
                <th className="py-3 px-3">{t('sales.gradeTh')}</th>
                <th className="py-3 px-3">{t('sales.godownRoomTh')}</th>
                <th className="py-3 px-3 text-right">{t('sales.weightKgTh')}</th>
                <th className="py-3 px-3 text-right">{t('sales.equivBagsTh')}</th>
                <th className="py-3 px-3 text-right">{t('sales.ratePerBagTh')}</th>
                <th className="py-3 px-3 text-right">{t('sales.amountTh')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8C9]/60">
              {sale.items.map((item, index) => (
                <tr key={item.id} className="hover:bg-[#F7F4EA]/30">
                  <td className="py-3.5 px-3 text-xs text-[#65705F] font-bold">{index + 1}</td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#283128]">{item.quality}</span>
                      {item.stockState === 'RAW' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-sm bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC] font-bold uppercase">
                          {t('sales.rawPods')}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#65705F]">{item.variety}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                      {item.sizeGrade}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#65705F]">
                    <div>{item.storageLocation.name}</div>
                    {item.stockId && (
                      <Link
                        href={`/stock/${item.stockId}/traceability`}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-[#3F6B3A] hover:underline mt-0.5 print:hidden"
                      >
                        <GitMerge className="w-2.5 h-2.5" />
                        <span>Trace Source Lot</span>
                      </Link>
                    )}
                  </td>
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
              {/* If returns exist, render them as deductions right inside the itemized table */}
              {hasReturns && (
                <>
                  <tr className="bg-[#FAF4E6]/80 border-t-2 border-[#DDD8C9]">
                    <td colSpan={8} className="py-2.5 px-3 text-[11px] font-bold text-[#8A5A32] uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t('sales.returnedStockDeductions')}</span>
                      </div>
                    </td>
                  </tr>
                  {sale.returns!.map((ret) => (
                    <tr key={ret.id} className="bg-rose-50/40 text-rose-950 font-medium">
                      <td className="py-3 px-3 text-xs font-bold text-rose-700 flex items-center gap-1">
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span>{ret.returnNumber}</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-xs text-rose-900">
                          {ret.quality} ({ret.sizeGrade})
                        </div>
                        <div className="text-[11px] text-[#65705F]">{ret.variety}</div>
                        <div className="text-[10px] text-[#65705F] italic mt-0.5">
                          {t('sales.reasonLabel')} {ret.reason}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex px-2 py-0.5 text-[10px] font-bold rounded-md bg-rose-100 text-rose-800 border border-rose-200 uppercase">
                          {t('sales.returnedBadge')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#65705F]">
                        {t('sales.restoredTo')} {ret.destinationLocation.name}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-rose-700">
                        -{ret.quantityKg.toLocaleString('en-IN')} kg
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-rose-700">
                        -{ret.equivalentBags}
                      </td>
                      <td className="py-3 px-3 text-right text-xs text-[#65705F]">
                        ₹{ret.ratePerBag.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-black text-rose-700">
                        -₹{ret.deductedAmount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
            <tfoot className="bg-[#FAF4E6] border-t-2 border-[#DDD8C9] font-black">
              {hasReturns ? (
                <>
                  <tr className="border-b border-[#DDD8C9]/60 text-xs text-[#65705F]">
                    <td colSpan={4} className="py-2.5 px-3 uppercase">
                      {t('sales.grossDelivered')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {grossWeightKg.toLocaleString('en-IN')} {t('common.kg')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {grossBags} {t('common.bags')}
                    </td>
                    <td className="py-2.5 px-3 text-right">—</td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                      ₹{grossAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr className="border-b border-[#DDD8C9]/60 text-xs text-rose-700">
                    <td colSpan={4} className="py-2.5 px-3 uppercase">
                      {t('sales.lessReturnedStock')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      -{returnedWeightKg.toLocaleString('en-IN')} {t('common.kg')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      -{returnedBags} {t('common.bags')}
                    </td>
                    <td className="py-2.5 px-3 text-right">—</td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      -₹{totalReturnedAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr className="text-sm text-[#283128]">
                    <td colSpan={4} className="py-3.5 px-3 text-xs uppercase text-[#966B24]">
                      {t('sales.netDeliverablesAndTotal')}
                    </td>
                    <td className="py-3.5 px-3 text-right text-xs text-[#283128]">
                      {sale.totalWeightKg.toLocaleString('en-IN')} {t('common.kg')}
                    </td>
                    <td className="py-3.5 px-3 text-right text-xs text-[#3F6B3A]">
                      {sale.totalBags} {t('common.bags')}
                    </td>
                    <td className="py-3.5 px-3 text-right text-xs text-[#65705F]">—</td>
                    <td className="py-3.5 px-3 text-right text-base text-[#283128]">
                      ₹{sale.totalAmount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan={4} className="py-3.5 px-3 text-xs uppercase text-[#966B24]">
                    {t('sales.totals')}
                  </td>
                  <td className="py-3.5 px-3 text-right text-xs text-[#283128]">
                    {sale.totalWeightKg.toLocaleString('en-IN')} {t('common.kg')}
                  </td>
                  <td className="py-3.5 px-3 text-right text-xs text-[#3F6B3A]">
                    {sale.totalBags} {t('common.bags')}
                  </td>
                  <td className="py-3.5 px-3 text-right text-xs text-[#65705F]">—</td>
                  <td className="py-3.5 px-3 text-right text-base text-[#283128]">
                    ₹{sale.totalAmount.toLocaleString('en-IN')}
                  </td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>

        {/* Financial Settlement Box */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#DDD8C9]">
          <div className="text-xs text-[#65705F] space-y-1">
            {sale.notes && (
              <div>
                <strong className="text-[#283128]">{t('sales.notesLabel')}</strong> {sale.notes}
              </div>
            )}
            <p className="text-[11px] text-[#65705F]/80">
              {t('sales.referenceBagDisclaimer')}
            </p>
          </div>

          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-4 space-y-2 text-sm">
            {hasReturns && (
              <>
                <div className="flex items-center justify-between text-[#65705F] text-xs">
                  <span>{t('sales.grossTotalAmount')}</span>
                  <span className="font-semibold text-[#283128]">₹{grossAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between text-rose-700 text-xs">
                  <span>{t('sales.lessReturnedStockDeduction')}</span>
                  <span className="font-bold">-₹{totalReturnedAmount.toLocaleString('en-IN')}</span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between text-[#283128]">
              <span className="font-semibold">{hasReturns ? t('sales.netBillableSaleTotal') : t('sales.totalSaleValue') + ':'}</span>
              <span className="font-bold">₹{sale.totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex items-center justify-between text-[#3F6B3A]">
              <span className="font-semibold">{t('sales.totalAmountReceived')}</span>
              <span className="font-bold">₹{sale.amountPaid.toLocaleString('en-IN')}</span>
            </div>
            <div className="pt-2 border-t border-[#DDD8C9] flex items-center justify-between font-black text-base">
              <span className={sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'}>
                {t('sales.balanceDue')}:
              </span>
              <span className={sale.amountDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'}>
                ₹{sale.amountDue.toLocaleString('en-IN')}
              </span>
            </div>
            {customerCredit > 0 && (
              <div className="pt-2 border-t border-[#DDD8C9] flex items-center justify-between text-xs font-bold text-[#8A5A32]">
                <span>{t('sales.customerCreditRefundBalance')}</span>
                <span>₹{customerCredit.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic UPI Scan-to-Pay QR Box (Rendered when balance is due & UPI is configured) */}
        {sale.amountDue > 0 && upiSettings?.upiId && (
          <div className="pt-4 border-t-2 border-[#DDD8C9]">
            <UpiQrCard
              upiId={upiSettings.upiId}
              payeeName={upiSettings.upiPayeeName || 'Business'}
              amountDue={sale.amountDue}
              saleNumber={sale.saleNumber}
              customerPhone={sale.customer.phone}
              customerName={sale.customer.name}
            />
          </div>
        )}
      </div>

      {/* PAYMENT HISTORY (Additive records) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden print:hidden">
        <div className="p-4 border-b border-[#DDD8C9] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[#283128] text-base flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
              {t('sales.installmentPaymentHistory')}
            </h2>
            <p className="text-xs text-[#65705F] mt-0.5">
              {t('sales.installmentHistorySubtitle')}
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
            <p className="text-sm font-medium">{t('sales.noPaymentsReceivedYet')}</p>
            <p className="text-xs">
              {t('sales.fullSaleBalanceOutstanding', { amount: sale.totalAmount.toLocaleString('en-IN') })}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('sales.paymentDateTh')}</th>
                  <th className="py-3 px-4">{t('sales.paymentMethodTh')}</th>
                  <th className="py-3 px-4">{t('sales.paymentNotesTh')}</th>
                  <th className="py-3 px-4 text-right">{t('sales.paymentAmountReceivedTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {sale.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-3.5 px-4 font-semibold text-[#283128]">
                      {new Date(p.paymentDate).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex px-2 py-0.5 text-xs font-bold rounded-md bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                        {p.paymentMethod === 'CASH'
                          ? t('common.cash')
                          : p.paymentMethod === 'UPI'
                          ? t('common.upi')
                          : t('common.bankTransfer')}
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
          {t('sales.inventoryDeductionAuditTrail')}
        </h3>
        <p className="text-xs text-[#65705F]">
          {t('sales.inventoryDeductionAuditSubtitle')}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {sale.items.map((item, i) => (
            <div
              key={item.id}
              className="p-3 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-xs space-y-1"
            >
              <div className="font-bold text-[#283128]">
                {t('sales.itemNumber', { number: i + 1 })} {item.quality} ({item.sizeGrade})
              </div>
              <div className="text-[#65705F]">
                {t('sales.deductedFrom')} <strong className="text-[#283128]">{item.storageLocation.name}</strong>
              </div>
              <div className="text-[#3F6B3A] font-bold">
                {t('sales.deducted')} {item.quantityKg.toLocaleString('en-IN')} {t('common.kg')} (≈ {item.equivalentBags} {t('common.bags')})
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Sales Returns Audit Card (Stock restored to ADMIN-selected godown room) */}
      {sale.returns && sale.returns.length > 0 && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden print:hidden">
          <div className="p-4 border-b border-[#DDD8C9] bg-[#FAF4E6]/50 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-[#283128] text-base flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#C8943D]" />
                {t('sales.customerSalesReturns', { count: sale.returns.length })}
              </h2>
              <p className="text-xs text-[#65705F] mt-0.5">
                {t('sales.salesReturnsAuditSubtitle')}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">{t('sales.returnNumberTh')}</th>
                  <th className="py-3 px-4">{t('sales.returnDateTh')}</th>
                  <th className="py-3 px-4">{t('sales.itemReturnedTh')}</th>
                  <th className="py-3 px-4">{t('sales.destinationGodownTh')}</th>
                  <th className="py-3 px-4">{t('sales.returnReasonTh')}</th>
                  <th className="py-3 px-4 text-right">{t('sales.returnQuantityTh')}</th>
                  <th className="py-3 px-4 text-right">{t('sales.returnRateTh')}</th>
                  <th className="py-3 px-4 text-right">{t('sales.deductedMoneyTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {sale.returns.map((ret) => (
                  <tr key={ret.id} className="hover:bg-[#F7F4EA]/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-[#283128]">
                      {ret.returnNumber}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#65705F]">
                      {new Date(ret.returnDate).toLocaleDateString(dateLocale, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#283128] text-xs">
                        {ret.quality} ({ret.sizeGrade})
                      </div>
                      <div className="text-[11px] text-[#65705F]">{ret.variety}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#283128]">
                      {ret.destinationLocation.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#65705F]">
                      {ret.reason}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-rose-700">
                      -{ret.quantityKg.toLocaleString('en-IN')} {t('common.kg')}
                      <span className="text-[11px] font-normal text-[#65705F] block">
                        ≈ -{ret.equivalentBags} {t('common.bags')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#65705F]">
                      ₹{ret.ratePerBag.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-rose-700">
                      -₹{ret.deductedAmount.toLocaleString('en-IN')}
                    </td>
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
