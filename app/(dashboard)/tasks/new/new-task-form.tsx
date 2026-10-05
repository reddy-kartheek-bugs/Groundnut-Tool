'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import {
  CalendarCheck,
  User,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { createTaskAction, TaskFormState } from '@/modules/tasks/actions'
import { useTranslation } from '@/lib/i18n/context'
import CustomSelect from '@/components/ui/custom-select'

interface NewTaskFormProps {
  contacts: { id: string; name: string; contactType: string }[]
  purchases: { id: string; purchaseNumber: string; supplierName: string; amountDue: number }[]
  sales: { id: string; saleNumber: string; customerName: string; amountDue: number }[]
  initialDueDate?: string
  initialType?: string
  initialContactId?: string
  initialPurchaseId?: string
  initialSaleId?: string
}

const initialState: TaskFormState = {}

export default function NewTaskForm({
  contacts,
  purchases,
  sales,
  initialDueDate,
  initialType,
  initialContactId,
  initialPurchaseId,
  initialSaleId,
}: NewTaskFormProps) {
  const { t } = useTranslation()
  const [state, formAction, isPending] = useActionState(createTaskAction, initialState)

  const [taskType, setTaskType] = useState<string>(initialType || 'OTHER')
  const [priority, setPriority] = useState<string>('MEDIUM')
  const [relatedContactId, setRelatedContactId] = useState<string>(initialContactId || '')
  const [relatedPurchaseId, setRelatedPurchaseId] = useState<string>(initialPurchaseId || '')
  const [relatedSaleId, setRelatedSaleId] = useState<string>(initialSaleId || '')

  const defaultDate = initialDueDate || new Date().toISOString().split('T')[0]

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div className="p-4 rounded-xl bg-[#FDF2F2] border border-[#F4C7C7] flex items-center gap-3 text-sm text-[#B94A4A]">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {/* Task Overview Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-[#3F6B3A]" />
          <span>{t('tasks.taskEssentials')}</span>
        </h2>

        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="title" className="block text-xs font-bold text-[#283128]">
            {t('tasks.taskTitle')} <span className="text-[#B94A4A]">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            placeholder="e.g. Collect ₹75,000 balance from Ravi Traders"
            defaultValue=""
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all placeholder:text-[#65705F]/50"
          />
          {state.fieldErrors?.title && (
            <p className="text-xs text-[#B94A4A]">{state.fieldErrors.title[0]}</p>
          )}
        </div>

        {/* Grid: Due Date, Type, Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Due Date */}
          <div className="space-y-1.5">
            <label htmlFor="dueDate" className="block text-xs font-bold text-[#283128]">
              {t('tasks.dueDate')} <span className="text-[#B94A4A]">*</span>
            </label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              required
              defaultValue={defaultDate}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all"
            />
            {state.fieldErrors?.dueDate && (
              <p className="text-xs text-[#B94A4A]">{state.fieldErrors.dueDate[0]}</p>
            )}
          </div>

          {/* Task Type */}
          <div className="space-y-1.5">
            <label htmlFor="taskType" className="block text-xs font-bold text-[#283128]">
              {t('tasks.taskType')}
            </label>
            <CustomSelect
              name="taskType"
              value={taskType}
              onChange={setTaskType}
              options={[
                { id: 'COLLECT_PAYMENT', label: t('tasks.typeCollectPayment') },
                { id: 'PAY_SUPPLIER', label: t('tasks.typePaySupplier') },
                { id: 'DELIVERY', label: t('tasks.typeDelivery') },
                { id: 'PROCUREMENT', label: t('tasks.typeProcurement') },
                { id: 'PROCESSING', label: t('tasks.typeProcessing') },
                { id: 'OTHER', label: t('tasks.typeOther') },
              ]}
              searchable={false}
            />
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <label htmlFor="priority" className="block text-xs font-bold text-[#283128]">
              {t('tasks.priority')}
            </label>
            <CustomSelect
              name="priority"
              value={priority}
              onChange={setPriority}
              options={[
                { id: 'HIGH', label: t('tasks.priorityHigh'), badge: 'High', badgeColor: 'red' },
                { id: 'MEDIUM', label: t('tasks.priorityMedium'), badge: 'Medium', badgeColor: 'gold' },
                { id: 'LOW', label: t('tasks.priorityLow'), badge: 'Low', badgeColor: 'stone' },
              ]}
              searchable={false}
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-xs font-bold text-[#283128]">
            Description (Optional)
          </label>
          <textarea
            id="description"
            name="description"
            rows={2}
            placeholder="Additional context or specific instructions..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all placeholder:text-[#65705F]/50 resize-none"
          />
        </div>
      </div>

      {/* Optional Relationships Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold text-[#283128] uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-[#C8943D]" />
            <span>Link to Existing Business Records (Optional)</span>
          </h2>
          <p className="text-xs text-[#65705F] mt-1">
            Connect this task to a customer, supplier, purchase, or sale for direct 1-tap navigation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Related Contact */}
          <div className="space-y-1.5">
            <label htmlFor="relatedContactId" className="block text-xs font-bold text-[#283128]">
              Related Party
            </label>
            <CustomSelect
              name="relatedContactId"
              value={relatedContactId}
              onChange={setRelatedContactId}
              placeholder="None / Not specified"
              options={[
                { id: '', label: 'None / Not specified' },
                ...contacts.map((c) => ({
                  id: c.id,
                  label: c.name,
                  subtitle: c.contactType,
                })),
              ]}
            />
          </div>

          {/* Related Purchase */}
          <div className="space-y-1.5">
            <label htmlFor="relatedPurchaseId" className="block text-xs font-bold text-[#283128]">
              Related Purchase
            </label>
            <CustomSelect
              name="relatedPurchaseId"
              value={relatedPurchaseId}
              onChange={setRelatedPurchaseId}
              placeholder="None"
              options={[
                { id: '', label: 'None' },
                ...purchases.map((p) => ({
                  id: p.id,
                  label: `${p.purchaseNumber} — ${p.supplierName}`,
                  subtitle: `Due: ₹${p.amountDue.toLocaleString('en-IN')}`,
                })),
              ]}
            />
          </div>

          {/* Related Sale */}
          <div className="space-y-1.5">
            <label htmlFor="relatedSaleId" className="block text-xs font-bold text-[#283128]">
              Related Sale
            </label>
            <CustomSelect
              name="relatedSaleId"
              value={relatedSaleId}
              onChange={setRelatedSaleId}
              placeholder="None"
              options={[
                { id: '', label: 'None' },
                ...sales.map((s) => ({
                  id: s.id,
                  label: `${s.saleNumber} — ${s.customerName}`,
                  subtitle: `To Receive: ₹${s.amountDue.toLocaleString('en-IN')}`,
                })),
              ]}
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5 pt-2">
          <label htmlFor="notes" className="block text-xs font-bold text-[#283128]">
            Internal Notes
          </label>
          <input
            id="notes"
            name="notes"
            type="text"
            placeholder="e.g. Call in the afternoon around 3 PM"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all placeholder:text-[#65705F]/50"
          />
        </div>
      </div>

      {/* Submit Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href="/tasks"
          className="px-5 py-2.5 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] hover:bg-[#E5E0D5] text-sm font-bold text-[#283128] transition-colors"
        >
          {t('common.cancel')}
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-sm font-bold shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('tasks.creatingTask')}</span>
            </>
          ) : (
            <span>{t('tasks.createTask')}</span>
          )}
        </button>
      </div>
    </form>
  )
}
