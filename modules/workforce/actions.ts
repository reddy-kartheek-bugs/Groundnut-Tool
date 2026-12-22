'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'
import {
  createWorkerSchema,
  updateWorkerSchema,
  recordWorkerPaymentSchema,
} from './rules'

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  workerId?: string
}

export async function createWorkerAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    name: (formData.get('name') as string) || '',
    phone: (formData.get('phone') as string) || null,
    workerType: formData.get('workerType'),
    dailyWage: formData.get('dailyWage') || null,
    monthlySalary: formData.get('monthlySalary') || null,
    notes: (formData.get('notes') as string) || null,
  }

  const validated = createWorkerSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please fill in all required worker details properly.',
    }
  }

  const data = validated.data

  try {
    const worker = await db.worker.create({
      data: {
        tenantId: context.tenantId,
        name: data.name,
        phone: data.phone || null,
        workerType: data.workerType,
        dailyWage: data.workerType === 'DAILY' ? data.dailyWage || null : null,
        monthlySalary: data.workerType === 'MONTHLY' ? data.monthlySalary || null : null,
        notes: data.notes || null,
        active: true,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'CREATE',
      entityType: 'WORKER',
      entityId: worker.id,
      entityCode: data.name,
      description: `Worker "${data.name}" (${data.workerType}) registered`,
      afterData: data,
    })

    revalidatePath('/workers')
    revalidatePath('/money')
    revalidatePath('/')

    return { success: true, workerId: worker.id }
  } catch (err) {
    console.error('Failed to create worker:', err)
    return {
      error: 'Failed to create worker record. Please try again.',
    }
  }
}

export async function updateWorkerAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    id: (formData.get('id') as string) || '',
    name: (formData.get('name') as string) || '',
    phone: (formData.get('phone') as string) || null,
    workerType: formData.get('workerType'),
    dailyWage: formData.get('dailyWage') || null,
    monthlySalary: formData.get('monthlySalary') || null,
    active: formData.get('active') === 'true' || formData.get('active') === 'on' || formData.get('active') === '1',
    notes: (formData.get('notes') as string) || null,
  }

  const validated = updateWorkerSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid worker details.',
    }
  }

  const data = validated.data

  try {
    const updated = await db.worker.updateMany({
      where: { id: data.id, tenantId: context.tenantId },
      data: {
        name: data.name,
        phone: data.phone || null,
        workerType: data.workerType,
        dailyWage: data.workerType === 'DAILY' ? data.dailyWage || null : null,
        monthlySalary: data.workerType === 'MONTHLY' ? data.monthlySalary || null : null,
        active: data.active,
        notes: data.notes || null,
      },
    })

    if (updated.count === 0) {
      return { error: 'Worker not found in your business.' }
    }

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'UPDATE',
      entityType: 'WORKER',
      entityId: data.id,
      entityCode: data.name,
      description: `Worker "${data.name}" details updated`,
      afterData: data,
    })

    revalidatePath(`/workers/${data.id}`)
    revalidatePath('/workers')
    revalidatePath('/money')
    revalidatePath('/')

    return { success: true }
  } catch (err) {
    console.error('Failed to update worker:', err)
    return {
      error: 'Failed to update worker record. Please try again.',
    }
  }
}

export async function toggleWorkerStatusAction(workerId: string, _currentActive: boolean) {
  const context = await getTenantContext()
  void _currentActive

  try {
    const existing = await db.worker.findFirst({
      where: { id: workerId, tenantId: context.tenantId },
      select: { id: true, name: true, active: true },
    })

    if (!existing) {
      return { error: 'Worker not found.' }
    }

    const nextActive = !existing.active

    const updated = await db.worker.updateMany({
      where: { id: workerId, tenantId: context.tenantId },
      data: { active: nextActive },
    })

    if (updated.count === 0) {
      return { error: 'Worker not found.' }
    }

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'UPDATE',
      entityType: 'WORKER',
      entityId: workerId,
      entityCode: existing.name,
      description: `Worker status changed for ${existing.name}: ${existing.active ? 'Active' : 'Inactive'} → ${nextActive ? 'Active' : 'Inactive'}`,
      beforeData: { active: existing.active },
      afterData: { active: nextActive },
    })

    revalidatePath(`/workers/${workerId}`)
    revalidatePath('/workers')
    revalidatePath('/money')
    return { success: true }
  } catch (err) {
    console.error('Failed to toggle worker active status:', err)
    return { error: 'Failed to update worker status.' }
  }
}

export async function recordWorkerPaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    workerId: (formData.get('workerId') as string) || '',
    paymentDate: (formData.get('paymentDate') as string) || '',
    amount: formData.get('amount'),
    paymentType: formData.get('paymentType'),
    paymentMethod: formData.get('paymentMethod'),
    notes: (formData.get('notes') as string) || null,
  }

  const validated = recordWorkerPaymentSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid payment information.',
    }
  }

  const data = validated.data

  try {
    const worker = await db.worker.findFirst({
      where: { id: data.workerId, tenantId: context.tenantId },
    })

    if (!worker) {
      return { error: 'Worker not found.' }
    }

    if (data.amount <= 0) {
      return { error: 'Payment amount must be greater than zero.' }
    }

    // Additive payment record
    const payment = await db.workerPayment.create({
      data: {
        tenantId: context.tenantId,
        workerId: data.workerId,
        paymentDate: new Date(data.paymentDate),
        amount: data.amount,
        paymentType: data.paymentType,
        paymentMethod: data.paymentMethod,
        notes: data.notes || null,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'PAYMENT_CREATED',
      entityType: 'WORKER_PAYMENT',
      entityId: payment.id,
      entityCode: worker.name,
      description: `Worker payment of ₹${data.amount} (${data.paymentType}) paid to ${worker.name} via ${data.paymentMethod}`,
      afterData: {
        workerName: worker.name,
        amount: data.amount,
        paymentType: data.paymentType,
        paymentMethod: data.paymentMethod,
        paymentDate: data.paymentDate,
      },
    })

    revalidatePath(`/workers/${data.workerId}`)
    revalidatePath('/workers')
    revalidatePath('/money')
    revalidatePath('/')

    return { success: true }
  } catch (err) {
    console.error('Failed to record worker payment:', err)
    return {
      error: 'Failed to record worker payment. Please try again.',
    }
  }
}
