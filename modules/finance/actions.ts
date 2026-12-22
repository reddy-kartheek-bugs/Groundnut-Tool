'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { assertTenantOwnership, getTenantContext } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'
import { createExpenseSchema, recordExpensePaymentSchema } from './rules'

function safeRevalidatePath(path: string) {
  try {
    revalidatePath(path)
  } catch {
    // Safe fallback when executed outside of an active HTTP request context (e.g. tests)
  }
}

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  expenseId?: string
}

export async function createExpenseAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    expenseDate: (formData.get('expenseDate') as string) || '',
    category: formData.get('category'),
    description: (formData.get('description') as string) || '',
    amount: formData.get('amount'),
    initialPayment: formData.get('initialPayment') || 0,
    paymentMethod: (formData.get('paymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER' | null) || null,
    reference: (formData.get('reference') as string) || null,
    notes: (formData.get('notes') as string) || null,
    procurementTripId: (formData.get('procurementTripId') as string) || null,
    workerId: (formData.get('workerId') as string) || null,
  }

  const validated = createExpenseSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid expense information.',
    }
  }

  const data = validated.data
  const initialPayment = data.initialPayment || 0
  const amountDue = Math.max(0, Math.round((data.amount - initialPayment) * 100) / 100)
  const paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID' =
    amountDue === 0 ? 'PAID' : initialPayment > 0 ? 'PARTIAL' : 'UNPAID'

  try {
    let createdExpenseId = ''

    await db.$transaction(async (tx) => {
      await assertTenantOwnership(
        context.tenantId,
        {
          procurementTripId: data.procurementTripId,
          workerId: data.workerId,
        },
        tx
      )

      const expense = await tx.expense.create({
        data: {
          tenantId: context.tenantId,
          expenseDate: new Date(data.expenseDate),
          category: data.category,
          description: data.description,
          amount: data.amount,
          amountPaid: initialPayment,
          amountDue,
          paymentStatus,
          paymentMethod: data.paymentMethod || 'CASH',
          notes: data.notes || null,
          procurementTripId: data.procurementTripId || null,
          workerId: data.workerId || null,
        },
      })
      createdExpenseId = expense.id

      if (initialPayment > 0) {
        const payment = await tx.expensePayment.create({
          data: {
            tenantId: context.tenantId,
            expenseId: expense.id,
            paymentDate: new Date(data.expenseDate),
            amount: initialPayment,
            paymentMethod: data.paymentMethod || 'CASH',
            reference: data.reference || null,
            notes: data.notes ? `Initial payment: ${data.notes}` : 'Initial payment on creation',
          },
        })

        await recordAuditLog({
          tenantId: context.tenantId,
          action: 'PAYMENT_CREATED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          entityCode: data.description,
          description: `Initial payment of ₹${initialPayment} recorded for expense "${data.description}" via ${data.paymentMethod || 'CASH'}`,
          afterData: {
            expenseId: expense.id,
            amount: initialPayment,
            paymentMethod: data.paymentMethod || 'CASH',
          },
        }, tx)
      }

      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'CREATE',
        entityType: 'EXPENSE',
        entityId: expense.id,
        entityCode: data.category,
        description: `Expense incurred: ₹${data.amount} for ${data.category} - ${data.description}`,
        afterData: {
          category: data.category,
          description: data.description,
          amount: data.amount,
          amountPaid: initialPayment,
          amountDue,
          paymentStatus,
        },
      }, tx)
    })

    safeRevalidatePath('/expenses')
    safeRevalidatePath('/money')
    safeRevalidatePath('/reports')
    safeRevalidatePath('/')
    safeRevalidatePath('/purchases/trips')
    if (data.procurementTripId) {
      safeRevalidatePath(`/purchases/trips/${data.procurementTripId}`)
    }

    return { success: true, expenseId: createdExpenseId }
  } catch (err) {
    console.error('Failed to create expense:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to record expense. Please try again.',
    }
  }
}

