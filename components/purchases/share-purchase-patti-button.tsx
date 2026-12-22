'use client'

import { MessageSquare } from 'lucide-react'
import { buildPurchasePattiWhatsAppMessage, getWhatsAppShareUrl, type PurchasePattiMessageData } from '@/lib/whatsapp'
import { useTranslation } from '@/lib/i18n/context'

interface SharePurchasePattiButtonProps {
  data: PurchasePattiMessageData
}

export function SharePurchasePattiButton({ data }: SharePurchasePattiButtonProps) {
  const { locale } = useTranslation()

  function handleShare() {
    const message = buildPurchasePattiWhatsAppMessage(data, locale as 'en' | 'te')
    const url = getWhatsAppShareUrl(data.supplierPhone, message)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
      title="Share Purchase Patti on WhatsApp"
    >
      <MessageSquare className="w-4 h-4 fill-white" />
      <span>{locale === 'te' ? 'వాట్సాప్‌లో పట్టీ పంపండి' : 'Share Patti on WhatsApp'}</span>
    </button>
  )
}
