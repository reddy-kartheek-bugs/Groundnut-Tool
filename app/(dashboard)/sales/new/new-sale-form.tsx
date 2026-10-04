'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Plus,
  Trash2,
  Scale,
  IndianRupee,
  Calendar,
  User,
  Warehouse,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Info,
  UserPlus,
  X,
} from 'lucide-react'
import { createSaleAction } from '@/modules/sales/actions'
import { quickCreateContactAction } from '@/modules/contacts/actions'
import {
  calculateEquivalentBags,
  calculateSaleItemAmount,
} from '@/modules/sales/rules'
import CustomSelect from '@/components/ui/custom-select'
import { useTranslation } from '@/lib/i18n/context'

export interface StockOption {
  id: string
  status?: 'RAW' | 'PROCESSED'
  storageLocationId: string
  storageLocationName: string
  variety: string
  quality: string
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  referenceBagWeightKg?: number
}

export interface CustomerOption {
  id: string
  name: string
  phone?: string | null
  location?: string | null
  contactType: string
}

export interface StorageLocationOption {
  id: string
  name: string
}

interface NewSaleFormProps {
  customers: CustomerOption[]
  availableStocks: StockOption[]
  storageLocations: StorageLocationOption[]
  rawRefWeight?: number
  processedRefWeight?: number
}

interface FormItem {
  id: string
  stockId: string
  storageLocationId: string
  stockState: 'RAW' | 'PROCESSED'
  variety: string
  quality: string
  sizeGrade: string
  quantityKg: string
  referenceBagWeightKg?: string
  ratePerBag: string
}

