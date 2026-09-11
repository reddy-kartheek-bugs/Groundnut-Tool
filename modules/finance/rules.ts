import { z } from 'zod'

export const EXPENSE_CATEGORIES = [
  'MILL_RENT',
  'TRANSPORT',
  'FUEL',
  'PROCESSING',
  'LABOUR',
  'OTHER',
] as const

export const createExpenseSchema = z.object({
  expenseDate: z.string().min(1, 'Expense date is required.'),
  category: z.enum(EXPENSE_CATEGORIES, {
    message: 'Please select a valid expense category.',
  }),
  description: z.string().trim().min(1, 'Description is required.'),
  amount: z.coerce.number().positive('Expense amount must be greater than 0.'),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
    message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
  }),
  notes: z.string().trim().optional().nullable(),
})

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>
