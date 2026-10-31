'use client'

import { useState, useActionState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { QrCode, CheckCircle2, AlertCircle, Save, ShieldCheck } from 'lucide-react'
import { updateTenantUpiSettingsAction, SettingsActionState } from '@/modules/settings/actions'
import { useTranslation } from '@/lib/i18n/context'

interface UpiSettingsFormProps {
  initialUpiId: string | null
  initialPayeeName: string | null
}

export function UpiSettingsForm({ initialUpiId, initialPayeeName }: UpiSettingsFormProps) {
  const { t } = useTranslation()
  const [state, formAction, isPending] = useActionState<SettingsActionState | null, FormData>(
    updateTenantUpiSettingsAction,
    null
  )

  const [upiId, setUpiId] = useState(initialUpiId || '')
  const [payeeName, setPayeeName] = useState(initialPayeeName || '')

  // Generate preview UPI URI (Standard VPA without hardcoded amount)
  const previewUri = upiId.trim()
    ? `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(
        payeeName.trim() || 'Business'
      )}&cu=INR&tn=${encodeURIComponent('Payment')}`
    : null

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state?.success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-700 font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t('settings.upiUpdatedSuccess')}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Inputs */}
        <div className="lg:col-span-7 space-y-4">
          {/* UPI ID (VPA) */}
          <div className="space-y-1.5">
            <label htmlFor="upiId" className="block text-xs font-bold text-[#283128] uppercase tracking-wider">
              {t('settings.upiIdLabel')}
            </label>
            <div className="relative">
              <input
                id="upiId"
                name="upiId"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder={t('settings.upiIdPlaceholder')}
                className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-sm font-mono text-[#283128] placeholder:text-[#65705F]/50 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] transition-all"
              />
            </div>
            <p className="text-[11px] text-[#65705F]">
              {t('settings.upiIdDesc')}
            </p>
          </div>

          {/* Payee / Business Name */}
          <div className="space-y-1.5">
            <label htmlFor="upiPayeeName" className="block text-xs font-bold text-[#283128] uppercase tracking-wider">
              {t('settings.upiPayeeNameLabel')}
            </label>
            <input
              id="upiPayeeName"
              name="upiPayeeName"
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              placeholder={t('settings.upiPayeeNamePlaceholder')}
              className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-sm text-[#283128] placeholder:text-[#65705F]/50 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] transition-all"
            />
            <p className="text-[11px] text-[#65705F]">
              {t('settings.upiPayeeNameDesc')}
            </p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isPending ? 'Saving...' : t('settings.saveUpiSettings')}</span>
            </button>
          </div>
        </div>

        {/* Live Preview Card */}
        <div className="lg:col-span-5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-4 flex flex-col items-center text-center justify-center space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#3F6B3A] uppercase tracking-wider">
            <QrCode className="w-4 h-4" />
            <span>{t('settings.upiPreviewTitle')}</span>
          </div>

          {previewUri ? (
            <div className="p-3 bg-white border border-[#DDD8C9] rounded-xl shadow-xs">
              <QRCodeSVG
                value={previewUri}
                size={140}
                level="M"
                includeMargin={false}
              />
            </div>
          ) : (
            <div className="w-[140px] h-[140px] bg-white border border-dashed border-[#DDD8C9] rounded-xl flex flex-col items-center justify-center p-3 text-center">
              <QrCode className="w-8 h-8 text-[#DDD8C9] mb-1" />
              <span className="text-[10px] text-[#65705F]">Enter UPI ID to preview live QR</span>
            </div>
          )}

          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#283128]">{payeeName.trim() || 'Your Business Name'}</p>
            <p className="text-[11px] font-mono text-[#65705F]">{upiId.trim() || 'name@bank'}</p>
          </div>

          <div className="w-full pt-2 border-t border-[#DDD8C9]/70 flex items-center justify-center gap-1 text-[10px] font-medium text-[#3F6B3A]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Direct to Bank (0% Gateway Fee)</span>
          </div>
        </div>
      </div>
    </form>
  )
}
