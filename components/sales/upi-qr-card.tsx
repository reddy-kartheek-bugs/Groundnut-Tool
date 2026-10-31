'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { QrCode, Copy, Check, Smartphone } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'

interface UpiQrCardProps {
  upiId: string
  payeeName: string
  amountDue: number
  saleNumber: string
}

export function UpiQrCard({ upiId, payeeName, amountDue, saleNumber }: UpiQrCardProps) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)

  if (!upiId || amountDue <= 0) return null

  const cleanAmount = Number(amountDue.toFixed(2))
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
    payeeName.trim() || 'Business'
  )}&am=${cleanAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Patti_${saleNumber}`)}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(upiUri)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-[#FAF4E6] border-2 border-[#E8D5AC] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:border print:border-[#DDD8C9] print:bg-white print:p-3 print:rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E8D5AC] pb-3 print:pb-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#3F6B3A]/10 text-[#3F6B3A] flex items-center justify-center print:hidden">
            <QrCode className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-black text-[#283128] uppercase tracking-wider block">
              {t('sales.scanToPayUpi')}
            </span>
            <span className="text-[10px] text-[#65705F]">
              {t('sales.prefilledAmountNote')}
            </span>
          </div>
        </div>

        <span className="text-[10px] font-bold text-[#3F6B3A] bg-[#3F6B3A]/10 border border-[#3F6B3A]/20 px-2.5 py-0.5 rounded-full shrink-0">
          0% Fees
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
        {/* QR Code Container */}
        <div className="p-3 bg-white border border-[#DDD8C9] rounded-xl shadow-xs shrink-0 flex flex-col items-center">
          <QRCodeSVG
            value={upiUri}
            size={135}
            level="M"
            includeMargin={false}
          />
          <div className="mt-2 text-[9px] font-bold text-[#65705F] uppercase tracking-wider">
            BHIM · UPI
          </div>
        </div>

        {/* Payment Details */}
        <div className="space-y-2.5 text-center sm:text-left flex-1 min-w-0">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#65705F] block">
              Payable Balance
            </span>
            <div className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
              ₹{cleanAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="space-y-1 bg-white/70 border border-[#E8D5AC] rounded-xl p-2.5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-[#65705F] text-[11px]">Payee:</span>
              <span className="font-bold text-[#283128] truncate">{payeeName}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-[#65705F] text-[11px]">UPI ID:</span>
              <span className="font-mono font-bold text-[#3F6B3A] text-[11px] truncate">{upiId}</span>
            </div>
          </div>

          {/* Action Buttons (Hidden when printing) */}
          <div className="flex flex-wrap items-center gap-2 pt-1 justify-center sm:justify-start print:hidden">
            {/* Mobile Direct Pay Button */}
            <a
              href={upiUri}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{t('sales.payViaUpiApp')}</span>
            </a>

            {/* Copy Link Button */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#3F6B3A]" /> : <Copy className="w-3.5 h-3.5 text-[#65705F]" />}
              <span>{copied ? t('sales.copiedUpiLink') : 'Copy UPI Link'}</span>
            </button>
          </div>

          <p className="text-[10px] text-[#65705F] pt-0.5 print:hidden">
            Supported: <strong className="text-[#283128]">{t('sales.supportedUpiApps')}</strong>
          </p>
        </div>
      </div>
    </div>
  )
}
