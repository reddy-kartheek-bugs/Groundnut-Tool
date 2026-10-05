'use client'

import { useState } from 'react'
import { CalendarCheck, X, AlertCircle, CheckCircle2 } from 'lucide-react'
import { createFollowUpTaskAction } from '@/modules/finance/follow-up-actions'
import { useTranslation } from '@/lib/i18n/context'
import CustomSelect from '@/components/ui/custom-select'

interface CreateFollowUpTaskModalProps {
  partyName: string
  amountDue: number
  taskType: 'COLLECT_PAYMENT' | 'PAY_SUPPLIER' | 'OTHER'
  relatedContactId?: string | null
  relatedSaleId?: string | null
  relatedPurchaseId?: string | null
  relatedExpenseId?: string | null
  defaultDueDate?: string | null
  triggerText?: string
  triggerClassName?: string
  onCreated?: () => void
}

export function CreateFollowUpTaskModal({
  partyName,
  amountDue,
  taskType,
  relatedContactId,
  relatedSaleId,
  relatedPurchaseId,
  relatedExpenseId,
  defaultDueDate,
  triggerText,
  triggerClassName,
  onCreated,
}: CreateFollowUpTaskModalProps) {
  const { t } = useTranslation()
  const resolvedTriggerText = triggerText || t.money.scheduleTaskBtn

  const [isOpen, setIsOpen] = useState(false)

  const defaultTitle =
    taskType === 'COLLECT_PAYMENT'
      ? t.money.callPartyPaymentCollection.replace('{party}', partyName).replace('{amount}', amountDue.toLocaleString('en-IN'))
      : taskType === 'PAY_SUPPLIER'
      ? t.money.disbursePaymentToParty.replace('{party}', partyName).replace('{amount}', amountDue.toLocaleString('en-IN'))
      : t.money.paymentFollowUpWithParty.replace('{party}', partyName).replace('{amount}', amountDue.toLocaleString('en-IN'))

  const todayStr = new Date().toISOString().split('T')[0]
  const [title, setTitle] = useState(defaultTitle)
  const [dueDate, setDueDate] = useState<string>(
    defaultDueDate ? defaultDueDate.split('T')[0] : todayStr
  )
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH'>('MEDIUM')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccessMessage(null)

    try {
      const res = await createFollowUpTaskAction({
        title: title.trim(),
        dueDate,
        priority,
        taskType,
        relatedContactId: relatedContactId || null,
        relatedSaleId: relatedSaleId || null,
        relatedPurchaseId: relatedPurchaseId || null,
        relatedExpenseId: relatedExpenseId || null,
        description: description.trim() || null,
        notes: null,
      })

      if (res.error) {
        setError(res.error)
        setLoading(false)
        return
      }

      setLoading(false)
      setSuccessMessage(t.money.taskScheduledSuccess)
      setTimeout(() => {
        setIsOpen(false)
        setSuccessMessage(null)
        if (onCreated) onCreated()
      }, 500)
    } catch (err) {
      setLoading(false)
      setError(err instanceof Error ? err.message : t.money.failedToScheduleTask)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTitle(defaultTitle)
          setDueDate(defaultDueDate ? defaultDueDate.split('T')[0] : todayStr)
          setError(null)
          setSuccessMessage(null)
          setIsOpen(true)
        }}
        className={
          triggerClassName ||
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] hover:bg-[#F7F4EA] text-xs font-bold text-[#283128] transition-colors cursor-pointer'
        }
      >
        <CalendarCheck className="w-3.5 h-3.5 text-[#3F6B3A]" />
        <span>{resolvedTriggerText}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl w-full max-w-md shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#DDD8C9] flex items-center justify-between bg-[#F7F4EA]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#EBF2E8] border border-[#C5D8C0] text-[#3F6B3A] flex items-center justify-center">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#283128]">
                    {t.money.scheduleTaskModalTitle}
                  </h3>
                  <p className="text-[11px] text-[#65705F]">
                    {t.money.syncsWithTasksSystem}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-[#65705F] hover:text-[#283128] hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-[#FAF4E6] border border-[#E8D5AC] rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-semibold text-[#8A5A32]">{t.money.target} </span>
                  <span className="font-bold text-[#283128]">{partyName}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#65705F] block">{t.common.outstanding}</span>
                  <span className="text-xs font-black text-[#8A5A32]">
                    ₹{amountDue.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-[#FDF2F2] border border-[#F5C2C2] rounded-xl flex items-start gap-2 text-[#B94A4A]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-[#EBF2E8] border border-[#C5D8C0] rounded-xl flex items-start gap-2 text-[#3F6B3A]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block font-bold text-[#283128] mb-1">{t.money.taskTitle}</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-[#DDD8C9] rounded-xl bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                />
              </div>

              {/* Due Date & Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#283128] mb-1">
                    {t.money.colFollowUpDate}
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#DDD8C9] rounded-xl bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#283128] mb-1">{t.money.taskPriority}</label>
                  <CustomSelect
                    value={priority}
                    onChange={(val) =>
                      setPriority(val as 'LOW' | 'MEDIUM' | 'HIGH')
                    }
                    size="sm"
                    options={[
                      { value: 'LOW', label: t.money.priorityLow, badge: 'LOW', badgeColor: 'stone' as const },
                      { value: 'MEDIUM', label: t.money.priorityMedium, badge: 'MED', badgeColor: 'gold' as const },
                      { value: 'HIGH', label: t.money.priorityHighUrgent, badge: 'HIGH', badgeColor: 'red' as const },
                    ]}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-[#283128] mb-1">
                  {t.money.descriptionActionPlanOptional}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.money.descriptionActionPlanPlaceholder}
                  className="w-full px-3 py-2 border border-[#DDD8C9] rounded-xl bg-white text-[#283128] focus:outline-hidden focus:ring-2 focus:ring-[#3F6B3A]/30 focus:border-[#3F6B3A] resize-none"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#DDD8C9]">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={loading}
                  className="px-4 py-2 border border-[#DDD8C9] rounded-xl bg-[#F7F4EA] hover:bg-[#EBE7D8] text-[#283128] font-bold transition-colors cursor-pointer"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3F6B3A] text-white rounded-xl font-bold hover:bg-[#345830] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {loading ? t.money.creatingTask : t.money.scheduleTaskBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
