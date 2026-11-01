'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Printer,
  Copy,
  Check,
  Phone,
  MapPin,
  QrCode,
  ArrowUpRight,
  Sparkles,
  Calendar,
  Layers,
  Languages,
} from 'lucide-react'
import { PublicStatementData } from '@/modules/contacts/share'

interface Props {
  data: PublicStatementData
}

export function StatementPassbookView({ data }: Props) {
  const [locale, setLocale] = useState<'te' | 'en'>('te')
  const [copiedUpi, setCopiedUpi] = useState(false)

  const isTe = locale === 'te'
  const isCustomer = data.isCustomerView

  const upiPayee = data.business.upiPayeeName || data.business.name
  const upiId = data.business.upiId
  const amountDue = data.summary.netBalanceDue

  const upiUri = upiId
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiPayee)}&am=${amountDue.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Payment to ${data.business.name}`)}`
    : ''

  function copyUpiId() {
    if (!upiId) return
    navigator.clipboard.writeText(upiId)
    setCopiedUpi(true)
    setTimeout(() => setCopiedUpi(false), 2000)
  }

  function handlePrint() {
    window.print()
  }

  const dateLocale = isTe ? 'te-IN' : 'en-IN'
  const asOfFormatted = new Date(data.asOfDate).toLocaleDateString(dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="space-y-6">
      {/* Top Utility Bar: Language Switcher & Print */}
      <div className="flex items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-1.5 bg-[#FFFDF7] border border-[#DDD8C9] p-1 rounded-xl shadow-2xs">
          <Languages className="w-4 h-4 text-[#3F6B3A] ml-2" />
          <button
            type="button"
            onClick={() => setLocale('te')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              isTe
                ? 'bg-[#3F6B3A] text-white shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            తెలుగు
          </button>
          <button
            type="button"
            onClick={() => setLocale('en')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              !isTe
                ? 'bg-[#3F6B3A] text-white shadow-xs'
                : 'text-[#65705F] hover:text-[#283128]'
            }`}
          >
            English
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FFFDF7] hover:bg-[#F3EFE0] text-[#283128] border border-[#DDD8C9] text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4 text-[#3F6B3A]" />
          <span>{isTe ? 'ప్రింట్ / PDF' : 'Print / PDF'}</span>
        </button>
      </div>

      {/* Main Statement Paper Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-3xl p-5 sm:p-8 shadow-sm space-y-6">
        {/* Business Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#DDD8C9]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>{isTe ? 'డిజిటల్ ఖాతా పట్టీ (Live Passbook)' : 'Verified Live Statement'}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
              {data.business.name}
            </h1>
            {data.business.phone && (
              <p className="text-xs text-[#65705F] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#3F6B3A]" />
                <span>{data.business.phone}</span>
              </p>
            )}
          </div>

          <div className="text-left sm:text-right space-y-1 bg-[#F7F4EA] p-3 rounded-2xl border border-[#DDD8C9] sm:bg-transparent sm:border-0 sm:p-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#65705F]">
              {isTe ? 'తేదీ నాటికి' : 'Statement As Of'}
            </p>
            <p className="text-sm font-bold text-[#283128] flex items-center sm:justify-end gap-1.5">
              <Calendar className="w-4 h-4 text-[#3F6B3A]" />
              <span>{asOfFormatted}</span>
            </p>
          </div>
        </div>

        {/* Party Details Header */}
        <div className="bg-[#FAF7EE] border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#3F6B3A]">
              {isCustomer
                ? isTe
                  ? 'ఖాతాదారుని వివరాలు (Customer)'
                  : 'Customer Account'
                : isTe
                ? 'రైతు / సరఫరాదారుని వివరాలు (Farmer)'
                : 'Farmer / Supplier Account'}
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#283128]">
              {data.contact.name}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#65705F]">
              {data.contact.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-[#3F6B3A]" />
                  <span>{data.contact.phone}</span>
                </span>
              )}
              {data.contact.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#3F6B3A]" />
                  <span>{data.contact.location}</span>
                </span>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] font-bold text-[#65705F] uppercase block">
              {isCustomer
                ? isTe ? 'అమ్మకాల బిల్లులు' : 'Total Bills'
                : isTe ? 'కొనుగోళ్ల పట్టీలు' : 'Total Deliveries'}
            </span>
            <span className="text-lg font-black text-[#283128]">
              {data.summary.totalOrdersCount}
            </span>
          </div>
        </div>

        {/* Summary Financial Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Total Billed / Delivered */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-3.5 space-y-1">
            <span className="text-[10px] font-bold text-[#65705F] uppercase tracking-wider block">
              {isCustomer
                ? isTe ? 'మొత్తం అమ్మకాలు' : 'Total Billed'
                : isTe ? 'మొత్తం సరుకు విలువ' : 'Total Supplied'}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#283128]">
              ₹{data.summary.totalBilledOrSupplied.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-[#65705F]">
              {data.summary.totalWeightKg.toLocaleString('en-IN')} kg &bull; {data.summary.totalBags} bags
            </p>
          </div>

          {/* Deductions (If any) */}
          {data.summary.totalReturnsDeducted > 0 && (
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-3.5 space-y-1">
              <span className="text-[10px] font-bold text-[#65705F] uppercase tracking-wider block">
                {isTe ? 'వాపసు తగ్గింపులు' : 'Returns Deducted'}
              </span>
              <p className="text-lg sm:text-xl font-black text-[#B94A4A]">
                -₹{data.summary.totalReturnsDeducted.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-[#65705F]">{isTe ? 'సరుకు వెనక్కు' : 'Stock returned'}</p>
            </div>
          )}

          {/* Total Paid */}
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-3.5 space-y-1">
            <span className="text-[10px] font-bold text-[#65705F] uppercase tracking-wider block">
              {isCustomer
                ? isTe ? 'చెల్లించిన మొత్తం' : 'Paid by Customer'
                : isTe ? 'వ్యాపారి చెల్లించినది' : 'Paid to Farmer'}
            </span>
            <p className="text-lg sm:text-xl font-black text-[#3F6B3A]">
              ₹{data.summary.totalPaid.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-[#65705F]">{isTe ? 'అందిన పేమెంట్లు' : 'Settled to date'}</p>
          </div>

          {/* Net Balance Due */}
          <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-2xl p-3.5 space-y-1">
            <span className="text-[10px] font-black text-[#C8943D] uppercase tracking-wider block">
              {isTe ? 'మిగిలిన నికర బ్యాలెన్స్' : 'Net Balance Due'}
            </span>
            <p className="text-lg sm:text-2xl font-black text-[#283128]">
              ₹{data.summary.netBalanceDue.toLocaleString('en-IN')}
            </p>
            <span
              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                data.summary.netBalanceDue > 0
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {data.summary.netBalanceDue > 0
                ? isTe ? 'బాకీ ఉంది' : 'Payment Pending'
                : isTe ? 'పూర్తిగా చెల్లించబడింది' : 'Fully Settled'}
            </span>
          </div>
        </div>

        {/* UPI Instant Scan-to-Pay Banner (Customer view with pending balance) */}
        {isCustomer && upiId && amountDue > 0 && (
          <div className="bg-gradient-to-r from-[#FAF4E6] to-[#FFFDF7] border border-[#E8D5AC] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-5 print:hidden">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-white rounded-2xl border border-[#DDD8C9] shadow-xs shrink-0">
                <QRCodeSVG value={upiUri} size={90} level="M" />
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#966B24] bg-[#F7F4EA] px-2 py-0.5 rounded-md border border-[#E8D5AC]">
                  <QrCode className="w-3 h-3 text-[#3F6B3A]" />
                  <span>{isTe ? 'తక్షణ UPI చెల్లింపు' : 'Scan & Pay via UPI'}</span>
                </span>
                <p className="text-sm font-bold text-[#283128]">
                  {isTe ? 'ఏదైనా UPI యాప్ ద్వారా సులభంగా చెల్లించండి' : 'Pay easily via PhonePe, GPay, or Paytm'}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#3F6B3A] bg-white px-2 py-1 rounded-lg border border-[#DDD8C9]">
                    {upiId}
                  </span>
                  <button
                    type="button"
                    onClick={copyUpiId}
                    className="p-1 text-[#65705F] hover:text-[#283128] cursor-pointer"
                    title="Copy UPI ID"
                  >
                    {copiedUpi ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="w-full md:w-auto text-center shrink-0">
              <a
                href={upiUri}
                className="inline-flex items-center justify-center gap-2 w-full md:w-auto px-6 py-3 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-black rounded-xl text-sm shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <span>{isTe ? `₹${amountDue.toLocaleString('en-IN')} చెల్లించండి` : `Pay ₹${amountDue.toLocaleString('en-IN')} Now`}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}

        {/* Detailed Chronological Ledger Table */}
        <div className="space-y-3 pt-4 border-t border-[#DDD8C9]">
          <h3 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#3F6B3A]" />
            <span>{isTe ? 'లావాదేవీల పూర్తి వివరాలు (Detailed Ledger)' : 'Transaction History'}</span>
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF7EE] text-[#65705F] font-bold border-b border-[#DDD8C9]">
                  <th className="py-3 px-3 sm:px-4">{isTe ? 'తేదీ' : 'Date'}</th>
                  <th className="py-3 px-3 sm:px-4">{isTe ? 'వివరాలు' : 'Description'}</th>
                  <th className="py-3 px-3 sm:px-4 text-right">{isTe ? 'బరువు/బస్తాలు' : 'Qty / Bags'}</th>
                  <th className="py-3 px-3 sm:px-4 text-right">{isTe ? 'ధర/బస్తా' : 'Rate/Bag'}</th>
                  <th className="py-3 px-3 sm:px-4 text-right text-rose-700">{isTe ? 'డెబిట్ (బాకీ)' : 'Debit (+)'}</th>
                  <th className="py-3 px-3 sm:px-4 text-right text-emerald-700">{isTe ? 'క్రెడిట్ (చెల్లింపు)' : 'Credit (-)'}</th>
                  <th className="py-3 px-3 sm:px-4 text-right font-black">{isTe ? 'బ్యాలెన్స్' : 'Balance'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60 bg-white">
                {data.ledger.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-[#65705F]">
                      {isTe ? 'ఎటువంటి లావాదేవీలు లేవు' : 'No transactions recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  data.ledger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAF8F2] transition-colors">
                      <td className="py-2.5 px-3 sm:px-4 text-[#65705F] font-medium whitespace-nowrap">
                        {new Date(entry.date).toLocaleDateString(dateLocale, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-2.5 px-3 sm:px-4">
                        <span className="font-bold text-[#283128] block">{entry.reference}</span>
                        <span className="text-[11px] text-[#65705F]">{entry.description}</span>
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-right font-medium whitespace-nowrap text-[#283128]">
                        {entry.weightKg ? `${entry.weightKg.toLocaleString('en-IN')} kg` : '—'}
                        {entry.equivalentBags ? (
                          <span className="block text-[10px] text-[#65705F]">({entry.equivalentBags} bags)</span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-right font-medium whitespace-nowrap text-[#283128]">
                        {entry.ratePerBag ? `₹${entry.ratePerBag.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-right font-bold text-rose-700 whitespace-nowrap">
                        {entry.debit > 0 ? `₹${entry.debit.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                        {entry.credit > 0 ? `₹${entry.credit.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 sm:px-4 text-right font-black text-[#283128] whitespace-nowrap">
                        ₹{entry.runningBalance.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Note */}
        <div className="pt-4 border-t border-[#DDD8C9] text-center text-xs text-[#65705F] space-y-1">
          <p className="font-medium">
            {isTe
              ? 'ఈ లెక్కల్లో ఏదైనా సందేహం ఉంటే దయచేసి వ్యాపారిని నేరుగా సంప్రదించండి.'
              : 'For any discrepancies or queries, please contact the merchant directly.'}
          </p>
          <p className="text-[10px] text-[#65705F]/80">
            {isTe ? 'కంప్యూటర్ ద్వారా స్వయంచాలకంగా రూపొందించబడిన డిజిటల్ పట్టీ.' : 'System generated online account passbook.'}
          </p>
        </div>
      </div>
    </div>
  )
}
