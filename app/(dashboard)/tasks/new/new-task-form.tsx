'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import {
  CalendarCheck,
  User,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { createTaskAction, TaskFormState } from '@/modules/tasks/actions'
import { useTranslation } from '@/lib/i18n/context'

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
            <select
              id="taskType"
              name="taskType"
              defaultValue={initialType || 'OTHER'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all"
            >
              <option value="COLLECT_PAYMENT">{t('tasks.typeCollectPayment')}</option>
              <option value="PAY_SUPPLIER">{t('tasks.typePaySupplier')}</option>
              <option value="DELIVERY">{t('tasks.typeDelivery')}</option>
              <option value="PROCUREMENT">{t('tasks.typeProcurement')}</option>
              <option value="PROCESSING">{t('tasks.typeProcessing')}</option>
              <option value="OTHER">{t('tasks.typeOther')}</option>
            </select>
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <label htmlFor="priority" className="block text-xs font-bold text-[#283128]">
              {t('tasks.priority')}
            </label>
            <select
              id="priority"
              name="priority"
              defaultValue="MEDIUM"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all"
            >
              <option value="HIGH">{t('tasks.priorityHigh')}</option>
              <option value="MEDIUM">{t('tasks.priorityMedium')}</option>
              <option value="LOW">{t('tasks.priorityLow')}</option>
            </select>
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
            <select
              id="relatedContactId"
              name="relatedContactId"
              defaultValue={initialContactId || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all"
            >
              <option value="">None / Not specified</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.contactType})
                </option>
              ))}
            </select>
          </div>

          {/* Related Purchase */}
          <div className="space-y-1.5">
            <label htmlFor="relatedPurchaseId" className="block text-xs font-bold text-[#283128]">
              Related Purchase
            </label>
            <select
              id="relatedPurchaseId"
              name="relatedPurchaseId"
              defaultValue={initialPurchaseId || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all"
            >
              <option value="">None</option>
              {purchases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.purchaseNumber} — {p.supplierName} (Due: ₹{p.amountDue.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
          </div>

          {/* Related Sale */}
          <div className="space-y-1.5">
            <label htmlFor="relatedSaleId" className="block text-xs font-bold text-[#283128]">
              Related Sale
            </label>
            <select
              id="relatedSaleId"
              name="relatedSaleId"
              defaultValue={initialSaleId || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] focus:ring-2 focus:ring-[#3F6B3A]/20 transition-all"
            >
              <option value="">None</option>
              {sales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.saleNumber} — {s.customerName} (To Receive: ₹{s.amountDue.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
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
