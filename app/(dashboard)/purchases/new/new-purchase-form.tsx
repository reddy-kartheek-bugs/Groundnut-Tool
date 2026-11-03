'use client'

import { useState, useTransition } from 'react'
import { createPurchaseAction, ActionState } from '@/modules/procurement/actions'
import { createVarietyAction } from '@/modules/varieties/actions'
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
  Wheat,
  Layers,
  Info,
  MapPin,
  Truck,
  Plus,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import CustomSelect from '@/components/ui/custom-select'
import { useTranslation } from '@/lib/i18n/context'
import { BagWiseEntryTable } from '@/components/procurement/bag-wise-entry-table'

interface NewPurchaseFormProps {
  contacts: Contact[]
  storageLocations?: Array<{ id: string; name: string }>
  existingVarieties?: string[]
  varietiesList?: Array<{ id: string; name: string; code?: string | null; isDefault: boolean }>
  defaultRawWeight?: number
  defaultProcessedWeight?: number
  initialStockState?: 'RAW' | 'PROCESSED'
  trips?: Array<{ id: string; tripNumber: string; village: string; tripDate: Date }>
  initialTripId?: string
  initialVillage?: string
}

export default function NewPurchaseForm({
  contacts,
  storageLocations = [],
  existingVarieties = [],
  varietiesList = [],
  defaultRawWeight = 43,
  defaultProcessedWeight = 50,
  initialStockState = 'RAW',
  trips = [],
  initialTripId,
  initialVillage,
}: NewPurchaseFormProps) {
  const { t } = useTranslation()
  const [isPending, startTransition] = useTransition()
  const [formState, setFormState] = useState<ActionState | null>(null)

  // Varieties list state & modal
  const [varieties, setVarieties] = useState(
    varietiesList.length > 0
      ? varietiesList
      : existingVarieties.map((name) => ({ id: name, name, code: null, isDefault: false }))
  )
  const defaultVar =
    varieties.find((v) => v.isDefault)?.name ||
    varieties[0]?.name ||
    (existingVarieties.length > 0 ? existingVarieties[0] : 'K6 (Kadiri-6)')

  const [addVarietyOpen, setAddVarietyOpen] = useState(false)
  const [newVarName, setNewVarName] = useState('')
  const [newVarCode, setNewVarCode] = useState('')
  const [newVarDesc, setNewVarDesc] = useState('')
  const [addingVar, setAddingVar] = useState(false)
  const [varError, setVarError] = useState<string | null>(null)

  // Form values for live calculations
  const [stockState, setStockState] = useState<'RAW' | 'PROCESSED'>(initialStockState)
  const [sourceType, setSourceType] = useState<'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER'>(
    initialStockState === 'PROCESSED' ? 'OTHER_TRADER' : 'DIRECT_FARMER'
  )
  const [quality, setQuality] = useState<string>('Grade A')
  const [sizeGrade, setSizeGrade] = useState<string>('Bold (40/50)')
  const [supplierId, setSupplierId] = useState('')
  const [brokerId, setBrokerId] = useState('')
  const [village, setVillage] = useState(initialVillage || '')
  const [procurementTripId, setProcurementTripId] = useState(initialTripId || '')
  const [sampleTested, setSampleTested] = useState(false)
  const [sampleWeightGrams, setSampleWeightGrams] = useState('100')
  const [kernelWeightGrams, setKernelWeightGrams] = useState('70')
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [variety, setVariety] = useState(defaultVar)

  async function handleQuickAddVariety(e: React.FormEvent) {
    e.preventDefault()
    if (!newVarName.trim()) return
    setAddingVar(true)
    setVarError(null)
    const fd = new FormData()
    fd.append('name', newVarName.trim())
    if (newVarCode.trim()) fd.append('code', newVarCode.trim())
    if (newVarDesc.trim()) fd.append('description', newVarDesc.trim())
    const res = await createVarietyAction(null, fd)
    setAddingVar(false)
    if (res?.error) {
      setVarError(res.error)
    } else if (res?.variety) {
      setVarieties((prev) => [res.variety!, ...prev])
      setVariety(res.variety.name)
      setNewVarName('')
      setNewVarCode('')
      setNewVarDesc('')
      setAddVarietyOpen(false)
    }
  }

  const [weighmentMode, setWeighmentMode] = useState<'BAG_WISE' | 'DIRECT_KG'>('BAG_WISE')
  const [physicalBags, setPhysicalBags] = useState<
    Array<{ bagNumber: number; weightKg: number; notes: string }>
  >([])
  const [totalWeightKg, setTotalWeightKg] = useState<string>('')
  const [refBagWeightKg, setRefBagWeightKg] = useState<string>(
    initialStockState === 'PROCESSED'
      ? defaultProcessedWeight.toString()
      : defaultRawWeight.toString()
  )
  const [ratePerBag, setRatePerBag] = useState<string>('')
  const [initialPayment, setInitialPayment] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH')
  const [storageLocationId, setStorageLocationId] = useState<string>(storageLocations[0]?.id || '')

  const handleSupplierChange = (id: string) => {
    setSupplierId(id)
    const selected = contacts.find((c) => c.id === id)
    if (selected?.location && !village) {
      setVillage(selected.location)
    }
  }

  const handleStockStateChange = (state: 'RAW' | 'PROCESSED') => {
    setStockState(state)
    if (state === 'PROCESSED') {
      setSourceType('OTHER_TRADER')
      setRefBagWeightKg(defaultProcessedWeight.toString())
    } else {
      setSourceType('DIRECT_FARMER')
      setRefBagWeightKg(defaultRawWeight.toString())
    }
  }

  const handleSourceTypeChange = (type: 'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER') => {
    setSourceType(type)
    if (type === 'OTHER_TRADER') {
      setStockState('PROCESSED')
      setRefBagWeightKg(defaultProcessedWeight.toString())
    } else {
      setStockState('RAW')
      setRefBagWeightKg(defaultRawWeight.toString())
    }
  }

  // Derived calculations
  const weightNum = parseFloat(totalWeightKg) || 0
  const refWeightNum = parseFloat(refBagWeightKg) || (stockState === 'PROCESSED' ? 50 : 43)
  const rateNum = parseFloat(ratePerBag) || 0
  const initPayNum = parseFloat(initialPayment) || 0

  const sampleWt = parseFloat(sampleWeightGrams) || 0
  const kernelWt = parseFloat(kernelWeightGrams) || 0

  const equivalentBags =
    weightNum > 0 && refWeightNum > 0
      ? Math.round((weightNum / refWeightNum) * 10000) / 10000
      : 0

  const totalAmount =
    equivalentBags > 0 && rateNum > 0
      ? Math.round(equivalentBags * rateNum * 100) / 100
      : 0

  const amountDue = Math.max(0, Math.round((totalAmount - initPayNum) * 100) / 100)

  // Filter contacts by type and selected stock state
  const suppliers = contacts.filter((c) => {
    if (stockState === 'RAW') {
      return ['FARMER', 'BOTH'].includes(c.contactType)
    }
    return ['TRADER', 'BOTH'].includes(c.contactType)
  })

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

      {/* Top Switcher: Raw Pods vs Processed Kernels */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-3 sm:p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between px-1">
          <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            {t('purchases.selectClassification')} <span className="text-[#3F6B3A]">*</span>
          </label>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border',
              stockState === 'RAW'
                ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                : 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
            )}
          >
            {stockState === 'RAW' ? (
              <>
                <Wheat className="w-3.5 h-3.5" />
                <span>{t('purchases.rawPodBasis')}</span>
              </>
            ) : (
              <>
                <Layers className="w-3.5 h-3.5" />
                <span>{t('purchases.cleanedKernelBasis')}</span>
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleStockStateChange('RAW')}
            className={cn(
              'p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
              stockState === 'RAW'
                ? 'bg-[#EBF2E8] border-[#3F6B3A] text-[#283128] shadow-xs ring-2 ring-[#3F6B3A]'
                : 'bg-[#FFFDF7] border-[#DDD8C9] text-[#65705F] hover:bg-[#F7F4EA]'
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  'w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5',
                  stockState === 'RAW'
                    ? 'bg-[#3F6B3A] border-[#3F6B3A] text-white'
                    : 'bg-[#F7F4EA] border-[#DDD8C9] text-[#65705F]'
                )}
              >
                <Wheat className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#283128]">
                  {t('purchases.rawPodsTitle')}
                </div>
                <p className="text-[11px] text-[#65705F] mt-0.5">
                  {t('purchases.rawPodsDesc')}
                </p>
              </div>
            </div>
            <span
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ml-3',
                stockState === 'RAW' ? 'border-[#3F6B3A] bg-[#3F6B3A]' : 'border-[#DDD8C9]'
              )}
            >
              {stockState === 'RAW' && <span className="w-2 h-2 rounded-full bg-white" />}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleStockStateChange('PROCESSED')}
            className={cn(
              'p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between',
              stockState === 'PROCESSED'
                ? 'bg-[#FAF4E6] border-[#C8943D] text-[#8A5A32] shadow-xs ring-2 ring-[#C8943D]'
                : 'bg-[#FFFDF7] border-[#DDD8C9] text-[#65705F] hover:bg-[#F7F4EA]'
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  'w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 mt-0.5',
                  stockState === 'PROCESSED'
                    ? 'bg-[#8A5A32] border-[#8A5A32] text-white'
                    : 'bg-[#F7F4EA] border-[#DDD8C9] text-[#65705F]'
                )}
              >
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-[#283128]">
                  {t('purchases.processedKernelsTitle')}
                </div>
                <p className="text-[11px] text-[#65705F] mt-0.5">
                  {t('purchases.processedKernelsDesc')}
                </p>
              </div>
            </div>
            <span
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ml-3',
                stockState === 'PROCESSED' ? 'border-[#C8943D] bg-[#C8943D]' : 'border-[#DDD8C9]'
              )}
            >
              {stockState === 'PROCESSED' && <span className="w-2 h-2 rounded-full bg-white" />}
            </span>
          </button>
        </div>
        <input type="hidden" name="stockState" value={stockState} />
      </div>

      {/* Section 1: Supplier & Procurement Channel */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <User className="w-5 h-5 text-[#3F6B3A]" />
          <span>
            {stockState === 'RAW'
              ? t('purchases.farmerBrokerChannel')
              : t('purchases.traderKernelDetails')}
          </span>
        </h2>

        {/* Source Type Selector for Raw or Fixed for Processed */}
        {stockState === 'RAW' ? (
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              {t('purchases.sourceChannel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'DIRECT_FARMER', label: t('purchases.directFarmer') },
                { id: 'BROKER', label: t('purchases.viaBroker') },
              ].map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => handleSourceTypeChange(type.id as 'DIRECT_FARMER' | 'BROKER')}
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
        ) : (
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              {t('purchases.sourceChannel')}
            </label>
            <div className="p-3 bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl flex items-center justify-between text-xs font-bold text-[#8A5A32]">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#C8943D]" />
                <span>{t('purchases.otherTraderB2B')}</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 bg-white/60 rounded border border-[#E8D5AC]">
                B2B Source
              </span>
            </div>
            <input type="hidden" name="sourceType" value="OTHER_TRADER" />
          </div>
        )}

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

            <div className="flex items-start gap-2 bg-[#FFFDF7] p-2.5 rounded-xl border border-[#E8D5AC] text-[11px] text-[#65705F]">
              <Info className="w-3.5 h-3.5 text-[#8A5A32] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#283128]">Instant B2B Availability:</strong> These kernels will enter <strong className="text-[#8A5A32]">Processed Stock</strong> directly and can be sold immediately without needing a milling run.
              </p>
            </div>
          </div>
        )}

        {/* Supplier Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              {stockState === 'RAW' ? t('purchases.selectFarmerSupplier') : t('purchases.selectTraderContact')}{' '}
              <span className="text-[#3F6B3A]">*</span>
            </label>
            <Link
              href="/contacts/new"
              className="text-xs font-bold text-[#3F6B3A] hover:text-[#2F562C] flex items-center gap-1"
              target="_blank"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t('purchases.addNewContact')}</span>
            </Link>
          </div>

          <CustomSelect
            name="supplierId"
            value={supplierId}
            onChange={handleSupplierChange}
            options={(suppliers.length > 0 ? suppliers : contacts).map((c) => ({
              id: c.id,
              label: c.name,
              subtitle: c.location || undefined,
              badge: c.contactType === 'BOTH' ? 'Farmer & Trader' : c.contactType,
              badgeColor: c.contactType === 'FARMER' ? 'green' : c.contactType === 'BROKER' ? 'gold' : 'blue',
            }))}
            placeholder={stockState === 'RAW' ? t('purchases.selectFarmerSupplier') : t('purchases.selectTraderContact')}
            required
            searchable
            addNewUrl="/contacts/new"
            addNewLabel={t('purchases.addNewContact')}
          />
          {formState?.fieldErrors?.supplierId && (
            <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.supplierId[0]}</p>
          )}
        </div>

        {/* Conditional Broker Picker */}
        {sourceType === 'BROKER' && (
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-bold text-[#C8943D] uppercase tracking-wider flex items-center gap-1.5">
              <UserCheck className="w-4 h-4" />
              <span>{t('purchases.selectBroker')}</span> <span className="text-[#3F6B3A]">*</span>
            </label>
            <CustomSelect
              name="brokerId"
              value={brokerId}
              onChange={setBrokerId}
              options={brokers.map((b) => ({
                id: b.id,
                label: b.name,
                subtitle: b.phone || undefined,
                badge: 'Broker',
                badgeColor: 'gold',
              }))}
              placeholder={t('purchases.selectBroker')}
              required={sourceType === 'BROKER'}
              searchable
              addNewUrl="/contacts/new"
              addNewLabel={t('purchases.addNewContact')}
            />
            {formState?.fieldErrors?.brokerId && (
              <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.brokerId[0]}</p>
            )}
          </div>
        )}

        {/* Village / Procurement Location & Linked Trip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C8943D]" />
              <span>{t('purchases.sourcingVillage')}</span>
            </label>
            <input
              type="text"
              name="village"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="e.g. Kadiri Rural, Tanakal"
              className="w-full px-3.5 py-3 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium placeholder:text-[#65705F]/50"
            />
          </div>

          {trips.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#3F6B3A]" />
                <span>{t('purchases.procurementTripField')}</span>
              </label>
              <CustomSelect
                name="procurementTripId"
                value={procurementTripId}
                onChange={(val) => {
                  setProcurementTripId(val)
                  const tr = trips.find((x) => x.id === val)
                  if (tr?.village && !village) setVillage(tr.village)
                }}
                options={[
                  { id: '', label: 'None (Direct Godown Sourcing)' },
                  ...trips.map((t) => ({
                    id: t.id,
                    label: `${t.tripNumber} — ${t.village}`,
                    subtitle: new Date(t.tripDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    }),
                    badge: 'Trip',
                    badgeColor: 'green' as const,
                  })),
                ]}
                placeholder="Select linked trip..."
              />
            </div>
          )}
        </div>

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
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#65705F]" />
                <span>{t('varieties.title')}</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setVarError(null)
                  setAddVarietyOpen(true)
                }}
                className="text-[11px] font-bold text-[#3F6B3A] hover:text-[#2F562C] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{t('varieties.addNew')}</span>
              </button>
            </div>
            <CustomSelect
              name="variety"
              value={variety}
              onChange={setVariety}
              options={varieties.map((v) => ({
                id: v.name,
                label: v.name,
                subtitle: v.code ? `Code: ${v.code}` : undefined,
                badge: v.isDefault ? t('varieties.defaultBadge') : undefined,
                badgeColor: v.isDefault ? 'green' : undefined,
              }))}
              searchable
              placeholder={t('varieties.selectVariety')}
              required
            />
            <input type="hidden" name="variety" value={variety} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#65705F]" />
              <span>Storage Room</span>
            </label>
            <CustomSelect
              name="storageLocationId"
              value={storageLocationId}
              onChange={setStorageLocationId}
              options={
                storageLocations.length > 0
                  ? storageLocations.map((loc) => ({
                      id: loc.id,
                      label: loc.name,
                    }))
                  : [{ id: '', label: 'Main Room 1 (Default)' }]
              }
              placeholder="Select Storage Room..."
            />
          </div>
        </div>
      </div>

      {/* Section 2: Weighment & Equivalent Bags */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#DDD8C9] pb-3 gap-2">
          <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <span>2. Weighment & Equivalent Bags</span>
          </h2>

          {/* Weighment Mode Toggle */}
          <div className="inline-flex items-center gap-1 bg-[#F7F4EA] p-1 rounded-xl border border-[#DDD8C9]">
            <button
              type="button"
              onClick={() => setWeighmentMode('BAG_WISE')}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                weighmentMode === 'BAG_WISE'
                  ? 'bg-[#3F6B3A] text-white shadow-2xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              )}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{t('procurement.bagWiseEntry') || 'Bag-Wise Weighment'}</span>
            </button>
            <button
              type="button"
              onClick={() => setWeighmentMode('DIRECT_KG')}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5',
                weighmentMode === 'DIRECT_KG'
                  ? 'bg-[#3F6B3A] text-white shadow-2xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              )}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>{t('procurement.directWeightEntry') || 'Direct Total KG'}</span>
            </button>
          </div>
        </div>

        {/* Hidden inputs to pass data safely in form submission */}
        {weighmentMode === 'BAG_WISE' && (
          <input
            type="hidden"
            name="physicalBags"
            value={JSON.stringify(physicalBags)}
          />
        )}

        {/* Configurable Reference Weight & Total KG */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                className="w-full pl-3.5 pr-16 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                required
              />
              <span className="absolute right-3.5 top-2.5 text-xs font-bold text-[#65705F]">
                KG/Bag
              </span>
            </div>
          </div>

          {weighmentMode === 'DIRECT_KG' ? (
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
                  className="w-full pl-3.5 pr-12 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-bold"
                  required
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-bold text-[#65705F]">
                  KG
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
                Total Weighed KG (Sum of Bags)
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="totalWeightKg"
                  step="0.001"
                  readOnly
                  value={totalWeightKg}
                  placeholder="0.00"
                  className="w-full pl-3.5 pr-12 py-2.5 bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl text-[#283128] text-sm font-black cursor-not-allowed"
                  required
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-bold text-[#3F6B3A]">
                  KG
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Bag-Wise Entry Table */}
        {weighmentMode === 'BAG_WISE' && (
          <div className="pt-2">
            <BagWiseEntryTable
              referenceBagWeightKg={refWeightNum}
              onChange={(bags, totals) => {
                setPhysicalBags(bags)
                if (totals.totalActualKg > 0) {
                  setTotalWeightKg(String(totals.totalActualKg))
                } else if (bags.length === 0) {
                  setTotalWeightKg('')
                }
              }}
            />
          </div>
        )}

        {formState?.fieldErrors?.totalWeightKg && (
          <p className="text-xs text-rose-600 font-medium">{formState.fieldErrors.totalWeightKg[0]}</p>
        )}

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

      {/* Section 2b: 100g Raw Sample Testing */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                2b. 100g Raw Pod Sample Testing
              </h2>
              <p className="text-xs text-[#65705F]">
                Quality control check: measure 100g pod sample to derive kernel percentage
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none bg-[#F7F4EA] px-3 py-1.5 rounded-xl border border-[#DDD8C9] hover:bg-[#FAF4E6] transition-colors">
            <input
              type="checkbox"
              name="sampleTested"
              value="true"
              checked={sampleTested}
              onChange={(e) => setSampleTested(e.target.checked)}
              className="w-4 h-4 text-[#3F6B3A] rounded border-[#DDD8C9] focus:ring-[#3F6B3A] cursor-pointer"
            />
            <span className="text-xs font-bold text-[#283128]">
              Sample Tested?
            </span>
          </label>
        </div>

        {sampleTested ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider block">
                  Sample Weight (Grams) <span className="text-[#3F6B3A]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    name="sampleWeightGrams"
                    value={sampleWeightGrams}
                    onChange={(e) => setSampleWeightGrams(e.target.value)}
                    placeholder="100"
                    className="w-full pl-3.5 pr-14 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6B3A]"
                    required={sampleTested}
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs text-[#65705F] font-bold">grams</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider block">
                  Kernel Weight Extracted (Grams) <span className="text-[#3F6B3A]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    name="kernelWeightGrams"
                    value={kernelWeightGrams}
                    onChange={(e) => setKernelWeightGrams(e.target.value)}
                    placeholder="70"
                    className="w-full pl-3.5 pr-14 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#3F6B3A]"
                    required={sampleTested}
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs text-[#65705F] font-bold">grams</span>
                </div>
              </div>
            </div>

            {/* Live Calculated Kernel Yield */}
            <div className="p-3.5 bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#3F6B3A] uppercase tracking-wider block">
                  Derived Kernel Yield
                </span>
                <span className="text-[11px] text-[#65705F]">
                  Formula: ({kernelWt}g ÷ {sampleWt || 100}g) × 100
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-[#3F6B3A]">
                  {sampleWt > 0 && kernelWt > 0
                    ? `${(Math.round((kernelWt / sampleWt) * 1000) / 10).toFixed(1)}%`
                    : '0.0%'}
                </span>
                <span className="text-[10px] text-[#65705F] block font-semibold">Kernel Percentage</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#65705F] italic">
            No sample testing performed. Purchase record will be saved as &quot;No sample recorded&quot;.
          </p>
        )}
      </div>

      {/* Section 3: Pricing & Amount Calculations */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2 border-b border-[#DDD8C9] pb-3">
          <IndianRupee className="w-5 h-5 text-[#3F6B3A]" />
          <span>{t('purchases.weightPricingDetails')}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Rate per Bag */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              {t('purchases.ratePerBagLabel')}{' '}
              <span className="text-[#3F6B3A]">*</span>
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
              {t('purchases.totalPurchaseValue')}
            </label>
            <div className="px-4 py-3 bg-[#EBF2E8] border border-[#C6DCC3] rounded-xl text-[#283128] font-black text-xl flex items-center justify-between">
              <span className="text-xs text-[#65705F] font-normal">{t('purchases.totalAmount')}</span>
              <span className="text-[#3F6B3A]">
                ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Initial Payment & Due Preview */}
        <div className="border-t border-[#DDD8C9] pt-4 space-y-4">
          <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
            {t('purchases.paymentDetails')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-[#65705F]">{t('purchases.initialPayment')} (₹)</label>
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
                <label className="text-xs text-[#65705F]">{t('purchases.paymentMethodLabel')}</label>
                <CustomSelect
                  name="initialPaymentMethod"
                  value={paymentMethod}
                  onChange={(val) => setPaymentMethod(val as 'CASH' | 'UPI' | 'BANK_TRANSFER')}
                  options={[
                    { id: 'CASH', label: t('purchases.cash') },
                    { id: 'UPI', label: t('purchases.upi') },
                    { id: 'BANK_TRANSFER', label: t('purchases.bankTransfer') },
                  ]}
                  searchable={false}
                />
              </div>
            )}
          </div>

          {/* Remaining Balance Due Box */}
          <div className="bg-[#F7F4EA] border border-[#DDD8C9] rounded-xl p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
              {t('purchases.balanceDue')}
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
            <span>{t('purchases.digitalPatti')} Reference / Notes</span>
          </label>
          <textarea
            name="notes"
            rows={2}
            placeholder={
              stockState === 'RAW'
                ? 'e.g. Farmer mandi receipt, vehicle number, 100g sample note, bag condition...'
                : 'e.g. Trader invoice number, transport details, moisture %...'
            }
            className="w-full px-3.5 py-2.5 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-[#283128] placeholder-[#65705F]/60 focus:outline-none focus:ring-2 focus:ring-[#3F6B3A] text-sm font-medium"
          />
        </div>
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href={`/purchases?type=${stockState}`}
          className="px-5 py-3 bg-[#F7F4EA] hover:bg-[#EBF2E8] text-[#283128] font-bold rounded-xl text-sm transition-all border border-[#DDD8C9] cursor-pointer"
        >
          {t('common.cancel')}
        </Link>
        <button
          type="submit"
          disabled={isPending || !supplierId || weightNum <= 0 || rateNum <= 0}
          className="px-6 py-3 bg-[#3F6B3A] hover:bg-[#2F562C] disabled:opacity-50 text-white font-bold rounded-xl text-sm transition-all shadow-xs active:scale-95 flex items-center gap-2 cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('purchases.saving')}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('purchases.savePurchasePatti')}</span>
            </>
          )}
        </button>
      </div>

      {/* QUICK ADD VARIETY MODAL */}
      {addVarietyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDD8C9]">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#3F6B3A]" />
                <h3 className="text-base font-bold text-[#283128]">{t('varieties.quickAdd')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddVarietyOpen(false)}
                className="text-[#65705F] hover:text-[#283128] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {varError && (
              <div className="p-3 text-xs font-semibold rounded-xl bg-[#FFF0F0] text-[#D93838] border border-[#FAD0D0]">
                {varError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('varieties.varietyName')}
                </label>
                <input
                  type="text"
                  required
                  value={newVarName}
                  onChange={(e) => setNewVarName(e.target.value)}
                  placeholder={t('varieties.varietyNamePlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('varieties.varietyCode')}
                </label>
                <input
                  type="text"
                  value={newVarCode}
                  onChange={(e) => setNewVarCode(e.target.value)}
                  placeholder={t('varieties.varietyCodePlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#283128] uppercase tracking-wider mb-1">
                  {t('varieties.description')}
                </label>
                <textarea
                  rows={2}
                  value={newVarDesc}
                  onChange={(e) => setNewVarDesc(e.target.value)}
                  placeholder={t('varieties.descriptionPlaceholder')}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setAddVarietyOpen(false)}
                  className="px-4 py-2 font-semibold text-[#65705F] hover:text-[#283128] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleQuickAddVariety}
                  disabled={addingVar || !newVarName.trim()}
                  className="px-5 py-2 bg-[#3F6B3A] hover:bg-[#33562E] text-white font-bold rounded-xl shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {addingVar ? t('varieties.saving') : t('varieties.saveVariety')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  )
}
