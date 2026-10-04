'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { recordAuditLog } from '@/modules/audit/service'
import { Priority, TaskStatus, TaskType } from '@prisma/client'
import { createTaskSchema, updateTaskSchema } from './rules'

export interface TaskFormState {
  success?: boolean
  error?: string
  fieldErrors?: Record<string, string[]>
  taskId?: string
}

export async function completeTaskAction(taskId: string) {
  await requireAuth()

  try {
    const existing = await db.task.findUnique({
      where: { id: taskId },
      select: { title: true, status: true },
    })

    await db.task.update({
      where: { id: taskId },
      data: { status: 'DONE' },
    })

    await recordAuditLog({
      action: 'STATUS_CHANGED',
      entityType: 'TASK',
      entityId: taskId,
      entityCode: existing?.title,
      description: `Task completed: "${existing?.title || taskId}"`,
      beforeData: { status: existing?.status || 'PENDING' },
      afterData: { status: 'DONE' },
    })

    revalidatePath('/')
    revalidatePath('/tasks')
    return { success: true }
  } catch (err) {
    console.error('Failed to complete task:', err)
    return { error: 'Failed to complete task. Please try again.' }
  }
}

export async function updateTaskStatusAction(
  taskId: string,
  status: 'PENDING' | 'IN_PROGRESS' | 'DONE'
) {
  await requireAuth()

  try {
    const existing = await db.task.findUnique({
      where: { id: taskId },
      select: { title: true, status: true },
    })

    await db.task.update({
      where: { id: taskId },
      data: { status: status as TaskStatus },
    })

    await recordAuditLog({
      action: 'STATUS_CHANGED',
      entityType: 'TASK',
      entityId: taskId,
      entityCode: existing?.title,
      description: `Task "${existing?.title || taskId}" status changed from ${existing?.status} to ${status}`,
      beforeData: { status: existing?.status },
      afterData: { status },
    })

    revalidatePath('/')
    revalidatePath('/tasks')
    revalidatePath(`/tasks/${taskId}`)
    return { success: true }
  } catch (err) {
    console.error('Failed to update task status:', err)
    return { error: 'Failed to update task status. Please try again.' }
  }
}

export async function createTaskAction(
  _prevState: TaskFormState,
  formData: FormData
): Promise<TaskFormState> {
  await requireAuth()

  const rawData = {
    title: formData.get('title'),
    dueDate: formData.get('dueDate'),
    taskType: formData.get('taskType') || 'OTHER',
    priority: formData.get('priority') || 'MEDIUM',
    description: formData.get('description') || null,
    notes: formData.get('notes') || null,
    relatedContactId: formData.get('relatedContactId') || null,
    relatedPurchaseId: formData.get('relatedPurchaseId') || null,
    relatedSaleId: formData.get('relatedSaleId') || null,
    relatedExpenseId: formData.get('relatedExpenseId') || null,
  }

  const parsed = createTaskSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      error: 'Please fix the errors in the task form.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const {
    title,
    dueDate,
    taskType,
    priority,
    description,
    notes,
    relatedContactId,
    relatedPurchaseId,
    relatedSaleId,
    relatedExpenseId,
  } = parsed.data

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const created = await (db as any).task.create({
      data: {
        title,
        dueDate: new Date(dueDate),
        taskType: taskType as TaskType,
        priority: priority as Priority,
        status: 'PENDING',
        description: description || null,
        notes: notes || null,
        relatedContactId: relatedContactId && relatedContactId.trim() !== '' ? relatedContactId : null,
        relatedPurchaseId: relatedPurchaseId && relatedPurchaseId.trim() !== '' ? relatedPurchaseId : null,
        relatedSaleId: relatedSaleId && relatedSaleId.trim() !== '' ? relatedSaleId : null,
        relatedExpenseId: relatedExpenseId && relatedExpenseId.trim() !== '' ? relatedExpenseId : null,
      },
    })

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'TASK',
      entityId: created.id,
      entityCode: title,
      description: `Task created: "${title}" (Due: ${new Date(dueDate).toLocaleDateString('en-IN')})`,
      afterData: {
        title,
        dueDate,
        priority,
        taskType,
      },
    })
  } catch (err) {
    console.error('Failed to create task:', err)
    return {
      error: 'Failed to create task. Please verify that related records exist and try again.',
    }
  }

  revalidatePath('/')
  revalidatePath('/tasks')
  redirect(`/tasks?view=TODAY`)
}

export async function updateTaskAction(
  _prevState: TaskFormState,
  formData: FormData
): Promise<TaskFormState> {
  await requireAuth()

  const taskId = formData.get('taskId') as string
  if (!taskId) {
    return { error: 'Task ID is missing.' }
  }

  const rawData = {
    title: formData.get('title'),
    dueDate: formData.get('dueDate'),
    taskType: formData.get('taskType') || 'OTHER',
    priority: formData.get('priority') || 'MEDIUM',
    status: formData.get('status') || 'PENDING',
    description: formData.get('description') || null,
    notes: formData.get('notes') || null,
    relatedContactId: formData.get('relatedContactId') || null,
    relatedPurchaseId: formData.get('relatedPurchaseId') || null,
    relatedSaleId: formData.get('relatedSaleId') || null,
  }

  const parsed = updateTaskSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      error: 'Please fix the errors in the form.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const {
    title,
    dueDate,
    taskType,
    priority,
    status,
    description,
    notes,
    relatedContactId,
    relatedPurchaseId,
    relatedSaleId,
  } = parsed.data

  try {
    const existing = await db.task.findUnique({
      where: { id: taskId },
    })

    await db.task.update({
      where: { id: taskId },
      data: {
        title,
        dueDate: new Date(dueDate),
        taskType: taskType as TaskType,
        priority: priority as Priority,
        status: status as TaskStatus,
        description: description || null,
        notes: notes || null,
        relatedContactId: relatedContactId && relatedContactId.trim() !== '' ? relatedContactId : null,
        relatedPurchaseId: relatedPurchaseId && relatedPurchaseId.trim() !== '' ? relatedPurchaseId : null,
        relatedSaleId: relatedSaleId && relatedSaleId.trim() !== '' ? relatedSaleId : null,
      },
    })

    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'TASK',
      entityId: taskId,
      entityCode: title,
      description: `Task updated: "${title}"`,
      beforeData: existing
        ? {
            title: existing.title,
            dueDate: existing.dueDate,
            priority: existing.priority,
            status: existing.status,
          }
        : undefined,
      afterData: {
        title,
        dueDate,
        priority,
        status,
      },
    })
  } catch (err) {
    console.error('Failed to update task:', err)
    return { error: 'Failed to update task. Please try again.' }
  }

  revalidatePath('/')
  revalidatePath('/tasks')
  revalidatePath(`/tasks/${taskId}`)
  return { success: true, taskId }
}

export async function deleteTaskAction(taskId: string) {
  await requireAuth()

  try {
    const existing = await db.task.findUnique({
      where: { id: taskId },
      select: { title: true },
    })

    await db.task.delete({
      where: { id: taskId },
    })

    await recordAuditLog({
      action: 'DELETE',
      entityType: 'TASK',
      entityId: taskId,
      entityCode: existing?.title,
      description: `Task deleted: "${existing?.title || taskId}"`,
    })

    revalidatePath('/')
    revalidatePath('/tasks')
    return { success: true }
  } catch (err) {
    console.error('Failed to delete task:', err)
    return { error: 'Failed to delete task. Please try again.' }
  }
}
