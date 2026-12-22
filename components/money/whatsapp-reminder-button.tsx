'use client'

import { useState } from 'react'
import { MessageSquare } from 'lucide-react'
import { getOrCreateContactShareToken } from '@/modules/contacts/share-actions'
import { buildPaymentReminderWhatsAppMessage, getWhatsAppShareUrl } from '@/lib/whatsapp'
import { useTranslation } from '@/lib/i18n/context'

interface WhatsAppReminderButtonProps {
  contactId: string
  contactName: string
  contactPhone?: string | null
  amountDue: number
  oldestSaleDate?: string | null
  businessName?: string
  upiId?: string | null
  initialToken?: string | null
}

export function WhatsAppReminderButton({
  contactId,
  contactName,
  contactPhone,
  amountDue,
  oldestSaleDate,
  businessName,
  upiId,
  initialToken,
}: WhatsAppReminderButtonProps) {
  const { locale } = useTranslation()
  const [token, setToken] = useState<string | null>(initialToken || null)
  const [loading, setLoading] = useState(false)

  async function handleSendReminder() {
    setLoading(true)
    try {
      let activeToken = token
      if (!activeToken) {
        activeToken = await getOrCreateContactShareToken(contactId)
        setToken(activeToken)
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const statementUrl = `${origin}/p/statement/${activeToken}`

      const daysOverdue = oldestSaleDate
        ? Math.max(
            0,
            Math.floor((Date.now() - new Date(oldestSaleDate).getTime()) / (1000 * 60 * 60 * 24))
          )
        : undefined

      const message = buildPaymentReminderWhatsAppMessage(
        {
          businessName,
          customerName: contactName,
          amountDue,
          daysOverdue,
          statementUrl,
          upiId,
        },
        locale as 'en' | 'te'
      )

      const url = getWhatsAppShareUrl(contactPhone, message)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      console.error('Failed to send reminder via WhatsApp:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleSendReminder}
      disabled={loading || amountDue <= 0}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25D366] hover:bg-[#1EBE5D] disabled:opacity-40 text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
      title="Send Payment Reminder on WhatsApp"
    >
      <MessageSquare className="w-3.5 h-3.5 fill-white" />
      <span>{loading ? 'Opening...' : locale === 'te' ? 'రిమైండర్' : 'Remind'}</span>
    </button>
  )
}
