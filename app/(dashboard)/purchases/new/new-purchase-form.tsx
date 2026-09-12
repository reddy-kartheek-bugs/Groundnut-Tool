'use client'

import { useState, useTransition } from 'react'
import { createPurchaseAction, ActionState } from '@/modules/procurement/actions'
import { Contact } from '@/modules/contacts/queries'
import {
  User,
  Scale,
  Calculator,
  IndianRupee,
  Calendar,
  Tag,
  FileText,
  UserCheck,
  PlusCircle,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Building2,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface NewPurchaseFormProps {
  contacts: Contact[]
  storageLocations?: Array<{ id: string; name: string }>
}

export default function NewPurchaseForm({ contacts, storageLocations = [] }: NewPurchaseFormProps) {
  const [isPending, startTransition] = useTransition()
  const [formState, setFormState] = useState<ActionState | null>(null)

  // Form values for live calculations
  const [sourceType, setSourceType] = useState<'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER'>(
    'DIRECT_FARMER'
  )
  const [stockState, setStockState] = useState<'RAW' | 'PROCESSED'>('RAW')
  const [quality, setQuality] = useState<string>('Grade A')
  const [sizeGrade, setSizeGrade] = useState<string>('Bold (40/50)')
  const [supplierId, setSupplierId] = useState('')
  const [brokerId, setBrokerId] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [variety, setVariety] = useState('TMV-2')

  const [totalWeightKg, setTotalWeightKg] = useState<string>('')
  const [refBagWeightKg, setRefBagWeightKg] = useState<string>('43')
  const [ratePerBag, setRatePerBag] = useState<string>('')
  const [initialPayment, setInitialPayment] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')

  const handleSourceTypeChange = (type: 'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER') => {
    setSourceType(type)
    if (type === 'OTHER_TRADER') {
      setStockState('PROCESSED')
      setRefBagWeightKg('50')
    } else {
      setStockState('RAW')
      setRefBagWeightKg('43')
    }
  }

  const handleStockStateChange = (state: 'RAW' | 'PROCESSED') => {
    setStockState(state)
    if (state === 'PROCESSED') {
      setRefBagWeightKg('50')
    } else {
      setRefBagWeightKg('43')
    }
  }

  // Derived calculations
  const weightNum = parseFloat(totalWeightKg) || 0
  const refWeightNum = parseFloat(refBagWeightKg) || 43
  const rateNum = parseFloat(ratePerBag) || 0
  const initPayNum = parseFloat(initialPayment) || 0

  const equivalentBags =
    weightNum > 0 && refWeightNum > 0
      ? Math.round((weightNum / refWeightNum) * 10000) / 10000
      : 0

  const totalAmount =
    equivalentBags > 0 && rateNum > 0
      ? Math.round(equivalentBags * rateNum * 100) / 100
      : 0

  const amountDue = Math.max(0, Math.round((totalAmount - initPayNum) * 100) / 100)

  // Filter contacts by type
  const suppliers = contacts.filter((c) =>
    ['FARMER', 'TRADER', 'BOTH'].includes(c.contactType)
  )
  const brokers = contacts.filter((c) =>
    ['BROKER', 'BOTH'].includes(c.contactType)
  )

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await createPurchaseAction(null, formData)
      if (res?.error || res?.fieldErrors) {
        setFormState(res)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Global Error Banner */}
      {formState?.error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-700 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Form Submission Error</p>
            <p>{formState.error}</p>
          </div>
        </div>
      )}

      {/* Section 1: Supplier & Source Details */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <User className="w-5 h-5 text-[#3F6B3A]" />
          <span>1. Supplier & Procurement Channel</span>
        </h2>

        {/* Source Type Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            Purchase Channel / Source Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'DIRECT_FARMER', label: 'Direct Farmer' },
              { id: 'BROKER', label: 'Via Broker' },
              { id: 'OTHER_TRADER', label: 'Other Trader' },
            ].map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => handleSourceTypeChange(type.id as 'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER')}
                className={cn(
                  'py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-all text-center cursor-pointer',
                  sourceType === type.id
                    ? 'bg-[#3F6B3A] text-white border-[#3F6B3A] shadow-xs'
                    : 'bg-[#F7F4EA] text-[#283128] border-[#DDD8C9] hover:border-[#3F6B3A]'
                )}
              >
                {type.label}
              </button>
            ))}
          </div>
          <input type="hidden" name="sourceType" value={sourceType} />
        </div>

        {/* Stock Type: Raw Groundnuts vs Processed Kernels */}
        <div className="space-y-2 pt-1 border-t border-[#DDD8C9]/60">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              Stock Classification <span className="text-[#3F6B3A]">*</span>
            </label>
            <span className="text-[11px] font-semibold text-[#8A5A32]">
              {stockState === 'RAW' ? '🥜 Raw Pods (43 kg standard)' : '🌰 Cleaned Kernels (50 kg standard)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleStockStateChange('RAW')}
              className={cn(
                'p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
                stockState === 'RAW'
                  ? 'bg-[#EBF2E8] border-[#3F6B3A] text-[#283128] shadow-xs ring-1 ring-[#3F6B3A]'
                  : 'bg-[#F7F4EA] border-[#DDD8C9] text-[#65705F] hover:border-[#3F6B3A]'
              )}
            >
              <div>
                <div className="flex items-center gap-2 font-bold text-sm text-[#283128]">
                  <span>🥜</span>
                  <span>Raw Groundnuts (Pods)</span>
                </div>
                <p className="text-[11px] text-[#65705F] mt-0.5">
                  Unprocessed pods in shell • Settlement unit 43 kg/bag
                </p>
              </div>
              <span
                className={cn(
                  'w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ml-2',
                  stockState === 'RAW' ? 'border-[#3F6B3A] bg-[#3F6B3A]' : 'border-[#DDD8C9]'
                )}
              >
                {stockState === 'RAW' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleStockStateChange('PROCESSED')}
              className={cn(
                'p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
                stockState === 'PROCESSED'
                  ? 'bg-[#FAF4E6] border-[#8A5A32] text-[#283128] shadow-xs ring-1 ring-[#8A5A32]'
                  : 'bg-[#F7F4EA] border-[#DDD8C9] text-[#65705F] hover:border-[#8A5A32]'
              )}
            >
              <div>
                <div className="flex items-center gap-2 font-bold text-sm text-[#283128]">
                  <span>🌰</span>
                  <span>Processed Kernels (Seeds)</span>
                </div>
                <p className="text-[11px] text-[#65705F] mt-0.5">
                  De-shelled & ready to sell • Trading unit 50 kg/bag
                </p>
              </div>
              <span
                className={cn(
                  'w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ml-2',
                  stockState === 'PROCESSED' ? 'border-[#8A5A32] bg-[#8A5A32]' : 'border-[#DDD8C9]'
                )}
              >
                {stockState === 'PROCESSED' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
            </button>
          </div>
          <input type="hidden" name="stockState" value={stockState} />
        </div>

        {/* Progressive Disclosure: Processed Kernel Grading & Specifications */}
        {stockState === 'PROCESSED' && (
          <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-4 space-y-3 shadow-inner">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#8A5A32] uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#8A5A32]" />
                <span>Kernel Quality & Size Grade (For B2B Sales)</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-[#8A5A32]/10 text-[#8A5A32] rounded">
                Direct to Sales Stock
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Quality / Grading */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#65705F] block">
                  Quality Grade
                </label>
                <input
                  type="text"
                  name="quality"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                  placeholder="e.g. Grade A, Grade B, Handpicked"
                  className="w-full px-3 py-2 bg-[#FFFDF7] border border-[#E8D5AC] rounded-xl text-[#283128] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#8A5A32]"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {['Grade A', 'Grade B', 'Handpicked', 'Standard'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuality(q)}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer',
                        quality === q
                          ? 'bg-[#8A5A32] text-white border-[#8A5A32]'
                          : 'bg-[#FFFDF7] text-[#65705F] border-[#DDD8C9] hover:border-[#8A5A32]'
                      )}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size / Count */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#65705F] block">
                  Size / Count / Type
                </label>
                <input
                  type="text"
                  name="sizeGrade"
                  value={sizeGrade}
                  onChange={(e) => setSizeGrade(e.target.value)}
                  placeholder="e.g. Bold (40/50), Java (50/60), Splits"
                  className="w-full px-3 py-2 bg-[#FFFDF7] border border-[#E8D5AC] rounded-xl text-[#283128] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#8A5A32]"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {['Bold (40/50)', 'Java (50/60)', 'Count 60/70', 'Splits'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSizeGrade(s)}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer',
                        sizeGrade === s
                          ? 'bg-[#8A5A32] text-white border-[#8A5A32]'
                          : 'bg-[#FFFDF7] text-[#65705F] border-[#DDD8C9] hover:border-[#8A5A32]'
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#65705F]">
              ✨ <strong>Instant B2B Availability:</strong> These kernels will be added directly into <strong>Processed Stock</strong> and can be sold in <strong>New Sale (/sales/new)</strong> immediately without needing a processing run.
            </p>
          </div>
        )}

        {/* Supplier Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              Select Supplier <span className="text-[#3F6B3A]">*</span>
            </label>
            <Link
              href="/contacts/new"
              className="text-xs font-bold text-[#3F6B3A] hover:text-[#2F562C] flex items-center gap-1"
              target="_blank"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add New Contact</span>
            </Link>
          </div>

          <select
            name="supplierId"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium"
            required
          >
            <option value="">-- Choose Supplier Contact --</option>
            {(suppliers.length > 0 ? suppliers : contacts).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.location ? `(${c.location})` : ''} — [{c.contactType}]
              </option>
            ))}
          </select>
          {formState?.fieldErrors?.supplierId && (
            <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.supplierId[0]}</p>
          )}
        </div>

        {/* Conditional Broker Picker */}
        {sourceType === 'BROKER' && (
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1.5">
              <UserCheck className="w-4 h-4" />
              <span>Select Broker</span> <span className="text-[#3F6B3A]">*</span>
            </label>
            <select
              name="brokerId"
              value={brokerId}
              onChange={(e) => setBrokerId(e.target.value)}
              className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#E8D5AC] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#C8943D] text-sm font-medium"
              required={sourceType === 'BROKER'}
            >
              <option value="">-- Choose Broker Contact --</option>
              {brokers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.location ? `(${b.location})` : ''}
                </option>
              ))}
            </select>
            {formState?.fieldErrors?.brokerId && (
              <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.brokerId[0]}</p>
            )}
          </div>
        )}

        {/* Date, Variety & Storage Room */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#65705F]" />
              <span>Purchase Date</span>
            </label>
            <input
              type="date"
              name="purchaseDate"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#65705F]" />
              <span>Groundnut Variety</span>
            </label>
            <input
              type="text"
              name="variety"
              value={variety}
              onChange={(e) => setVariety(e.target.value)}
              placeholder="e.g. TMV-2, K-6, Kadiri-9"
              className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#65705F]" />
              <span>Storage Room</span>
            </label>
            <select
              name="storageLocationId"
              className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium"
            >
              {storageLocations.length > 0 ? (
                storageLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))
              ) : (
                <option value="">Main Room 1 (Default)</option>
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Section 2: Weighment & Derived Bags */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <Scale className="w-5 h-5 text-[#3F6B3A]" />
          <span>2. Weighment & Equivalent Bags</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Total Weight in KG */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              Total Actual Weight (KG) <span className="text-[#3F6B3A]">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                name="totalWeightKg"
                step="0.001"
                min="0.1"
                value={totalWeightKg}
                onChange={(e) => setTotalWeightKg(e.target.value)}
                placeholder="e.g. 4300"
                className="w-full pl-3.5 pr-12 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                required
              />
              <span className="absolute right-3.5 top-3 text-xs font-bold text-[#65705F]">
                KG
              </span>
            </div>
            {formState?.fieldErrors?.totalWeightKg && (
              <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.totalWeightKg[0]}</p>
            )}
          </div>

          {/* Configurable Reference Weight */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
              <span>Reference Bag Weight (KG)</span>
              <span className="text-[#65705F]/80 text-[10px]">
                {stockState === 'RAW' ? '(Default 43kg for Raw Pods)' : '(Default 50kg for Processed Kernels)'}
              </span>
            </label>
            <div className="relative">
              <input
                type="number"
                name="referenceBagWeightKg"
                step="0.1"
                min="1"
                value={refBagWeightKg}
                onChange={(e) => setRefBagWeightKg(e.target.value)}
                className="w-full pl-3.5 pr-12 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                required
              />
              <span className="absolute right-3.5 top-3 text-xs font-bold text-[#65705F]">
                KG/Bag
              </span>
            </div>
          </div>
        </div>

        {/* Read-Only Derived Equivalent Bags Output */}
        <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-inner">
          <div>
            <span className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1">
              <Calculator className="w-4 h-4" />
              <span>Equivalent Bags (Derived Unit)</span>
            </span>
            <p className="text-xs text-[#65705F] mt-0.5">
              Calculated automatically: Weight ({weightNum || 0} kg) ÷ Ref Unit ({refWeightNum} kg)
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl sm:text-3xl font-black text-[#C8943D] tracking-tight">
              {equivalentBags.toLocaleString('en-IN', { maximumFractionDigits: 4 })}
            </span>
            <span className="text-xs font-bold text-[#C8943D]/80 ml-1.5">Bags</span>
          </div>
        </div>
      </div>

      {/* Section 3: Pricing & Amount Calculations */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <IndianRupee className="w-5 h-5 text-[#3F6B3A]" />
          <span>3. Rate & Total Amount</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Rate per Bag */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              Rate per Equivalent Bag (₹) <span className="text-[#3F6B3A]">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-[#65705F] font-bold">₹</span>
              <input
                type="number"
                name="ratePerBag"
                step="0.01"
                min="0.01"
                value={ratePerBag}
                onChange={(e) => setRatePerBag(e.target.value)}
                placeholder="e.g. 5000"
                className="w-full pl-8 pr-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                required
              />
            </div>
            {formState?.fieldErrors?.ratePerBag && (
              <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.ratePerBag[0]}</p>
            )}
          </div>

          {/* Derived Total Amount (READ-ONLY) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              Total Purchase Amount (Auto-Calculated)
            </label>
            <div className="px-4 py-3 bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl text-[#283128] font-black text-xl flex items-center justify-between">
              <span className="text-xs text-[#65705F] font-normal">Total</span>
              <span className="text-[#3F6B3A]">
                ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Initial Payment & Due Preview */}
        <div className="border-t border-[#DDD8C9] pt-4 space-y-4">
          <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            Initial Advance Payment (Optional)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-[#65705F]">Payment Amount (₹)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-[#65705F] font-bold">₹</span>
                <input
                  type="number"
                  name="initialPayment"
                  step="0.01"
                  min="0"
                  max={totalAmount || undefined}
                  value={initialPayment}
                  onChange={(e) => setInitialPayment(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                />
              </div>
            </div>

            {initPayNum > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs text-[#65705F]">Payment Method</label>
                <select
                  name="initialPaymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'CASH' | 'UPI' | 'BANK_TRANSFER')}
                  className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI Transfer</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
            )}
          </div>

          {/* Remaining Balance Due Box */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              Remaining Amount Due (Payable Balance)
            </span>
            <span
              className={cn(
                'text-lg font-black',
                amountDue > 0 ? 'text-[#C8943D]' : 'text-[#65705F]'
              )}
            >
              ₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Section 5: Notes */}
        <div className="space-y-1.5 pt-2">
          <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[#65705F]" />
            <span>Patti Reference / Notes</span>
          </label>
          <textarea
            name="notes"
            rows={2}
            placeholder="e.g. Patti #104, driver details, bag condition, quality notes..."
            className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium"
          />
        </div>
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href="/purchases"
          className="px-5 py-3 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] font-bold rounded-xl text-sm transition-all border border-[#DDD8C9] cursor-pointer"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending || !supplierId || weightNum <= 0 || rateNum <= 0}
          className="px-6 py-3 bg-[#3F6B3A] hover:bg-[#2F562C] disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 flex items-center gap-2 cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Purchase...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Save & Generate Patti</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}
