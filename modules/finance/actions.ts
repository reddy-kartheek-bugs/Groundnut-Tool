'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { createExpenseSchema } from './rules'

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
  await requireAuth()

  const rawData = {
    expenseDate: (formData.get('expenseDate') as string) || '',
    category: formData.get('category'),
    description: (formData.get('description') as string) || '',
    amount: formData.get('amount'),
    paymentMethod: formData.get('paymentMethod'),
    notes: (formData.get('notes') as string) || null,
  }

  const validated = createExpenseSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid expense information.',
    }
  }

  const data = validated.data

  try {
    const expense = await db.expense.create({
      data: {
        expenseDate: new Date(data.expenseDate),
        category: data.category,
        description: data.description,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        notes: data.notes || null,
      },
    })

    revalidatePath('/expenses')
    revalidatePath('/money')
    revalidatePath('/')

    return { success: true, expenseId: expense.id }
  } catch (err) {
    console.error('Failed to create expense:', err)
    return {
      error: 'Failed to record expense. Please try again.',
    }
  }
}

export async function recordMillPaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  await requireAuth()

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

  try {
    let runNumber = ''
    if (processingId) {
      const run = await db.processing.findUnique({
        where: { id: processingId },
        select: { processingNumber: true },
      })
      if (run) runNumber = run.processingNumber
    }

    const description = runNumber
      ? `Milling fee payment - ${millName} (${runNumber})`
      : `Milling fee payment - ${millName}`

    const notePayload = [
      `[MILL:${millName}]`,
      runNumber ? `[RUN:${runNumber}]` : null,
      processingId ? `[PROCESSING_ID:${processingId}]` : null,
      notes || null,
    ]
      .filter(Boolean)
      .join(' ')

    await db.$transaction(async (tx) => {
      // 1. Create the Expense row with category PROCESSING
      await tx.expense.create({
        data: {
          expenseDate: paymentDate,
          category: 'PROCESSING',
          description,
          amount,
          paymentMethod,
          notes: notePayload,
        },
      })

      // 2. Look for open PAY_SUPPLIER task for this mill or processing run
      const externalRuns = await tx.processing.findMany({
        where: {
          millType: 'EXTERNAL_MILL',
          externalMillName: { equals: millName, mode: 'insensitive' },
        },
        select: { processingCost: true },
      })

      const totalIncurred = externalRuns.reduce((acc, r) => acc + Number(r.processingCost || 0), 0)

      const allMillExpenses = await tx.expense.findMany({
        where: {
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
    })

    revalidatePath('/expenses')
    revalidatePath('/money')
    revalidatePath('/processing')
    if (processingId) revalidatePath(`/processing/${processingId}`)
    revalidatePath('/')

    return { success: true }
  } catch (err) {
    console.error('Failed to record mill payment:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to record mill payment. Please try again.',
    }
  }
}
