'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Scale,
  Plus,
  Trash2,
  Layers,
  RotateCcw,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n/context'
import { cn } from '@/lib/utils'
import { calculateBagWiseTotals, type BagWiseTotals } from '@/modules/procurement/rules'

export interface BagEntryRow {
  id: string // Client-side unique key
  bagNumber: number
  weightKg: string // string for comfortable typing with decimals
  notes: string
}

interface BagWiseEntryTableProps {
  initialBags?: Array<{ bagNumber: number; weightKg: number; notes?: string | null }>
  referenceBagWeightKg?: number
  disabled?: boolean
  onChange: (
    bags: Array<{ bagNumber: number; weightKg: number; notes: string }>,
    totals: BagWiseTotals
  ) => void
}

export function BagWiseEntryTable({
  initialBags = [],
  referenceBagWeightKg = 43,
  disabled = false,
  onChange,
}: BagWiseEntryTableProps) {
  const { t } = useTranslation()
  const [rows, setRows] = useState<BagEntryRow[]>(() => {
    if (initialBags && initialBags.length > 0) {
      return initialBags.map((b, idx) => ({
        id: `bag-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        bagNumber: b.bagNumber || idx + 1,
        weightKg: b.weightKg ? String(b.weightKg) : '',
        notes: b.notes || '',
      }))
    }
    // Default: 3 initial empty bag rows for immediate field weighing
    return [
      { id: `bag-1-${Date.now()}`, bagNumber: 1, weightKg: '', notes: '' },
      { id: `bag-2-${Date.now()}`, bagNumber: 2, weightKg: '', notes: '' },
      { id: `bag-3-${Date.now()}`, bagNumber: 3, weightKg: '', notes: '' },
    ]
  })

  const inputsRef = useRef<(HTMLInputElement | null)[]>([])

  // Re-calculate totals whenever rows or reference weight change
  const validBags = rows
    .map((r, idx) => ({
      bagNumber: idx + 1,
      weightKg: parseFloat(r.weightKg) || 0,
      notes: r.notes.trim(),
    }))
    .filter((b) => b.weightKg > 0)

  const totals = calculateBagWiseTotals(validBags, referenceBagWeightKg)

  // Notify parent component of changes
  useEffect(() => {
    onChange(validBags, totals)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, referenceBagWeightKg])

  const handleWeightChange = (index: number, val: string) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], weightKg: val }
      return next
    })
  }

  const handleNotesChange = (index: number, val: string) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], notes: val }
      return next
    })
  }

  const handleAddBag = (focusNew = true) => {
    setRows((prev) => {
      const newIndex = prev.length + 1
      const newRow: BagEntryRow = {
        id: `bag-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        bagNumber: newIndex,
        weightKg: '',
        notes: '',
      }
      return [...prev, newRow]
    })

    if (focusNew) {
      setTimeout(() => {
        const nextInput = inputsRef.current[rows.length]
        if (nextInput) {
          nextInput.focus()
        }
      }, 50)
    }
  }

  const handleAddBatch = (count: number) => {
    setRows((prev) => {
      const startNum = prev.length + 1
      const newRows: BagEntryRow[] = Array.from({ length: count }, (_, i) => ({
        id: `bag-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        bagNumber: startNum + i,
        weightKg: '',
        notes: '',
      }))
      return [...prev, ...newRows]
    })
  }

  const handleRemoveBag = (index: number) => {
    setRows((prev) => {
      const next = prev.filter((_, i) => i !== index)
      // Re-index remaining bags 1..N
      return next.map((r, idx) => ({ ...r, bagNumber: idx + 1 }))
    })
  }

  const handleClearAll = () => {
    if (validBags.length > 0 && !confirm('Clear all entered bag weights?')) {
      return
    }
    setRows([
      { id: `bag-1-${Date.now()}`, bagNumber: 1, weightKg: '', notes: '' },
    ])
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (index === rows.length - 1) {
        handleAddBag(true)
      } else {
        const nextInput = inputsRef.current[index + 1]
        if (nextInput) {
          nextInput.focus()
          nextInput.select()
        }
      }
    } else if (e.key === 'ArrowDown' && index < rows.length - 1) {
      inputsRef.current[index + 1]?.focus()
    } else if (e.key === 'ArrowUp' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  return (
    <div className="space-y-4">
      {/* Live Running Telemetry KPI Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-[#FAF4E6] border border-[#E8D5AC] rounded-2xl shadow-2xs">
        <div className="space-y-0.5">
          <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
            {t('procurement.physicalBags') || 'Physical Bags'}
          </span>
          <p className="text-lg font-black text-[#283128] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#C8943D]" />
            <span>{totals.physicalBagCount}</span>
            <span className="text-xs font-semibold text-[#65705F]">bags</span>
          </p>
        </div>

        <div className="space-y-0.5">
          <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
            {t('procurement.actualWeightKg') || 'Actual Weight'}
          </span>
          <p className="text-lg font-black text-[#3F6B3A] flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-[#3F6B3A]" />
            <span>{totals.totalActualKg.toLocaleString('en-IN', { minimumFractionDigits: 1 })}</span>
            <span className="text-xs font-semibold text-[#65705F]">KG</span>
          </p>
        </div>

        <div className="space-y-0.5">
          <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
            {t('procurement.avgBagWeight') || 'Avg Bag Weight'}
          </span>
          <p className="text-lg font-black text-[#283128]">
            {totals.avgBagWeightKg.toFixed(2)}
            <span className="text-xs font-semibold text-[#65705F] ml-1">KG/bag</span>
          </p>
        </div>

        <div className="space-y-0.5">
          <span className="text-[10px] font-extrabold uppercase text-[#8A5A32] tracking-wider block">
            {t('procurement.standardBagEquivalent') || 'Standard Equiv.'}
          </span>
          <p className="text-lg font-black text-[#8A5A32]">
            {totals.standardBagEquivalent.toFixed(2)}
            <span className="text-xs font-semibold text-[#65705F] ml-1">
              ({referenceBagWeightKg}kg ref)
            </span>
          </p>
        </div>
      </div>

      {/* Bag Weights Compact Entry Grid */}
      <div className="border border-[#DDD8C9] rounded-2xl bg-[#FFFDF7] overflow-hidden shadow-2xs">
        <div className="px-4 py-2.5 bg-[#F7F4EA] border-b border-[#DDD8C9] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#3F6B3A]" />
            <span className="text-xs font-bold text-[#283128]">
              {t('procurement.bagWiseEntry') || 'Bag-Wise Weighment Sheet'} ({rows.length} rows)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAddBatch(5)}
              disabled={disabled}
              className="px-2 py-1 text-[11px] font-bold rounded-lg border border-[#DDD8C9] bg-white text-[#283128] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
            >
              +5 Bags
            </button>
            <button
              type="button"
              onClick={() => handleAddBatch(10)}
              disabled={disabled}
              className="px-2 py-1 text-[11px] font-bold rounded-lg border border-[#DDD8C9] bg-white text-[#283128] hover:bg-[#F7F4EA] transition-colors cursor-pointer"
            >
              +10 Bags
            </button>
            {rows.length > 3 && (
              <button
                type="button"
                onClick={handleClearAll}
                disabled={disabled}
                className="px-2 py-1 text-[11px] font-bold rounded-lg text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Reset table"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Weighing Rows */}
        <div className="max-h-80 overflow-y-auto divide-y divide-[#DDD8C9]/60">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF4E6]/50 sticky top-0 z-10 text-[10px] font-extrabold uppercase text-[#65705F] tracking-wider border-b border-[#DDD8C9]">
              <tr>
                <th className="py-2 px-3 w-16 text-center">{t('procurement.bagNumberTh') || 'Bag #'}</th>
                <th className="py-2 px-3 w-40">{t('procurement.actualWeightKg') || 'Weight (KG) *'}</th>
                <th className="py-2 px-3">{t('purchases.notes') || 'Notes / Tag'}</th>
                <th className="py-2 px-3 w-12 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDD8C9]/40 bg-white">
              {rows.map((row, index) => {
                const numWeight = parseFloat(row.weightKg)
                const isValid = !isNaN(numWeight) && numWeight > 0

                return (
                  <tr
                    key={row.id}
                    className={cn(
                      'hover:bg-[#F7F4EA]/40 transition-colors',
                      isValid && 'bg-[#FAF4E6]/10'
                    )}
                  >
                    <td className="py-1.5 px-3 text-center font-bold text-[#8A5A32]">
                      <span className="w-6 h-6 rounded-full bg-[#FAF4E6] border border-[#E8D5AC] inline-flex items-center justify-center text-[11px]">
                        {row.bagNumber}
                      </span>
                    </td>

                    <td className="py-1.5 px-3">
                      <div className="relative">
                        <input
                          ref={(el) => {
                            inputsRef.current[index] = el
                          }}
                          type="number"
                          step="0.01"
                          min="1"
                          max="150"
                          required={index === 0}
                          disabled={disabled}
                          value={row.weightKg}
                          onChange={(e) => handleWeightChange(index, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, index)}
                          placeholder="e.g. 42.5"
                          className={cn(
                            'w-full px-2.5 py-1.5 rounded-xl border text-xs font-bold text-[#283128] focus:outline-hidden focus:ring-2 transition-all',
                            isValid
                              ? 'border-[#3F6B3A]/60 bg-white focus:ring-[#3F6B3A]/20 focus:border-[#3F6B3A]'
                              : 'border-[#DDD8C9] bg-white focus:ring-[#3F6B3A]/20 focus:border-[#3F6B3A]'
                          )}
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#65705F] pointer-events-none">
                          KG
                        </span>
                      </div>
                    </td>

                    <td className="py-1.5 px-3">
                      <input
                        type="text"
                        disabled={disabled}
                        value={row.notes}
                        onChange={(e) => handleNotesChange(index, e.target.value)}
                        placeholder="e.g. Jute bag, high pod count"
                        className="w-full px-2.5 py-1.5 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] placeholder-[#65705F]/50 focus:outline-hidden focus:ring-1 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                      />
                    </td>

                    <td className="py-1.5 px-3 text-center">
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBag(index)}
                          disabled={disabled}
                          tabIndex={-1}
                          className="p-1 rounded-lg text-[#65705F] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Remove bag"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-[#F7F4EA] border-t border-[#DDD8C9] flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleAddBag(true)}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#2F562C] text-xs font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('procurement.addBag') || '+ Add Next Bag'}</span>
            <span className="text-[10px] opacity-75 font-normal ml-1">(or press Enter)</span>
          </button>

          <span className="text-[11px] text-[#65705F] font-medium hidden sm:inline">
            Tip: Press <kbd className="px-1.5 py-0.5 bg-white border border-[#DDD8C9] rounded font-mono text-[10px]">Enter</kbd> to add and jump to the next bag.
          </span>
        </div>
      </div>
    </div>
  )
}
