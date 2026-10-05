'use client'

import { useActionState, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Clock,
  CheckCircle2,
  Loader2,
  Trash2,
  Edit3,
  ExternalLink,
  IndianRupee,
  Layers,
  Truck,
  RotateCcw,
} from 'lucide-react'
import { TaskItem } from '@/modules/tasks/queries'
import { updateTaskAction, updateTaskStatusAction, deleteTaskAction, TaskFormState } from '@/modules/tasks/actions'
import CustomSelect from '@/components/ui/custom-select'

interface TaskDetailClientProps {
  task: TaskItem
  contacts: { id: string; name: string; contactType: string }[]
  purchases: { id: string; purchaseNumber: string; supplierName: string; amountDue: number }[]
  sales: { id: string; saleNumber: string; customerName: string; amountDue: number }[]
}

const initialState: TaskFormState = {}

export default function TaskDetailClient({
  task,
  contacts,
  purchases,
  sales,
}: TaskDetailClientProps) {
  const router = useRouter()
  const [isPendingStatus, startStatusTransition] = useTransition()
  const [isDeleting, startDeleteTransition] = useTransition()
  const [state, formAction, isSaving] = useActionState(updateTaskAction, initialState)
  const [isEditing, setIsEditing] = useState(false)

  const [editTaskType, setEditTaskType] = useState<string>(task.taskType)
  const [editPriority, setEditPriority] = useState<string>(task.priority)
  const [editRelatedContactId, setEditRelatedContactId] = useState<string>(task.relatedContact?.id || '')
  const [editRelatedPurchaseId, setEditRelatedPurchaseId] = useState<string>(task.relatedPurchase?.id || '')
  const [editRelatedSaleId, setEditRelatedSaleId] = useState<string>(task.relatedSale?.id || '')

  const isDone = task.status === 'DONE'

  const handleStatusToggle = (newStatus: 'PENDING' | 'IN_PROGRESS' | 'DONE') => {
    startStatusTransition(async () => {
      const res = await updateTaskStatusAction(task.id, newStatus)
      if (res.error) {
        alert(res.error)
      } else {
        router.refresh()
      }
    })
  }

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      startDeleteTransition(async () => {
        const res = await deleteTaskAction(task.id)
        if (res.error) {
          alert(res.error)
        } else {
          router.push('/tasks')
        }
      })
    }
  }

  const getTypeMeta = (type: string) => {
    switch (type) {
      case 'COLLECT_PAYMENT':
        return { label: 'Payment Collection', icon: IndianRupee, color: 'text-[#3F6B3A] bg-[#EBF2E8] border-[#C6DCC3]' }
      case 'PAY_SUPPLIER':
        return { label: 'Supplier Payment', icon: IndianRupee, color: 'text-[#C8943D] bg-[#FAF4E6] border-[#E8D5AC]' }
      case 'DELIVERY':
        return { label: 'Delivery / Dispatch', icon: Truck, color: 'text-[#3B6B9B] bg-[#F0F4F8] border-[#D2E0EE]' }
      case 'PROCUREMENT':
        return { label: 'Procurement Trip', icon: Truck, color: 'text-[#8A5A32] bg-[#FAF4E6] border-[#DDD8C9]' }
      case 'PROCESSING':
        return { label: 'Milling / Processing', icon: Layers, color: 'text-[#7A4287] bg-[#F4EBF7] border-[#E4D1E8]' }
      default:
        return { label: 'General Task', icon: Clock, color: 'text-[#65705F] bg-[#F7F4EA] border-[#DDD8C9]' }
    }
  }

  const typeMeta = getTypeMeta(task.taskType)
  const TypeIcon = typeMeta.icon

  const priorityMeta = {
    HIGH: { label: 'High (Urgent)', color: 'text-[#B94A4A] bg-[#FDF2F2] border-[#F4C7C7]' },
    MEDIUM: { label: 'Medium', color: 'text-[#C8943D] bg-[#FAF4E6] border-[#E8D5AC]' },
    LOW: { label: 'Low', color: 'text-[#65705F] bg-[#F7F4EA] border-[#DDD8C9]' },
  }[task.priority] || { label: task.priority, color: 'text-[#65705F] bg-[#F7F4EA] border-[#DDD8C9]' }

  const dueDateFormatted = new Date(task.dueDate).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Status Action Bar */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-lg border ${typeMeta.color}`}
            >
              <TypeIcon className="w-3.5 h-3.5" />
              {typeMeta.label}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${priorityMeta.color}`}
            >
              {priorityMeta.label}
            </span>
            {task.status === 'IN_PROGRESS' && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC]">
                In Progress
              </span>
            )}
            {isDone && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                Completed
              </span>
            )}
            {task.isOverdue && !isDone && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[#FDF2F2] text-[#B94A4A] border border-[#F4C7C7]">
                Overdue
              </span>
            )}
          </div>
          <h1
            className={`text-xl sm:text-2xl font-bold ${
              isDone ? 'text-[#65705F] line-through' : 'text-[#283128]'
            }`}
          >
            {task.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Buttons */}
          {isDone ? (
            <button
              type="button"
              disabled={isPendingStatus}
              onClick={() => handleStatusToggle('PENDING')}
              className="px-4 py-2 rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] hover:bg-[#F7F4EA] text-xs font-bold text-[#283128] transition-colors cursor-pointer"
            >
              Reopen Task
            </button>
          ) : (
            <>
              {task.status !== 'IN_PROGRESS' && (
                <button
                  type="button"
                  disabled={isPendingStatus}
                  onClick={() => handleStatusToggle('IN_PROGRESS')}
                  className="px-3.5 py-2 rounded-xl border border-[#E8D5AC] bg-[#FAF4E6] hover:bg-[#F3E7C9] text-xs font-bold text-[#C8943D] transition-colors cursor-pointer"
                >
                  Mark In Progress
                </button>
              )}
              <button
                type="button"
                disabled={isPendingStatus}
                onClick={() => handleStatusToggle('DONE')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Completed</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="p-2 rounded-xl border border-[#DDD8C9] bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] transition-colors cursor-pointer"
            title="Edit Task"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="p-2 rounded-xl border border-[#F4C7C7] bg-[#FDF2F2] hover:bg-[#FBE8E8] text-[#B94A4A] transition-colors cursor-pointer"
            title="Delete Task"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Edit Form or View Cards */}
      {isEditing ? (
        <form action={formAction} className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <input type="hidden" name="taskId" value={task.id} />
          <h2 className="text-base font-bold text-[#283128]">Edit Task Details</h2>

          {state.error && (
            <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#F4C7C7] text-xs text-[#B94A4A]">
              {state.error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="title" className="block text-xs font-bold text-[#283128]">
              Title <span className="text-[#B94A4A]">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              defaultValue={task.title}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="dueDate" className="block text-xs font-bold text-[#283128]">
                Due Date <span className="text-[#B94A4A]">*</span>
              </label>
              <input
                id="dueDate"
                name="dueDate"
                type="date"
                required
                defaultValue={new Date(task.dueDate).toISOString().split('T')[0]}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="taskType" className="block text-xs font-bold text-[#283128]">
                Task Type
              </label>
              <CustomSelect
                name="taskType"
                value={editTaskType}
                onChange={setEditTaskType}
                searchable={false}
                options={[
                  { id: 'COLLECT_PAYMENT', label: 'Payment Collection' },
                  { id: 'PAY_SUPPLIER', label: 'Supplier / Mill Payment' },
                  { id: 'DELIVERY', label: 'Delivery / Dispatch' },
                  { id: 'PROCUREMENT', label: 'Village Procurement Trip' },
                  { id: 'PROCESSING', label: 'Milling / Processing' },
                  { id: 'OTHER', label: 'General Follow-up' },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="priority" className="block text-xs font-bold text-[#283128]">
                Priority
              </label>
              <CustomSelect
                name="priority"
                value={editPriority}
                onChange={setEditPriority}
                searchable={false}
                options={[
                  { id: 'HIGH', label: 'High (Urgent)', badge: 'High', badgeColor: 'red' },
                  { id: 'MEDIUM', label: 'Medium (Normal)', badge: 'Medium', badgeColor: 'gold' },
                  { id: 'LOW', label: 'Low', badge: 'Low', badgeColor: 'stone' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="relatedContactId" className="block text-xs font-bold text-[#283128]">
                Related Party
              </label>
              <CustomSelect
                name="relatedContactId"
                value={editRelatedContactId}
                onChange={setEditRelatedContactId}
                placeholder="None"
                options={[
                  { id: '', label: 'None' },
                  ...contacts.map((c) => ({
                    id: c.id,
                    label: c.name,
                    subtitle: c.contactType,
                  })),
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="relatedPurchaseId" className="block text-xs font-bold text-[#283128]">
                Related Purchase
              </label>
              <CustomSelect
                name="relatedPurchaseId"
                value={editRelatedPurchaseId}
                onChange={setEditRelatedPurchaseId}
                placeholder="None"
                options={[
                  { id: '', label: 'None' },
                  ...purchases.map((p) => ({
                    id: p.id,
                    label: `${p.purchaseNumber} — ${p.supplierName}`,
                  })),
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="relatedSaleId" className="block text-xs font-bold text-[#283128]">
                Related Sale
              </label>
              <CustomSelect
                name="relatedSaleId"
                value={editRelatedSaleId}
                onChange={setEditRelatedSaleId}
                placeholder="None"
                options={[
                  { id: '', label: 'None' },
                  ...sales.map((s) => ({
                    id: s.id,
                    label: `${s.saleNumber} — ${s.customerName}`,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="block text-xs font-bold text-[#283128]">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={2}
              defaultValue={task.description || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A] resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notes" className="block text-xs font-bold text-[#283128]">
              Notes
            </label>
            <input
              id="notes"
              name="notes"
              type="text"
              defaultValue={task.notes || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD8C9] bg-white text-sm text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 rounded-xl border border-[#DDD8C9] bg-[#F7F4EA] text-xs font-bold text-[#283128]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold shadow-xs disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Info Card */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-[#65705F] uppercase tracking-wider">Details</h2>

              <div className="space-y-2">
                <span className="text-xs font-bold text-[#65705F] block">Due Date</span>
                <p className="text-base font-bold text-[#283128] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#3F6B3A]" />
                  <span>{dueDateFormatted}</span>
                  {task.isOverdue && !isDone && (
                    <span className="text-xs text-[#B94A4A] font-extrabold">(Overdue)</span>
                  )}
                </p>
              </div>

              {task.description && (
                <div className="space-y-1.5 pt-2 border-t border-[#DDD8C9]">
                  <span className="text-xs font-bold text-[#65705F] block">Description</span>
                  <p className="text-sm text-[#283128] whitespace-pre-line leading-relaxed">
                    {task.description}
                  </p>
                </div>
              )}

              {task.notes && (
                <div className="space-y-1.5 pt-2 border-t border-[#DDD8C9]">
                  <span className="text-xs font-bold text-[#65705F] block">Internal Notes</span>
                  <p className="text-sm text-[#65705F] italic bg-[#F7F4EA] p-3 rounded-xl border border-[#DDD8C9]">
                    &ldquo;{task.notes}&rdquo;
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Linked Records Sidebar */}
          <div className="space-y-4">
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-[#65705F] uppercase tracking-wider">
                Linked Business Records
              </h3>

              {/* Contact */}
              {task.relatedContact ? (
                <div className="p-3 rounded-xl bg-[#F7F4EA] border border-[#DDD8C9] space-y-1">
                  <span className="text-[10px] font-bold text-[#65705F] uppercase">Party</span>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#283128]">{task.relatedContact.name}</p>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EBF2E8] text-[#3F6B3A] font-bold">
                      {task.relatedContact.contactType}
                    </span>
                  </div>
                  {task.relatedContact.phone && (
                    <p className="text-[11px] text-[#65705F]">{task.relatedContact.phone}</p>
                  )}
                  <div className="pt-1">
                    <Link
                      href="/contacts"
                      className="text-[11px] font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
                    >
                      <span>View Contacts</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#65705F] italic">No party linked.</p>
              )}

              {/* Purchase */}
              {task.relatedPurchase && (
                <div className="p-3 rounded-xl bg-[#FAF4E6] border border-[#E8D5AC] space-y-1">
                  <span className="text-[10px] font-bold text-[#C8943D] uppercase">Purchase</span>
                  <p className="text-xs font-bold text-[#283128]">{task.relatedPurchase.purchaseNumber}</p>
                  <p className="text-xs text-[#65705F]">
                    Total: ₹{task.relatedPurchase.totalAmount.toLocaleString('en-IN')}
                  </p>
                  {task.relatedPurchase.amountDue > 0 && (
                    <p className="text-xs font-bold text-[#B94A4A]">
                      Balance Due: ₹{task.relatedPurchase.amountDue.toLocaleString('en-IN')}
                    </p>
                  )}
                  <div className="pt-1">
                    <Link
                      href={`/purchases/${task.relatedPurchase.id}`}
                      className="text-[11px] font-bold text-[#C8943D] hover:underline flex items-center gap-1"
                    >
                      <span>Open Purchase Details</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}

              {/* Sale */}
              {task.relatedSale && (
                <div className="p-3 rounded-xl bg-[#EBF2E8] border border-[#C6DCC3] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#3F6B3A] uppercase">Sale</span>
                    {task.relatedSale.hasReturns && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] inline-flex items-center gap-1">
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>Returns Deducted</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#283128]">{task.relatedSale.saleNumber}</p>
                  <p className="text-xs text-[#65705F]">
                    Net Billable: ₹{task.relatedSale.totalAmount.toLocaleString('en-IN')}
                  </p>
                  {task.relatedSale.hasReturns && (
                    <p className="text-xs font-semibold text-[#B94A4A]">
                      Returned Deduction: -₹{task.relatedSale.deductedAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                  {task.relatedSale.amountDue > 0 && (
                    <p className="text-xs font-bold text-[#3F6B3A]">
                      Receivable: ₹{task.relatedSale.amountDue.toLocaleString('en-IN')}
                    </p>
                  )}
                  <div className="pt-1">
                    <Link
                      href={`/sales/${task.relatedSale.id}`}
                      className="text-[11px] font-bold text-[#3F6B3A] hover:underline flex items-center gap-1"
                    >
                      <span>Open Sale Details</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Audit info */}
            <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs text-[11px] text-[#65705F] space-y-1">
              <p>
                Created:{' '}
                {new Date(task.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              <p>
                Last Updated:{' '}
                {new Date(task.updatedAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