export async function recordExpensePaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    expenseId: (formData.get('expenseId') as string) || '',
    paymentDate: (formData.get('paymentDate') as string) || '',
    amount: formData.get('amount'),
    paymentMethod: formData.get('paymentMethod'),
    reference: (formData.get('reference') as string) || null,
    notes: (formData.get('notes') as string) || null,
  }

  const validated = recordExpensePaymentSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid payment details.',
    }
  }

  const data = validated.data
  const paymentAmount = data.amount
  const paymentDate = new Date(data.paymentDate)

  try {
    await db.$transaction(async (tx) => {
      const expense = await tx.expense.findFirst({
        where: { id: data.expenseId, tenantId: context.tenantId },
      })

      if (!expense) {
        throw new Error('Expense record not found.')
      }

      const currentDue = Number(expense.amountDue)
      if (currentDue <= 0 || expense.paymentStatus === 'PAID') {
        throw new Error('This expense is already fully paid.')
      }

      if (paymentAmount > currentDue) {
        throw new Error(
          `Payment amount (₹${paymentAmount.toLocaleString('en-IN')}) exceeds current balance due (₹${currentDue.toLocaleString('en-IN')}).`
        )
      }

      // Additive historical payment record
      await tx.expensePayment.create({
        data: {
          tenantId: context.tenantId,
          expenseId: expense.id,
          paymentDate,
          amount: paymentAmount,
          paymentMethod: data.paymentMethod,
          reference: data.reference || null,
          notes: data.notes || null,
        },
      })

      const newPaid = Math.round((Number(expense.amountPaid) + paymentAmount) * 100) / 100
      const newDue = Math.max(0, Math.round((currentDue - paymentAmount) * 100) / 100)
      const newStatus = newDue === 0 ? 'PAID' : 'PARTIAL'

      await tx.expense.update({
        where: { id: expense.id },
        data: {
          amountPaid: newPaid,
          amountDue: newDue,
          paymentStatus: newStatus,
        },
      })

      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'PAYMENT_CREATED',
        entityType: 'PAYMENT',
        entityId: expense.id,
        entityCode: expense.description,
        description: `Expense payment of ₹${paymentAmount} recorded for "${expense.description}" via ${data.paymentMethod}. Remaining due: ₹${newDue}`,
        beforeData: {
          amountPaid: Number(expense.amountPaid),
          amountDue: currentDue,
          paymentStatus: expense.paymentStatus,
        },
        afterData: {
          paymentAmount,
          paymentMethod: data.paymentMethod,
          amountPaid: newPaid,
          amountDue: newDue,
          paymentStatus: newStatus,
        },
      }, tx)
    })

    safeRevalidatePath('/expenses')
    safeRevalidatePath('/money')
    safeRevalidatePath('/reports')
    safeRevalidatePath('/')

    return { success: true }
  } catch (err) {
    console.error('Failed to record expense payment:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to record payment. Please try again.',
    }
  }
}

