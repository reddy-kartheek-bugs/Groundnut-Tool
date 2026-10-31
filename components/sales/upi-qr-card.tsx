'use client'

import { useState, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { QrCode, Copy, Check, Smartphone, Download, Share2, Loader2 } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'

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
  const { t } = useTranslation()
  const qrRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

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
        const height = 750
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
        const boxY = 175
        const boxSize = 340
        ctx.beginPath()
        ctx.roundRect(boxX, boxY, boxSize, boxSize, 20)
        ctx.fill()
        ctx.stroke()

        // Draw the QR Code image inside the box
        ctx.drawImage(img, boxX + 25, boxY + 25, 290, 290)

        // Amount Due Banner
        ctx.fillStyle = '#FAF4E6'
        ctx.fillRect(40, 535, width - 80, 75)
        ctx.strokeStyle = '#E8D5AC'
        ctx.lineWidth = 1.5
        ctx.strokeRect(40, 535, width - 80, 75)

        ctx.fillStyle = '#65705F'
        ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.fillText('TOTAL BALANCE PAYABLE', width / 2, 560)

        ctx.fillStyle = '#283128'
        ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        ctx.fillText(
          `₹${cleanAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          width / 2,
          595
        )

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

      const fileName = `Patti_${saleNumber}_UPI_QR.png`
      const file = new File([blob], fileName, { type: 'image/png' })

      // Check if Web Share API with files is supported (Supported on Android Chrome & iOS Safari)
      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `UPI Payment QR - ${saleNumber}`,
          text: `Payment QR for Groundnut Sale Patti ${saleNumber}\nPayee: ${payeeName}\nAmount Due: ₹${cleanAmount.toLocaleString('en-IN')}\nUPI ID: ${upiId}\nDirect Pay Link: ${upiUri}`,
        })
      } else {
        // Fallback for Desktop / Unsupported devices:
        // 1. Download the high-res QR image
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        // 2. Open WhatsApp with prefilled message
        const cleanPhone = (customerPhone || '').replace(/[^0-9]/g, '')
        const messageText = encodeURIComponent(
          `*Payment QR for Groundnut Sale Patti ${saleNumber}*\nPayee: ${payeeName}\nAmount Due: ₹${cleanAmount.toLocaleString('en-IN')}\nUPI ID: ${upiId}\nDirect Pay Link: ${upiUri}\n\n(QR image has been downloaded, please attach to this chat)`
        )
        const waUrl = cleanPhone
          ? `https://wa.me/${cleanPhone}?text=${messageText}`
          : `https://wa.me/?text=${messageText}`
        window.open(waUrl, '_blank')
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
      a.download = `Patti_${saleNumber}_UPI_QR.png`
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
  )
}
