'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  QrCode,
  Copy,
  Check,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Smartphone,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface InteractiveUpiWidgetProps {
  upiId: string
  payeeName: string
  totalDue: number
  saleNumber?: string
  partyName?: string
  locale?: 'en' | 'te'
  className?: string
}

export function InteractiveUpiWidget({
  upiId,
  payeeName,
  totalDue,
  saleNumber,
  partyName,
  locale = 'te',
  className,
}: InteractiveUpiWidgetProps) {
  const isTe = locale === 'te'

  const initialAmount = totalDue > 0 ? Math.round(totalDue * 100) / 100 : 0
  const [amountStr, setAmountStr] = useState<string>(initialAmount.toString())
  const [isQrVisible, setIsQrVisible] = useState<boolean>(false)
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false)
  const [activePreset, setActivePreset] = useState<'100' | '50' | '25' | 'custom'>('100')

  const parsedAmount = parseFloat(amountStr)
  const validAmount = !isNaN(parsedAmount) && parsedAmount > 0 ? Math.round(parsedAmount * 100) / 100 : 0

  const remainingAfterPayment = totalDue - validAmount

  // Transaction note for UPI apps
  const note = saleNumber
    ? `Patti_${saleNumber}`
    : partyName
    ? `Payment_${partyName.replace(/\s+/g, '_')}`
    : 'Groundnut_Payment'

  const upiUri = upiId && validAmount > 0
    ? `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
        payeeName.trim() || 'Business'
      )}&am=${validAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`
    : ''

  function handleSelectPreset(percent: '100' | '50' | '25') {
    let newAmt = totalDue
    if (percent === '50') newAmt = Math.round((totalDue * 0.5) * 100) / 100
    if (percent === '25') newAmt = Math.round((totalDue * 0.25) * 100) / 100

    setAmountStr(newAmt.toString())
    setActivePreset(percent)
  }

  function handleAmountChange(val: string) {
    setAmountStr(val)
    setActivePreset('custom')
  }

  function handleCopyUpi() {
    if (!upiId) return
    navigator.clipboard.writeText(upiId)
    setCopiedUpi(true)
    setTimeout(() => setCopiedUpi(false), 2000)
  }

  function toggleQr() {
    setIsQrVisible((prev) => !prev)
  }

  if (!upiId || totalDue <= 0) return null

  return (
    <div
      className={cn(
        'bg-gradient-to-r from-[#FAF4E6] to-[#FFFDF7] border border-[#E8D5AC] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden transition-all',
        className
      )}
    >
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-[#3F6B3A]/10 text-[#3F6B3A] border border-[#3F6B3A]/20 flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4 text-[#3F6B3A]" />
          </span>
          <div>
            <h4 className="text-sm font-bold text-[#283128] flex items-center gap-1.5">
              <span>{isTe ? 'తక్షణ UPI & QR చెల్లింపు' : 'UPI & QR Payment'}</span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-[#3F6B3A] text-white">
                Scan to Pay
              </span>
            </h4>
            <p className="text-xs text-[#65705F]">
              {isTe
                ? 'పూర్తి మొత్తం లేదా కావలసినంత విడతలవారీగా చెల్లించవచ్చు.'
                : 'Pay in full or enter custom installment amount.'}
            </p>
          </div>
        </div>

        {/* Total Outstanding Reference Badge */}
        <div className="text-left sm:text-right bg-white sm:bg-transparent px-3 py-1.5 rounded-xl border border-[#DDD8C9] sm:border-0">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#966B24] block">
            {isTe ? 'మొత్తం బాకీ' : 'Total Outstanding'}
          </span>
          <span className="text-base font-black text-[#283128]">
            ₹{totalDue.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Amount Input & Preset Chips */}
      <div className="space-y-2.5 pt-1 border-t border-[#DDD8C9]/70">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Manual Amount Input Box */}
          <div className="flex-1">
            <label className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block mb-1">
              {isTe ? 'చెల్లించదలచిన మొత్తం (Installment / Custom Amount)' : 'Payment Amount to Pay Now'}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-black text-[#3F6B3A]">
                ₹
              </span>
              <input
                type="number"
                min="1"
                step="any"
                value={amountStr}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-3.5 py-2.5 bg-white border border-[#DDD8C9] rounded-xl text-base font-black text-[#283128] focus:ring-2 focus:ring-[#3F6B3A] focus:outline-none transition-all shadow-2xs"
              />
            </div>
          </div>

          {/* Quick Preset Buttons (100%, 50%, 25%) */}
          <div className="sm:w-auto">
            <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block mb-1">
              {isTe ? 'త్వరిత ఎంపిక (Presets)' : 'Quick Installment Presets'}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleSelectPreset('100')}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer',
                  activePreset === '100'
                    ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-xs'
                    : 'bg-white text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                )}
              >
                {isTe ? 'పూర్తి బాకీ (100%)' : 'Full (100%)'}
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('50')}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer',
                  activePreset === '50'
                    ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-xs'
                    : 'bg-white text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                )}
              >
                50% (₹{Math.round(totalDue * 0.5).toLocaleString('en-IN')})
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('25')}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer',
                  activePreset === '25'
                    ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-xs'
                    : 'bg-white text-[#283128] border-[#DDD8C9] hover:bg-[#F7F4EA]'
                )}
              >
                25% (₹{Math.round(totalDue * 0.25).toLocaleString('en-IN')})
              </button>
            </div>
          </div>
        </div>

        {/* Live Calculation Preview */}
        <div className="flex flex-wrap items-center justify-between text-xs text-[#65705F] px-1">
          {validAmount > 0 && (
            <p>
              {remainingAfterPayment > 0 ? (
                <span>
                  {isTe ? 'ఈ చెల్లింపు తర్వాత మిగిలిన బాకీ: ' : 'Remaining balance after this payment: '}
                  <strong className="text-[#283128] font-black">
                    ₹{remainingAfterPayment.toLocaleString('en-IN')}
                  </strong>
                </span>
              ) : remainingAfterPayment === 0 ? (
                <span className="text-emerald-700 font-bold">
                  {isTe ? '✓ పూర్తి బాకీ క్లియర్ అవుతుంది' : '✓ Full balance will be settled'}
                </span>
              ) : (
                <span className="text-[#C8943D] font-bold">
                  {isTe
                    ? `+ అదనపు అడ్వాన్స్ మొత్తం: ₹${Math.abs(remainingAfterPayment).toLocaleString('en-IN')}`
                    : `+ Excess Advance Payment: ₹${Math.abs(remainingAfterPayment).toLocaleString('en-IN')}`}
                </span>
              )}
            </p>
          )}

          {/* VPA Copy Pill */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono text-[#65705F] bg-white px-2 py-0.5 rounded border border-[#DDD8C9]">
              {upiId}
            </span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="p-1 text-[#65705F] hover:text-[#283128] cursor-pointer"
              title="Copy UPI ID"
            >
              {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Call to Action: Generate QR vs Hide QR Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={toggleQr}
          disabled={validAmount <= 0}
          className={cn(
            'w-full py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95 disabled:opacity-50',
            isQrVisible
              ? 'bg-[#FAF4E6] hover:bg-[#F3E7C9] text-[#8A5A32] border border-[#E8D5AC]'
              : 'bg-[#3F6B3A] hover:bg-[#2F562C] text-white'
          )}
        >
          {isQrVisible ? (
            <>
              <ChevronUp className="w-4 h-4" />
              <span>
                {isTe ? 'QR కోడ్ దాచండి (Hide QR Code)' : 'Hide Payment QR'}
              </span>
            </>
          ) : (
            <>
              <QrCode className="w-4 h-4" />
              <span>
                {isTe
                  ? `₹${validAmount.toLocaleString('en-IN')} కోసం QR కోడ్ రూపొందించండి`
                  : `Generate QR for ₹${validAmount.toLocaleString('en-IN')}`}
              </span>
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Smooth Expandable In-Place QR & UPI Drawer */}
      {isQrVisible && validAmount > 0 && (
        <div className="pt-4 border-t border-[#DDD8C9] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="bg-white border border-[#DDD8C9] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-5">
            {/* The Live Generated QR Code */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="p-3 bg-white rounded-2xl border-2 border-[#3F6B3A]/30 shadow-md">
                <QRCodeSVG value={upiUri} size={150} level="M" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#65705F]">
                Scan with any UPI App
              </span>
            </div>

            {/* Scanning Details & Direct Mobile Intent Link */}
            <div className="flex-1 space-y-3 text-center sm:text-left">
              <div>
                <span className="text-[10px] font-bold text-[#65705F] uppercase tracking-wider block">
                  {isTe ? 'స్కాన్ చేసి చెల్లించే మొత్తం' : 'Amount to be paid'}
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#3F6B3A]">
                  ₹{validAmount.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-[#65705F]">
                  {isTe ? 'స్వీకర్త (Payee): ' : 'Payee: '}
                  <strong className="text-[#283128]">{payeeName}</strong>
                </p>
              </div>

              {/* Mobile Direct Pay Button */}
              <div>
                <a
                  href={upiUri}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 bg-[#3F6B3A] hover:bg-[#2F562C] text-white font-black rounded-xl text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>
                    {isTe
                      ? `ఫోన్‌పే / GPay లో ఓపెన్ చేయండి (₹${validAmount.toLocaleString('en-IN')})`
                      : `Pay ₹${validAmount.toLocaleString('en-IN')} in PhonePe / GPay`}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <p className="text-[10px] text-[#65705F] mt-1.5">
                  {isTe
                    ? 'మీ ఫోన్‌లో ఏదైనా UPI యాప్ ద్వారా సురక్షితంగా చెల్లించవచ్చు.'
                    : 'Works with PhonePe, Google Pay, Paytm, BHIM, and all banking apps.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InteractiveUpiWidget