export async function recordMillPaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const millName = ((formData.get('millName') as string) || '').trim()
  const amountStr = formData.get('amount')
  const amount = Number(amountStr)
  const paymentMethod = (formData.get('paymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER') || 'CASH'
  const paymentDateStr = (formData.get('paymentDate') as string) || ''
  const notes = ((formData.get('notes') as string) || '').trim()
  const processingId = ((formData.get('processingId') as string) || '').trim()

  if (!millName) {
    return { error: 'External mill name is required.' }
  }

  if (isNaN(amount) || amount <= 0) {
    return { error: 'Payment amount must be greater than zero.' }
  }

  const paymentDate = paymentDateStr ? new Date(paymentDateStr) : new Date()
  const contactIdRaw = ((formData.get('contactId') as string) || '').trim()
  let resolvedContactId: string | null = contactIdRaw || null

  try {
    let runNumber = ''
    if (processingId) {
      const run = await db.processing.findFirst({
        where: { id: processingId, tenantId: context.tenantId },
        select: { processingNumber: true, externalMillContactId: true },
      })
      if (run) {
        runNumber = run.processingNumber
        if (!resolvedContactId && run.externalMillContactId) {
          resolvedContactId = run.externalMillContactId
        }
      }
    }

    const description = runNumber
      ? `Milling fee payment - ${millName} (${runNumber})`
      : `Milling fee payment - ${millName}`

    const notePayload = [
      `[MILL:${millName}]`,
      resolvedContactId ? `[MILL_CONTACT_ID:${resolvedContactId}]` : null,
      runNumber ? `[RUN:${runNumber}]` : null,
      processingId ? `[PROCESSING_ID:${processingId}]` : null,
      notes || null,
    ]
      .filter(Boolean)
      .join(' ')

    await db.$transaction(async (tx) => {
      // 1. Create the Expense row with category PROCESSING and status PAID
      const millExpense = await tx.expense.create({
        data: {
          tenantId: context.tenantId,
          expenseDate: paymentDate,
          category: 'PROCESSING',
          description,
          amount,
          amountPaid: amount,
          amountDue: 0,
          paymentStatus: 'PAID',
          paymentMethod,
          notes: notePayload,
        },
      })

      // Record additive ExpensePayment entry
      await tx.expensePayment.create({
        data: {
          tenantId: context.tenantId,
          expenseId: millExpense.id,
          paymentDate,
          amount,
          paymentMethod,
          notes: notePayload,
        },
      })

      // 2. Look for open PAY_SUPPLIER task for this mill or processing run
      const externalRuns = await tx.processing.findMany({
        where: {
          tenantId: context.tenantId,
          millType: 'EXTERNAL_MILL',
          externalMillName: { equals: millName, mode: 'insensitive' },
        },
        select: { processingCost: true },
      })

      const totalIncurred = externalRuns.reduce((acc, r) => acc + Number(r.processingCost || 0), 0)

      const allMillExpenses = await tx.expense.findMany({
        where: {
          tenantId: context.tenantId,
          category: 'PROCESSING',
          OR: [
            { description: { contains: millName, mode: 'insensitive' } },
            { notes: { contains: `[MILL:${millName}]`, mode: 'insensitive' } },
          ],
        },
        select: { amount: true },
      })

      const totalPaid = allMillExpenses.reduce((acc, e) => acc + Number(e.amount), 0)
      const remainingDue = Math.max(0, Math.round((totalIncurred - totalPaid) * 100) / 100)

      // Find any pending PAY_SUPPLIER tasks referencing this mill
      const tasks = await tx.task.findMany({
        where: {
          tenantId: context.tenantId,
          taskType: 'PAY_SUPPLIER',
          status: 'PENDING',
          OR: [
            { title: { contains: millName, mode: 'insensitive' } },
            { description: { contains: millName, mode: 'insensitive' } },
          ],
        },
      })

      for (const t of tasks) {
        if (remainingDue <= 0) {
          await tx.task.update({
            where: { id: t.id },
            data: {
              status: 'DONE',
              notes:
                (t.notes ? t.notes + '\n' : '') +
                `Paid ₹${amount} via ${paymentMethod} on ${paymentDate.toLocaleDateString('en-IN')}`,
            },
          })
        } else {
          await tx.task.update({
            where: { id: t.id },
            data: {
              title: `Pay milling fee ₹${remainingDue.toLocaleString('en-IN')} to ${millName}`,
              notes:
                (t.notes ? t.notes + '\n' : '') +
                `Partial payment ₹${amount} made on ${paymentDate.toLocaleDateString('en-IN')}`,
            },
          })
        }
      }

      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'PAYMENT_CREATED',
        entityType: 'PAYMENT',
        entityId: millExpense.id,
        entityCode: millName,
        description: `External mill payment of ₹${amount} recorded for "${millName}" via ${paymentMethod}`,
        afterData: {
          millName,
          amount,
          paymentMethod,
          expenseId: millExpense.id,
        },
      }, tx)
    })

    safeRevalidatePath('/expenses')
    safeRevalidatePath('/money')
    safeRevalidatePath('/processing')
    if (processingId) safeRevalidatePath(`/processing/${processingId}`)
    safeRevalidatePath('/')

    return { success: true }
  } catch (err) {
    console.error('Failed to record mill payment:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to record mill payment. Please try again.',
    }
  }
}
