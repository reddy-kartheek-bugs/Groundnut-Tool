'use client'

import { useState } from 'react'
import { MessageSquare, Copy, Check, ExternalLink } from 'lucide-react'
import { getOrCreateContactShareToken } from '@/modules/contacts/share-actions'
import { buildStatementWhatsAppMessage, getWhatsAppShareUrl } from '@/lib/whatsapp'
import { useTranslation } from '@/lib/i18n/context'

interface ShareStatementButtonProps {
  contactId: string
  contactName: string
  contactPhone?: string | null
  contactType: string
  totalAmount: number
  totalPaid: number
  netDue: number
  businessName?: string
  upiId?: string | null
  initialToken?: string | null
  canCreateShareToken?: boolean
}

export function ShareStatementButton({
  contactId,
  contactName,
  contactPhone,
  contactType,
  totalAmount,
  totalPaid,
  netDue,
  businessName,
  upiId,
  initialToken,
  canCreateShareToken = true,
}: ShareStatementButtonProps) {
  const { locale } = useTranslation()
  const [token, setToken] = useState<string | null>(initialToken || null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  async function resolveToken(): Promise<string> {
    if (token) return token
    if (!canCreateShareToken) {
      throw new Error('Only administrators can create public statement share links.')
    }
    setLoading(true)
    try {
      const newToken = await getOrCreateContactShareToken(contactId)
      setToken(newToken)
      return newToken
    } finally {
      setLoading(false)
    }
  }

  async function handleOpenWhatsApp() {
    try {
      const activeToken = await resolveToken()
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const statementUrl = `${origin}/p/statement/${activeToken}`

      const dateLocale = locale === 'te' ? 'te-IN' : 'en-IN'
      const asOfDate = new Date().toLocaleDateString(dateLocale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })

      const message = buildStatementWhatsAppMessage(
        {
          businessName,
          contactName,
          contactType,
          totalBilledOrSupplied: totalAmount,
          totalPaid,
          netBalanceDue: netDue,
          asOfDate,
          statementUrl,
          upiId,
        },
        locale as 'en' | 'te'
      )

      const url = getWhatsAppShareUrl(contactPhone, message)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      console.error('Failed to open WhatsApp:', err)
    }
  }

  async function handleCopyLink() {
    try {
      const activeToken = await resolveToken()
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const url = `${origin}/p/statement/${activeToken}`
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy statement link:', err)
    }
  }

  async function handleViewPortal() {
    try {
      const activeToken = await resolveToken()
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const url = `${origin}/p/statement/${activeToken}`
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      console.error('Failed to open statement link:', err)
    }
  }

  return (
    <div className="relative inline-block">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleOpenWhatsApp}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
          title="Share digital statement via WhatsApp"
        >
          <MessageSquare className="w-4 h-4 fill-white" />
          <span>{loading ? 'Preparing...' : locale === 'te' ? 'ఖాతా పట్టీ (WhatsApp)' : 'Share Statement'}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          disabled={loading}
          className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
          title="Copy public statement link"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-[#65705F]" />}
        </button>

        <button
          type="button"
          onClick={handleViewPortal}
          disabled={loading}
          className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
          title="Open customer portal in new tab"
        >
          <ExternalLink className="w-4 h-4 text-[#3F6B3A]" />
        </button>
      </div>
    </div>
  )
}