export function NewSaleForm({
  customers,
  availableStocks,
  storageLocations,
  rawRefWeight = 43,
  processedRefWeight = 50,
}: NewSaleFormProps) {
  const { t } = useTranslation()
  const router = useRouter()

  const [customerList, setCustomerList] = useState<CustomerOption[]>(customers)
  const [customerId, setCustomerId] = useState(customers[0]?.id || '')
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0])
  const [initialPayment, setInitialPayment] = useState('')
  const [initialPaymentMethod, setInitialPaymentMethod] = useState<
    'CASH' | 'UPI' | 'BANK_TRANSFER'
  >('CASH')
  const [notes, setNotes] = useState('')

  // Multi-line items state
  const [items, setItems] = useState<FormItem[]>([
    {
      id: '1',
      stockId: availableStocks[0]?.id || '',
      storageLocationId: availableStocks[0]?.storageLocationId || storageLocations[0]?.id || '',
      stockState: availableStocks[0]?.status || 'PROCESSED',
      variety: availableStocks[0]?.variety || 'TMV-2',
      quality: availableStocks[0]?.quality || 'Grade A Kernels',
      sizeGrade: availableStocks[0]?.sizeGrade || 'Grade A',
      quantityKg: '',
      referenceBagWeightKg: String(
        availableStocks[0]?.referenceBagWeightKg ||
        (availableStocks[0]?.status === 'RAW' ? rawRefWeight : processedRefWeight)
      ),
      ratePerBag: '',
    },
  ])

  // Inline Quick Add Customer Modal
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false)
  const [newCustomerName, setNewCustomerName] = useState('')
  const [newCustomerPhone, setNewCustomerPhone] = useState('')
  const [newCustomerLocation, setNewCustomerLocation] = useState('')
  const [customerModalLoading, setCustomerModalLoading] = useState(false)
  const [customerModalError, setCustomerModalError] = useState<string | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Handlers for dynamic items
  function addItem() {
    const firstStock = availableStocks[0]
    setItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        stockId: firstStock?.id || '',
        storageLocationId: firstStock?.storageLocationId || storageLocations[0]?.id || '',
        stockState: firstStock?.status || 'PROCESSED',
        variety: firstStock?.variety || 'TMV-2',
        quality: firstStock?.quality || 'Grade A Kernels',
        sizeGrade: firstStock?.sizeGrade || 'Grade A',
        quantityKg: '',
        referenceBagWeightKg: String(
          firstStock?.referenceBagWeightKg ||
          (firstStock?.status === 'RAW' ? rawRefWeight : processedRefWeight)
        ),
        ratePerBag: '',
      },
    ])
  }

  function removeItem(index: number) {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  function updateItem(index: number, field: keyof FormItem, value: string) {
    setItems((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: value }

      // If user picked a stock option, auto-sync storage location, variety, quality, sizeGrade, stockState, referenceBagWeightKg
      if (field === 'stockId') {
        const found = availableStocks.find((s) => s.id === value)
        if (found) {
          copy[index].storageLocationId = found.storageLocationId
          copy[index].stockState = found.status || 'PROCESSED'
          copy[index].variety = found.variety
          copy[index].quality = found.quality
          copy[index].sizeGrade = found.sizeGrade
          copy[index].referenceBagWeightKg = String(
            found.referenceBagWeightKg ||
            (found.status === 'RAW' ? rawRefWeight : processedRefWeight)
          )
        }
      }
      return copy
    })
  }

  // Calculated totals
  const calculatedItems = items.map((item) => {
    const kg = parseFloat(item.quantityKg) || 0
    const matchingStock = availableStocks.find((s) => s.id === item.stockId)
    const customRef = parseFloat(item.referenceBagWeightKg || '')
    const refWeight =
      customRef > 0
        ? customRef
        : matchingStock?.referenceBagWeightKg
        ? Number(matchingStock.referenceBagWeightKg)
        : item.stockState === 'RAW'
        ? rawRefWeight
        : processedRefWeight
    const bags = calculateEquivalentBags(kg, refWeight)
    const rate = parseFloat(item.ratePerBag) || 0
    const amount = calculateSaleItemAmount(bags, rate)

    const availableKg = matchingStock ? matchingStock.quantityKg : 0
    const isExceeded = kg > availableKg

    return {
      ...item,
      refWeight,
      numericKg: kg,
      derivedBags: bags,
      numericRate: rate,
      amount,
      availableKg,
      isExceeded,
    }
  })

  const totalKg = calculatedItems.reduce((acc, it) => acc + it.numericKg, 0)
  const totalBags = Math.round(calculatedItems.reduce((acc, it) => acc + it.derivedBags, 0) * 100) / 100
  const totalAmount = calculatedItems.reduce((acc, it) => acc + it.amount, 0)
  const numericInitialPayment = parseFloat(initialPayment) || 0
  const balanceDue = Math.max(0, Math.round((totalAmount - numericInitialPayment) * 100) / 100)

  // Inline Quick Add Customer
  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault()
    if (!newCustomerName.trim()) return

    setCustomerModalLoading(true)
    setCustomerModalError(null)

    const res = await quickCreateContactAction({
      name: newCustomerName.trim(),
      phone: newCustomerPhone.trim() || undefined,
      location: newCustomerLocation.trim() || undefined,
      contactType: 'CUSTOMER',
    })
    setCustomerModalLoading(false)

    if (!res.success) {
      setCustomerModalError(res.error || 'Failed to create customer')
    } else if (res.contact) {
      const newCust: CustomerOption = {
        id: res.contact.id,
        name: res.contact.name,
        phone: res.contact.phone,
        location: res.contact.location,
        contactType: res.contact.contactType,
      }
      setCustomerList((prev) => [...prev, newCust])
      setCustomerId(res.contact.id)
      setIsCustomerModalOpen(false)
      setNewCustomerName('')
      setNewCustomerPhone('')
      setNewCustomerLocation('')
    }
  }

  // Submit Sale
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!customerId) {
      setError('Please select or create a customer.')
      return
    }

    if (calculatedItems.length === 0) {
      setError('Please add at least one sale item.')
      return
    }

    for (let i = 0; i < calculatedItems.length; i++) {
      const it = calculatedItems[i]
      if (it.numericKg <= 0) {
        setError(`Please enter a valid weight for Item #${i + 1}.`)
        return
      }
      if (it.numericRate <= 0) {
        setError(`Please enter a valid rate per bag for Item #${i + 1}.`)
        return
      }
      if (it.isExceeded) {
        setError(
          `Item #${i + 1} (${it.quality} ${it.sizeGrade}) exceeds available stock (${it.availableKg.toLocaleString('en-IN')} kg available).`
        )
        return
      }
    }

    if (numericInitialPayment > totalAmount) {
      setError(
        `Initial payment (₹${numericInitialPayment.toLocaleString('en-IN')}) cannot exceed total sale amount (₹${totalAmount.toLocaleString('en-IN')}).`
      )
      return
    }

    setLoading(true)

    const serializedPayload = calculatedItems.map((it) => ({
      storageLocationId: it.storageLocationId,
      stockId: it.stockId || null,
      stockState: it.stockState,
      variety: it.variety,
      quality: it.quality,
      sizeGrade: it.sizeGrade,
      quantityKg: it.numericKg,
      referenceBagWeightKg: it.refWeight,
      ratePerBag: it.numericRate,
    }))

    const formData = new FormData()
    formData.append('customerId', customerId)
    formData.append('saleDate', saleDate)
    formData.append('itemsJson', JSON.stringify(serializedPayload))
    formData.append('initialPayment', String(numericInitialPayment))
    if (numericInitialPayment > 0) {
      formData.append('initialPaymentMethod', initialPaymentMethod)
    }
    formData.append('notes', notes)

    const res = await createSaleAction(null, formData)
    setLoading(false)

    if (res?.error) {
      setError(res.error)
    } else if (res?.fieldErrors) {
      const first = Object.values(res.fieldErrors)[0]?.[0]
      setError(first || 'Validation failed. Please verify form inputs.')
    } else if (res?.saleId) {
      router.push(`/sales/${res.saleId}`)
      router.refresh()
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/sales"
          className="p-2.5 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#283128] tracking-tight">
            {t('sales.newSale')}
          </h1>
          <p className="text-xs sm:text-sm text-[#65705F] mt-0.5">
            {t('sales.subtitle')}
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-[#FDF2F2] border border-[#F4C7C7] p-4 rounded-xl flex items-start gap-3 text-[#B94A4A] text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Cannot Create Sale</div>
            <div>{error}</div>
          </div>
        </div>
      )}

      {availableStocks.length === 0 && (
        <div className="bg-[#FAF4E6] border border-[#E8D5AC] p-4 rounded-xl flex items-start gap-3 text-[#966B24] text-sm">
          <Info className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">No Processed Stock In Inventory</div>
            <div className="text-xs mt-0.5 text-[#65705F]">
              There is currently no processed groundnut stock available in your storage rooms. Please complete a milling run under{' '}
              <Link href="/processing" className="text-[#3F6B3A] font-bold hover:underline">
                Milling / Processing
              </Link>{' '}
              first.
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Customer & Date */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
            <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-[#3F6B3A]" />
              {t('sales.customer')}
            </h2>
            <button
              type="button"
              onClick={() => setIsCustomerModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] text-xs font-bold hover:bg-[#DCEAD7] transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {t('sales.quickAddCustomer')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
                {t('sales.selectCustomer')} *
              </label>
              <CustomSelect
                name="customerId"
                value={customerId}
                onChange={setCustomerId}
                options={customerList.map((c) => ({
                  id: c.id,
                  label: c.name,
                  subtitle: [c.location, c.phone].filter(Boolean).join(' • ') || undefined,
                  badge: c.contactType === 'BOTH' ? 'Farmer & Trader' : c.contactType,
                  badgeColor: c.contactType === 'CUSTOMER' ? 'blue' : 'green',
                }))}
                placeholder={customerList.length === 0 ? 'No customers found — click Quick Add' : t('sales.selectCustomer')}
                required
                searchable
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
                {t('sales.saleDateLabel')} *
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
                <Calendar className="w-4 h-4 text-[#65705F] absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Multi-Item Sales Lines */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#3F6B3A]" />
                {t('sales.lineItemsHeader')}
              </h2>
              <p className="text-xs text-[#65705F] mt-0.5">
                Reference weights: {processedRefWeight} kg for processed kernels, {rawRefWeight} kg for raw pods
              </p>
            </div>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] text-xs font-bold hover:bg-[#F3E7C9] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('sales.addLineItem')}
            </button>
          </div>

          <div className="space-y-4">
            {calculatedItems.map((item, index) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-3 relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#283128] flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#3F6B3A] text-white flex items-center justify-center text-[10px]">
                      {index + 1}
                    </span>
                    Item #{index + 1}
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      item.stockState === 'RAW'
                        ? 'bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC]'
                        : 'bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]'
                    }`}>
                      {item.stockState === 'RAW' ? 'Raw Pods' : 'Processed'}
                    </span>
                  </span>
                  {calculatedItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="text-[#65705F] hover:text-[#B94A4A] p-1 transition-colors cursor-pointer"
                      title="Remove this item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  {/* Select Inventory Lot */}
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-bold text-[#65705F] uppercase tracking-wider mb-1">
                      Storage Room & Lot *
                    </label>
                    <select
                      value={item.stockId}
                      onChange={(e) => updateItem(index, 'stockId', e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-[#DDD8C9] bg-white text-[#283128] text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    >
                      {availableStocks.length === 0 ? (
                        <option value="">No inventory lots available</option>
                      ) : (
                        availableStocks.map((stock) => (
                          <option key={stock.id} value={stock.id}>
                            [{stock.status === 'RAW' ? 'RAW PODS' : 'PROCESSED'}] {stock.storageLocationName} — {stock.variety} • {stock.quality} ({stock.sizeGrade}) [{stock.quantityKg.toLocaleString('en-IN')} kg avail • {stock.referenceBagWeightKg || (stock.status === 'RAW' ? rawRefWeight : processedRefWeight)}kg/bag]
                          </option>
                        ))
                      )}
                    </select>
                    {item.availableKg > 0 && (
                      <div className="text-[10px] text-[#65705F] mt-1 flex items-center gap-1">
                        <Warehouse className="w-3 h-3 text-[#3F6B3A]" />
                        Available: <span className="font-bold text-[#283128]">{item.availableKg.toLocaleString('en-IN')} kg</span> (≈ {calculateEquivalentBags(item.availableKg, item.refWeight)} bags @ {item.refWeight}kg)
                      </div>
                    )}
                  </div>

                  {/* Quantity in KG */}
                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-bold text-[#65705F] uppercase tracking-wider mb-1">
                      Quantity (KG) *
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      min="0.1"
                      max={item.availableKg > 0 ? item.availableKg : undefined}
                      required
                      value={item.quantityKg}
                      onChange={(e) => updateItem(index, 'quantityKg', e.target.value)}
                      placeholder="e.g. 1000"
                      className={`w-full px-3 py-2 rounded-lg border bg-white text-[#283128] text-xs font-bold focus:outline-hidden focus:ring-2 ${
                        item.isExceeded
                          ? 'border-[#B94A4A] focus:ring-[#B94A4A]/30'
                          : 'border-[#DDD8C9] focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]'
                      }`}
                    />
                    {item.stockState === 'RAW' ? (
                      <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                        <span className="text-[#3F6B3A] font-bold">≈ {item.derivedBags} bags @</span>
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          value={item.referenceBagWeightKg || item.refWeight}
                          onChange={(e) => updateItem(index, 'referenceBagWeightKg', e.target.value)}
                          className="w-12 px-1 py-0.5 border border-[#DDD8C9] rounded bg-white text-[#283128] font-bold text-[10px] text-center"
                          title="Reference bag weight in KG for this raw lot"
                        />
                        <span className="text-[#65705F]">kg ref</span>
                      </div>
                    ) : (
                      <div className="text-[10px] text-[#3F6B3A] font-bold mt-1">
                        ≈ {item.derivedBags} bags ({item.refWeight}kg ref)
                      </div>
                    )}
                  </div>

                  {/* Rate per Bag */}
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-[#65705F] uppercase tracking-wider mb-1">
                      Rate / Bag (₹) *
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      required
                      value={item.ratePerBag}
                      onChange={(e) => updateItem(index, 'ratePerBag', e.target.value)}
                      placeholder="e.g. 5200"
                      className="w-full px-3 py-2 rounded-lg border border-[#DDD8C9] bg-white text-[#283128] text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                    />
                    <div className="text-[10px] text-[#65705F] mt-1">Per {item.refWeight}kg bag</div>
                  </div>

                  {/* Item Subtotal Amount */}
                  <div className="md:col-span-2 flex flex-col justify-between">
                    <div>
                      <span className="block text-[11px] font-bold text-[#65705F] uppercase tracking-wider mb-1">
                        Amount (₹)
                      </span>
                      <div className="py-2 px-3 bg-[#EBF2E8] border border-[#C6DCC3] rounded-lg text-xs font-black text-[#3F6B3A] text-right">
                        ₹{item.amount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </div>

                {item.isExceeded && (
                  <div className="text-xs font-bold text-[#B94A4A] bg-[#FDF2F2] p-2 rounded-md border border-[#F4C7C7] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Requested {item.numericKg} kg exceeds current stock of {item.availableKg} kg!
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Sale Summary Strip */}
          <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl p-4 grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-[11px] font-bold text-[#966B24] uppercase">{t('sales.quantitySoldKg')}</div>
              <div className="text-lg sm:text-xl font-black text-[#283128] mt-0.5">
                {totalKg.toLocaleString('en-IN')} <span className="text-xs text-[#65705F]">kg</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#966B24] uppercase">{t('purchases.equivalentBags')}</div>
              <div className="text-lg sm:text-xl font-black text-[#3F6B3A] mt-0.5">
                {totalBags.toLocaleString('en-IN')} <span className="text-xs text-[#65705F]">{t('purchases.equivalentBags')}</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#966B24] uppercase">{t('sales.totalSaleAmount')}</div>
              <div className="text-lg sm:text-xl font-black text-[#283128] mt-0.5">
                ₹{totalAmount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Payment & Settlement */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider pb-3 border-b border-[#DDD8C9] flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-[#3F6B3A]" />
            {t('sales.paymentAndSettlement')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
                {t('sales.advanceReceived')}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max={totalAmount > 0 ? totalAmount : undefined}
                value={initialPayment}
                onChange={(e) => setInitialPayment(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
              />
            </div>

            {numericInitialPayment > 0 && (
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
                  {t('sales.paymentMethod')} *
                </label>
                <select
                  value={initialPaymentMethod}
                  onChange={(e) =>
                    setInitialPaymentMethod(e.target.value as 'CASH' | 'UPI' | 'BANK_TRANSFER')
                  }
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                >
                  <option value="CASH">{t('sales.cash')}</option>
                  <option value="UPI">{t('sales.upi')}</option>
                  <option value="BANK_TRANSFER">{t('sales.bankTransfer')}</option>
                </select>
              </div>
            )}
          </div>

          {/* Balance Due Notification */}
          <div className="p-3.5 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] flex items-center justify-between">
            <span className="text-xs font-bold text-[#65705F] uppercase">
              {t('sales.remainingReceivable')}:
            </span>
            <span
              className={`text-lg font-black ${
                balanceDue > 0 ? 'text-[#C8943D]' : 'text-[#3F6B3A]'
              }`}
            >
              ₹{balanceDue.toLocaleString('en-IN')}{' '}
              {balanceDue === 0 ? (
                <span className="text-xs font-semibold text-[#3F6B3A] ml-1">(Settled)</span>
              ) : (
                <span className="text-xs font-semibold text-[#C8943D] ml-1">(Credit)</span>
              )}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#283128] uppercase tracking-wider mb-1.5">
              {t('sales.notes')}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Patti #402, broker reference, delivery vehicle number..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
            />
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/sales"
            className="px-5 py-2.5 rounded-xl border border-[#DDD8C9] text-[#283128] font-bold text-sm hover:bg-[#F7F4EA] transition-colors"
          >
            {t('common.cancel')}
          </Link>
          <button
            type="submit"
            disabled={loading || availableStocks.length === 0}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#3F6B3A] text-white font-bold text-sm shadow-xs hover:bg-[#345830] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('sales.saving')}
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                {t('sales.saveSalePatti')}
              </>
            )}
          </button>
        </div>
      </form>

      {/* Inline Quick Add Customer Modal */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
              <h3 className="text-base font-bold text-[#283128] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#3F6B3A]" />
                Add New B2B Customer
              </h3>
              <button
                type="button"
                onClick={() => setIsCustomerModalOpen(false)}
                className="p-1 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-[#DDD8C9]/30 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {customerModalError && (
              <div className="p-3 bg-[#FDF2F2] border border-[#F4C7C7] rounded-xl text-xs text-[#B94A4A] font-semibold">
                {customerModalError}
              </div>
            )}

            <form onSubmit={handleCreateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  Customer / Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="e.g. Sri Lakshmi Groundnut Traders"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#283128] uppercase mb-1">
                  Location / Market Yard
                </label>
                <input
                  type="text"
                  value={newCustomerLocation}
                  onChange={(e) => setNewCustomerLocation(e.target.value)}
                  placeholder="e.g. Kadiri APMC Market"
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD8C9] bg-white text-[#283128] text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#DDD8C9] text-xs font-bold text-[#65705F]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={customerModalLoading}
                  className="px-5 py-2 rounded-xl bg-[#3F6B3A] text-white text-xs font-bold shadow-xs hover:bg-[#345830] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {customerModalLoading ? 'Saving...' : 'Save & Select'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
