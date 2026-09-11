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
