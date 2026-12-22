'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { assertTenantOwnership, getTenantContext } from '@/lib/tenant'
import {
  createFollowUpTaskSchema,
  updateFollowUpDateSchema,
  updatePromisedDateSchema,
} from './follow-up-rules'

export interface FollowUpActionResult {
  success?: boolean
  error?: string
  fieldErrors?: Record<string, string[]>
}

/**
 * Updates the promised payment date for a Contact, Sale, Purchase, or Expense.
 */
export async function updatePromisedDateAction(
  rawData: unknown
): Promise<FollowUpActionResult> {
  const context = await getTenantContext()

  const parsed = updatePromisedDateSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      error: 'Invalid promised payment date details.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const { targetType, targetId, promisedPaymentDate } = parsed.data
  const dateVal = promisedPaymentDate && promisedPaymentDate.trim() !== ''
    ? new Date(promisedPaymentDate)
    : null

  try {
    if (targetType === 'CONTACT') {
      await db.contact.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { promisedPaymentDate: dateVal },
      })
    } else if (targetType === 'SALE') {
      await db.sale.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { promisedPaymentDate: dateVal },
      })
    } else if (targetType === 'PURCHASE') {
      await db.purchase.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { promisedPaymentDate: dateVal },
      })
    } else if (targetType === 'EXPENSE') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db as any).expense.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { dueDate: dateVal },
      })
    }

    revalidatePath('/')
    revalidatePath('/money')
    revalidatePath('/money/follow-ups')
    revalidatePath('/sales/receivables')
    revalidatePath('/purchases')
    revalidatePath('/sales')
    revalidatePath(`/contacts/${targetId}`)

    return { success: true }
  } catch (err) {
    console.error('Failed to update promised payment date:', err)
    return { error: 'Failed to update promised payment date. Please try again.' }
  }
}

/**
 * Updates the next follow-up date for a Contact, Sale, Purchase, or Expense.
 */
export async function updateFollowUpDateAction(
  rawData: unknown
): Promise<FollowUpActionResult> {
  const context = await getTenantContext()

  const parsed = updateFollowUpDateSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      error: 'Invalid follow-up date details.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const { targetType, targetId, nextFollowUpDate } = parsed.data
  const dateVal = nextFollowUpDate && nextFollowUpDate.trim() !== ''
    ? new Date(nextFollowUpDate)
    : null

  try {
    if (targetType === 'CONTACT') {
      await db.contact.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { nextFollowUpDate: dateVal },
      })
    } else if (targetType === 'SALE') {
      await db.sale.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { nextFollowUpDate: dateVal },
      })
    } else if (targetType === 'PURCHASE') {
      await db.purchase.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { nextFollowUpDate: dateVal },
      })
    } else if (targetType === 'EXPENSE') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db as any).expense.updateMany({
        where: { id: targetId, tenantId: context.tenantId },
        data: { nextFollowUpDate: dateVal },
      })
    }

    revalidatePath('/')
    revalidatePath('/money')
    revalidatePath('/money/follow-ups')
    revalidatePath('/sales/receivables')
    revalidatePath('/purchases')
    revalidatePath('/sales')
    revalidatePath(`/contacts/${targetId}`)

    return { success: true }
  } catch (err) {
    console.error('Failed to update follow-up date:', err)
    return { error: 'Failed to update follow-up date. Please try again.' }
  }
}

/**
 * Creates an integrated follow-up task linked to a contact, sale, purchase, or expense.
 */
export async function createFollowUpTaskAction(
  rawData: unknown
): Promise<FollowUpActionResult & { taskId?: string }> {
  const context = await getTenantContext()

  const parsed = createFollowUpTaskSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      error: 'Please fix the errors in the task form.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const {
    title,
    dueDate,
    priority,
    taskType,
    relatedContactId,
    relatedSaleId,
    relatedPurchaseId,
    relatedExpenseId,
    description,
    notes,
  } = parsed.data

  try {
    const taskDueDate = new Date(dueDate)

    await assertTenantOwnership(context.tenantId, {
      contactId: relatedContactId,
      saleId: relatedSaleId,
      purchaseId: relatedPurchaseId,
      expenseId: relatedExpenseId,
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const task = await (db as any).task.create({
      data: {
        tenantId: context.tenantId,
        title,
        dueDate: taskDueDate,
        priority,
        taskType,
        status: 'PENDING',
        description: description || null,
        notes: notes || null,
        relatedContactId: relatedContactId && relatedContactId.trim() !== '' ? relatedContactId : null,
        relatedSaleId: relatedSaleId && relatedSaleId.trim() !== '' ? relatedSaleId : null,
        relatedPurchaseId: relatedPurchaseId && relatedPurchaseId.trim() !== '' ? relatedPurchaseId : null,
        relatedExpenseId: relatedExpenseId && relatedExpenseId.trim() !== '' ? relatedExpenseId : null,
      },
    })

    // Also update the target's nextFollowUpDate so it reflects immediately
    if (relatedContactId) {
      await db.contact.updateMany({
        where: { id: relatedContactId, tenantId: context.tenantId },
        data: { nextFollowUpDate: taskDueDate },
      })
    } else if (relatedSaleId) {
      await db.sale.updateMany({
        where: { id: relatedSaleId, tenantId: context.tenantId },
        data: { nextFollowUpDate: taskDueDate },
      })
    } else if (relatedPurchaseId) {
      await db.purchase.updateMany({
        where: { id: relatedPurchaseId, tenantId: context.tenantId },
        data: { nextFollowUpDate: taskDueDate },
      })
    } else if (relatedExpenseId) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db as any).expense.updateMany({
        where: { id: relatedExpenseId, tenantId: context.tenantId },
        data: { nextFollowUpDate: taskDueDate },
      })
    }

    revalidatePath('/')
    revalidatePath('/tasks')
    revalidatePath('/calendar')
    revalidatePath('/money')
    revalidatePath('/money/follow-ups')
    revalidatePath('/sales/receivables')
    if (relatedContactId) {
      revalidatePath(`/contacts/${relatedContactId}`)
    }

    return { success: true, taskId: task.id }
  } catch (err) {
    console.error('Failed to create follow-up task:', err)
    return { error: err instanceof Error ? err.message : 'Failed to create follow-up task. Please try again.' }
  }
}
