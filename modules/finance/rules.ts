import { z } from 'zod'

export const EXPENSE_CATEGORIES = [
  'MILL_RENT',
  'TRANSPORT',
  'FUEL',
  'PROCESSING',
  'LABOUR',
  'OTHER',
] as const

const validDateString = z
  .string()
  .trim()
  .min(1, 'Date is required.')
  .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please provide a valid date.')

export const createExpenseSchema = z
  .object({
    expenseDate: validDateString,
    category: z.enum(EXPENSE_CATEGORIES, {
      message: 'Please select a valid expense category.',
    }),
    description: z.string().trim().min(1, 'Description is required.').max(500),
    amount: z.coerce
      .number()
      .finite('Expense amount must be a valid number.')
      .positive('Expense amount must be greater than 0.')
      .max(100_000_000, 'Expense amount exceeds maximum allowed limit.'),
    initialPayment: z.coerce
      .number()
      .finite('Payment amount must be a valid number.')
      .min(0, 'Payment amount cannot be negative.')
      .max(100_000_000, 'Payment amount exceeds maximum allowed limit.')
      .default(0),
    paymentMethod: z
      .enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
        message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
      })
      .optional()
      .nullable(),
    reference: z.string().trim().max(200).optional().nullable(),
    notes: z.string().trim().max(1000).optional().nullable(),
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
  expenseId: z.string().trim().min(1, 'Expense ID is required.'),
  amount: z.coerce
    .number()
    .finite('Payment amount must be a valid number.')
    .positive('Payment amount must be greater than 0.')
    .max(100_000_000, 'Payment amount exceeds maximum allowed limit.'),
  paymentDate: validDateString,
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
    message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
  }),
  reference: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
})

export type RecordExpensePaymentInput = z.infer<typeof recordExpensePaymentSchema>
