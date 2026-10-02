import { z } from 'zod'

export const EXPENSE_CATEGORIES = [
  'MILL_RENT',
  'TRANSPORT',
  'FUEL',
  'PROCESSING',
  'LABOUR',
  'OTHER',
] as const

export const createExpenseSchema = z
  .object({
    expenseDate: z.string().min(1, 'Expense date is required.'),
    category: z.enum(EXPENSE_CATEGORIES, {
      message: 'Please select a valid expense category.',
    }),
    description: z.string().trim().min(1, 'Description is required.'),
    amount: z.coerce.number().positive('Expense amount must be greater than 0.'),
    initialPayment: z.coerce.number().min(0, 'Payment amount cannot be negative.').default(0),
    paymentMethod: z
      .enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
        message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
      })
      .optional()
      .nullable(),
    reference: z.string().trim().optional().nullable(),
    notes: z.string().trim().optional().nullable(),
    procurementTripId: z.string().trim().optional().nullable(),
    workerId: z.string().trim().optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.initialPayment > 0 && !data.paymentMethod) {
        return false
      }
      return true
    },
    {
      message: 'Please select a payment method for the initial payment.',
      path: ['paymentMethod'],
    }
  )
  .refine(
    (data) => {
      if (data.initialPayment > data.amount) {
        return false
      }
      return true
    },
    {
      message: 'Initial payment cannot exceed the total expense amount.',
      path: ['initialPayment'],
    }
  )

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>

export const recordExpensePaymentSchema = z.object({
  expenseId: z.string().min(1, 'Expense ID is required.'),
  amount: z.coerce.number().positive('Payment amount must be greater than 0.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
    message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
  }),
  reference: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
})

export type RecordExpensePaymentInput = z.infer<typeof recordExpensePaymentSchema>
