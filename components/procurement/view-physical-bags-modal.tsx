'use client'

import { useState } from 'react'
import { Scale, X, Layers } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'

export interface PhysicalBagRecord {
  id: string
  bagNumber: number
  weightKg: number
  notes?: string | null
}

interface ViewPhysicalBagsModalProps {
  purchaseNumber: string
  supplierName: string
  village?: string | null
  variety: string
  stockState: string
  totalWeightKg: number
  equivalentBags: number
  referenceBagWeightKg: number
  bags: PhysicalBagRecord[]
  triggerText?: string
  triggerClassName?: string
}

export function ViewPhysicalBagsModal({
  purchaseNumber,
  supplierName,
  village,
  variety,
  stockState,
  totalWeightKg,
  equivalentBags,
  referenceBagWeightKg,
  bags,
  triggerText,
  triggerClassName,
}: ViewPhysicalBagsModalProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  const physicalBagCount = bags.length
  const avgBagWeight =
    physicalBagCount > 0 ? Math.round((totalWeightKg / physicalBagCount) * 1000) / 1000 : 0

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          triggerClassName ||
          'inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF4E6] hover:bg-[#F2E7CD] text-[#8A5A32] border border-[#E8D5AC] text-[11px] font-bold transition-colors cursor-pointer shadow-2xs'
        }
      >
        <Layers className="w-3 h-3 text-[#C8943D]" />
        <span>{triggerText || `${physicalBagCount} bags`}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-2xl max-h-[90vh] shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#F7F4EA]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] text-[#8A5A32] flex items-center justify-center shrink-0">
                  <Scale className="w-5 h-5 text-[#3F6B3A]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#283128] text-base leading-snug">
                    {t('procurement.bagWiseEntry') || 'Physical Bag Weighment Sheet'}
                  </h3>
                  <p className="text-xs text-[#65705F]">
                    {purchaseNumber} • {supplierName} {village ? `(${village})` : ''} • {variety} ({stockState})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1.5 rounded-lg hover:bg-[#DDD8C9]/30 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Telemetry Summary Bar */}
            <div className="p-4 bg-[#FAF4E6] border-b border-[#E8D5AC] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
                  {t('procurement.physicalBags') || 'Physical Bags'}
                </span>
                <p className="text-base font-black text-[#283128]">
                  {physicalBagCount} <span className="text-xs font-semibold text-[#65705F]">bags</span>
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
                  {t('procurement.actualWeightKg') || 'Total Actual Weight'}
                </span>
                <p className="text-base font-black text-[#3F6B3A]">
                  {totalWeightKg.toLocaleString('en-IN', { minimumFractionDigits: 1 })}{' '}
                  <span className="text-xs font-semibold text-[#65705F]">KG</span>
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
                  {t('procurement.avgBagWeight') || 'Avg Bag Weight'}
                </span>
                <p className="text-base font-black text-[#283128]">
                  {avgBagWeight.toFixed(2)}{' '}
                  <span className="text-xs font-semibold text-[#65705F]">KG/bag</span>
                </p>
              </div>

              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
                  {t('procurement.standardBagEquivalent') || 'Standard Equiv.'}
                </span>
                <p className="text-base font-black text-[#8A5A32]">
                  {Number(equivalentBags).toFixed(2)}{' '}
                  <span className="text-[10px] font-semibold text-[#65705F]">
                    ({referenceBagWeightKg}kg ref)
                  </span>
                </p>
              </div>
            </div>

            {/* Bags Grid / Sheet */}
            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {bags.length === 0 ? (
                <div className="p-6 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] text-xs text-[#65705F]">
                  {t('procurement.noBagsRecorded') ||
                    'Direct total entry (Individual physical bag measurements were not recorded for this lot).'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {bags.map((b) => (
                    <div
                      key={b.id || b.bagNumber}
                      className="p-2.5 rounded-xl border border-[#DDD8C9] bg-white shadow-2xs hover:border-[#3F6B3A]/40 transition-colors flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#FAF4E6] border border-[#E8D5AC] text-[#8A5A32] font-black text-[10px] flex items-center justify-center shrink-0">
                          {b.bagNumber}
                        </span>
                        <div>
                          <p className="text-xs font-black text-[#283128]">
                            {Number(b.weightKg).toFixed(1)}{' '}
                            <span className="text-[10px] font-normal text-[#65705F]">KG</span>
                          </p>
                          {b.notes && (
                            <p className="text-[9px] text-[#65705F] truncate max-w-[80px]" title={b.notes}>
                              {b.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-[#DDD8C9] bg-[#F7F4EA] flex items-center justify-between">
              <span className="text-[11px] text-[#65705F]">
                Actual measured KG is the authoritative stock quantity.
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 rounded-xl border border-[#DDD8C9] bg-white text-xs font-bold text-[#283128] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
              >
                {t('common.close') || 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
