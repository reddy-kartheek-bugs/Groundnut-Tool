'use client'

import { useState, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  QrCode,
  Copy,
  Check,
  Smartphone,
  Download,
  Share2,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { cn } from '@/lib/utils'

interface UpiQrCardProps {
  upiId: string
  payeeName: string
  amountDue: number
  saleNumber: string
  customerPhone?: string | null
  customerName?: string
}

export function UpiQrCard({
  upiId,
  payeeName,
  amountDue,
  saleNumber,
  customerPhone,
  customerName,
}: UpiQrCardProps) {
  const { t, locale } = useTranslation()
  const isTe = locale === 'te'
  const qrRef = useRef<HTMLDivElement>(null)

  const initialAmount = amountDue > 0 ? Math.round(amountDue * 100) / 100 : 0
  const [amountStr, setAmountStr] = useState<string>(initialAmount.toString())
  const [activePreset, setActivePreset] = useState<'100' | '50' | '25' | 'custom'>('100')
  const [isQrVisible, setIsQrVisible] = useState<boolean>(false)

  const [copied, setCopied] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  if (!upiId || amountDue <= 0) return null

  const parsedAmount = parseFloat(amountStr)
  const validAmount = !isNaN(parsedAmount) && parsedAmount > 0 ? Math.round(parsedAmount * 100) / 100 : 0
  const remainingAfterPayment = Number((amountDue - validAmount).toFixed(2))

  const upiUri = validAmount > 0
    ? `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
        payeeName.trim() || 'Business'
      )}&am=${validAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Patti_${saleNumber}`)}`
    : ''

  function handleSelectPreset(percent: '100' | '50' | '25') {
    let newAmt = amountDue
    if (percent === '50') newAmt = Math.round((amountDue * 0.5) * 100) / 100
    if (percent === '25') newAmt = Math.round((amountDue * 0.25) * 100) / 100

    setAmountStr(newAmt.toString())
    setActivePreset(percent)
  }

  function handleAmountChange(val: string) {
    setAmountStr(val)
    setActivePreset('custom')
  }

  const handleCopyLink = () => {
    if (!upiUri) return
    navigator.clipboard.writeText(upiUri)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Generate Branded High-Resolution PNG from QR Code
  const generateQrImageBlob = async (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const svgElement = qrRef.current?.querySelector('svg')
      if (!svgElement) {
        resolve(null)
        return
      }

      const svgData = new XMLSerializer().serializeToString(svgElement)
      const svgBase64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)))

      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const width = 600
        const height = 780
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }

        // Background
        ctx.fillStyle = '#FFFDF7'
        ctx.fillRect(0, 0, width, height)

        // Header Top Bar
        ctx.fillStyle = '#3F6B3A'
        ctx.fillRect(0, 0, width, 65)

        ctx.fillStyle = '#FFFFFF'
        ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('GROUNDNUT BUSINESS OS', width / 2, 40)

        // Payee Name
        ctx.fillStyle = '#283128'
        ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.fillText(payeeName.trim() || 'Business Payee', width / 2, 115)

        // Bill / Patti Info
        ctx.fillStyle = '#65705F'
        ctx.font = '15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        const billLabel = customerName
          ? `Sales Patti: ${saleNumber} · To: ${customerName}`
          : `Sales Patti: ${saleNumber}`
        ctx.fillText(billLabel, width / 2, 145)

        // QR Box Card
        ctx.fillStyle = '#FFFFFF'
        ctx.strokeStyle = '#DDD8C9'
        ctx.lineWidth = 3
        const boxX = (width - 340) / 2
        const boxY = 170
        const boxSize = 340
        ctx.beginPath()
        ctx.roundRect(boxX, boxY, boxSize, boxSize, 20)
        ctx.fill()
        ctx.stroke()

        // Draw the QR Code image inside the box
        ctx.drawImage(img, boxX + 25, boxY + 25, 290, 290)

        // Amount Due / Installment Banner
        ctx.fillStyle = '#FAF4E6'
        ctx.fillRect(40, 530, width - 80, 85)
        ctx.strokeStyle = '#E8D5AC'
        ctx.lineWidth = 1.5
        ctx.strokeRect(40, 530, width - 80, 85)

        ctx.fillStyle = '#65705F'
        ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        const headerText = validAmount === amountDue
          ? 'TOTAL BILL BALANCE'
          : 'PARTIAL INSTALLMENT / ADVANCE PAYMENT'
        ctx.fillText(headerText, width / 2, 555)

        ctx.fillStyle = '#283128'
        ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.fillText(
          `₹${validAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          width / 2,
          588
        )

        if (validAmount !== amountDue) {
          ctx.fillStyle = '#8A5A32'
          ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
          const remText = remainingAfterPayment > 0
            ? `Remaining Balance After Payment: ₹${remainingAfterPayment.toLocaleString('en-IN')}`
            : `Excess Advance Payment: ₹${Math.abs(remainingAfterPayment).toLocaleString('en-IN')}`
          ctx.fillText(remText, width / 2, 606)
        }

        // UPI ID
        ctx.fillStyle = '#3F6B3A'
        ctx.font = 'bold 16px monospace'
        ctx.fillText(`UPI ID: ${upiId}`, width / 2, 645)

        // Footer App List
        ctx.fillStyle = '#65705F'
        ctx.font = '13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.fillText('Scan with Google Pay · PhonePe · Paytm · BHIM', width / 2, 680)

        ctx.fillStyle = '#3F6B3A'
        ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.fillText('Direct Bank Settlement · 0% Gateway Fees', width / 2, 710)

        canvas.toBlob((blob) => {
          resolve(blob)
        }, 'image/png')
      }
      img.onerror = () => resolve(null)
      img.src = svgBase64
    })
  }

  // Share QR Image directly via WhatsApp / Native Share
  const handleShareQrOnWhatsApp = async () => {
    setIsSharing(true)
    try {
      const blob = await generateQrImageBlob()
      if (!blob) throw new Error('Could not generate QR image')

      const isPartial = validAmount !== amountDue
      const fileName = `Patti_${saleNumber}_${isPartial ? 'PartPay_' : ''}UPI_QR.png`
      const file = new File([blob], fileName, { type: 'image/png' })

      const amountFormatted = `₹${validAmount.toLocaleString('en-IN')}`
      const totalFormatted = `₹${amountDue.toLocaleString('en-IN')}`

      let shareNote = `Payment QR for Groundnut Sale Patti ${saleNumber}\nPayee: ${payeeName}\nAmount to Pay: ${amountFormatted}`
      if (isPartial) {
        shareNote += `\n(Total Bill Due: ${totalFormatted} | Remaining After: ₹${remainingAfterPayment.toLocaleString('en-IN')})`
      }
      shareNote += `\nUPI ID: ${upiId}\nDirect Pay Link: ${upiUri}`

      // Check if Web Share API with files is supported (Android Chrome & iOS Safari)
      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `UPI Payment QR - ${saleNumber}`,
          text: shareNote,
        })
      } else {
        // Fallback for Desktop / Unsupported devices:
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        // Try copying image to clipboard for instant Ctrl+V / Cmd+V paste in WhatsApp Web
        if (typeof window !== 'undefined' && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob }),
            ])
          } catch {
            // Clipboard image write can fail if document is not focused; continue with download fallback
          }
        }

        const cleanPhone = (customerPhone || '').replace(/[^0-9]/g, '')
        const messageText = encodeURIComponent(
          `*${shareNote}*\n\n(QR image has been downloaded & copied to clipboard - press Ctrl+V/Cmd+V to paste)`
        )
        const waUrl = cleanPhone
          ? `https://wa.me/${cleanPhone}?text=${messageText}`
          : `https://wa.me/?text=${messageText}`
        window.open(waUrl, '_blank', 'noopener,noreferrer')
      }
    } catch (err: unknown) {
      if ((err as Error)?.name !== 'AbortError') {
        console.error('Error sharing QR image:', err)
      }
    } finally {
      setIsSharing(false)
    }
  }

  // Direct Download of QR Image
  const handleDownloadQrImage = async () => {
    setIsDownloading(true)
    try {
      const blob = await generateQrImageBlob()
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const isPartial = validAmount !== amountDue
      a.download = `Patti_${saleNumber}_${isPartial ? 'Part_' : ''}UPI_QR.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } finally {
      setIsDownloading(false)
    }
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
              {isTe
                ? 'పూర్తి మొత్తం లేదా కావలసినంత విడతలవారీగా చెల్లించవచ్చు (0% రుసుము)'
                : 'Pay in full or enter custom installment amount (0% fee)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right">
            <span className="text-[10px] font-bold text-[#65705F] uppercase block">
              {isTe ? 'మొత్తం బాకీ' : 'Bill Balance Due'}
            </span>
            <span className="text-sm font-black text-[#283128]">
              ₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <span className="text-[10px] font-bold text-[#3F6B3A] bg-[#3F6B3A]/10 border border-[#3F6B3A]/20 px-2 py-0.5 rounded-full shrink-0 hidden sm:inline-block">
            0% Fees
          </span>
        </div>
      </div>

      {/* Amount Input & Preset Chips (Interactive & Hidden on Print) */}
      <div className="space-y-2.5 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Manual Amount Input Box */}
          <div className="flex-1">
            <label className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block mb-1">
              {isTe ? 'చెల్లించదలచిన మొత్తం (Manual / Installment Amount)' : 'Installment / Advance Amount (₹)'}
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
              {isTe ? 'త్వరిత ఎంపిక (Presets)' : 'Quick Presets'}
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
                50% (₹{Math.round(amountDue * 0.5).toLocaleString('en-IN')})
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
                25% (₹{Math.round(amountDue * 0.25).toLocaleString('en-IN')})
              </button>
            </div>
          </div>
        </div>

        {/* Live Remaining Calculation & Payee Metadata */}
        <div className="flex flex-wrap items-center justify-between text-xs text-[#65705F] px-1 gap-2">
          {validAmount > 0 && (
            <div>
              {remainingAfterPayment > 0 ? (
                <span>
                  {isTe ? 'ఈ చెల్లింపు తర్వాత మిగిలే బాకీ: ' : 'Remaining balance after this payment: '}
                  <strong className="text-[#283128] font-black">
                    ₹{remainingAfterPayment.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </span>
              ) : remainingAfterPayment === 0 ? (
                <span className="text-emerald-700 font-bold">
                  {isTe ? '✓ పూర్తి బాకీ చెల్లించబడుతుంది' : '✓ Full balance will be settled'}
                </span>
              ) : (
                <span className="text-[#8A5A32] font-bold">
                  {isTe
                    ? `+ అదనపు అడ్వాన్స్ మొత్తం: ₹${Math.abs(remainingAfterPayment).toLocaleString('en-IN')}`
                    : `+ Excess Advance Payment: ₹${Math.abs(remainingAfterPayment).toLocaleString('en-IN')}`}
                </span>
              )}
            </div>
          )}

          {/* Payee UPI pill */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[11px] font-mono text-[#3F6B3A] bg-white/80 px-2 py-0.5 rounded border border-[#E8D5AC]">
              {upiId}
            </span>
            <span className="text-[11px] text-[#65705F]">({payeeName})</span>
          </div>
        </div>
      </div>

      {/* Generate QR Toggle Button (Smooth In-Place Expand / Collapse) */}
      <div className="print:hidden">
        <button
          type="button"
          onClick={() => setIsQrVisible((prev) => !prev)}
          disabled={validAmount <= 0}
          className={cn(
            'w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95 disabled:opacity-50',
            isQrVisible
              ? 'bg-[#FAF4E6] hover:bg-[#F3E7C9] text-[#8A5A32] border border-[#E8D5AC]'
              : 'bg-[#3F6B3A] hover:bg-[#2F562C] text-white'
          )}
        >
          {isQrVisible ? (
            <>
              <ChevronUp className="w-4 h-4" />
              <span>{isTe ? 'QR కోడ్ దాచండి (Hide QR Code)' : 'Hide Payment QR'}</span>
            </>
          ) : (
            <>
              <QrCode className="w-4 h-4" />
              <span>
                {isTe
                  ? `₹${validAmount.toLocaleString('en-IN')} కోసం QR కోడ్ రూపొందించండి`
                  : `Generate Payment QR for ₹${validAmount.toLocaleString('en-IN')}`}
              </span>
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Smoothly Expanded QR Container */}
      {(isQrVisible || false) && validAmount > 0 && (
        <div className="pt-3 border-t border-[#E8D5AC] animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
            {/* QR Code Container */}
            <div
              ref={qrRef}
              className="p-3 bg-white border border-[#DDD8C9] rounded-xl shadow-xs shrink-0 flex flex-col items-center"
            >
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

            {/* Payment Details & Actions */}
            <div className="space-y-2.5 text-center sm:text-left flex-1 min-w-0">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#65705F] block">
                  {validAmount === amountDue
                    ? (isTe ? 'చెల్లించాల్సిన మొత్తం' : 'Payable Balance')
                    : (isTe ? 'విడత మొత్తం (Installment Amount)' : 'Installment Payment Amount')}
                </span>
                <div className="text-2xl sm:text-3xl font-black text-[#283128] tracking-tight">
                  ₹{validAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              <div className="space-y-1 bg-white/70 border border-[#E8D5AC] rounded-xl p-2.5 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-[#65705F] text-[11px]">{isTe ? 'స్వీకర్త (Payee):' : 'Payee:'}</span>
                  <span className="font-bold text-[#283128] truncate">{payeeName}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="text-[#65705F] text-[11px]">UPI ID:</span>
                  <span className="font-mono font-bold text-[#3F6B3A] text-[11px] truncate">{upiId}</span>
                </div>
              </div>

              {/* Action Buttons (Hidden when printing) */}
              <div className="flex flex-wrap items-center gap-2 pt-1 justify-center sm:justify-start print:hidden">
                {/* Primary Action: Share QR Image on WhatsApp */}
                <button
                  type="button"
                  disabled={isSharing}
                  onClick={handleShareQrOnWhatsApp}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSharing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{isSharing ? t('sales.generatingQrImage') : t('sales.shareQrOnWhatsApp')}</span>
                </button>

                {/* Mobile Direct Pay Button */}
                <a
                  href={upiUri}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{t('sales.payViaUpiApp')}</span>
                </a>

                {/* Save QR Image Button */}
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={handleDownloadQrImage}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  title={t('sales.downloadQrImage')}
                >
                  {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#3F6B3A]" /> : <Download className="w-3.5 h-3.5 text-[#65705F]" />}
                  <span>{t('sales.downloadQrImage')}</span>
                </button>

                {/* Copy Link Button */}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#3F6B3A]" /> : <Copy className="w-3.5 h-3.5 text-[#65705F]" />}
                  <span>{copied ? t('sales.copiedUpiLink') : 'Copy Link'}</span>
                </button>
              </div>

              <p className="text-[10px] text-[#65705F] pt-0.5 print:hidden">
                Supported: <strong className="text-[#283128]">{t('sales.supportedUpiApps')}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Fallback Display for Print (Always prints the clean full QR if printed) */}
      <div className="hidden print:flex items-center gap-4 pt-2">
        <QRCodeSVG value={upiUri || `upi://pay?pa=${encodeURIComponent(upiId)}&am=${amountDue}`} size={100} level="M" />
        <div className="text-xs space-y-1">
          <p className="font-bold text-[#283128]">{payeeName}</p>
          <p className="font-mono text-[11px] text-[#3F6B3A]">UPI ID: {upiId}</p>
          <p className="text-[#65705F]">Scan to Pay Bill Balance: ₹{amountDue.toLocaleString('en-IN')}</p>
        </div>
      </div>
    </div>
  )
}
