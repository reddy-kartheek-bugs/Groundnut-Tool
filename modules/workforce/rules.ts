import { z } from 'zod'

const optionalPositiveNumber = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null
  const num = Number(val)
  return isNaN(num) ? val : num
}, z.number().finite('Must be a valid number.').positive('Must be greater than 0.').max(10_000_000).nullable().optional())

export const createWorkerSchema = z.object({
  name: z.string().trim().min(1, 'Worker name is required.').max(100),
  phone: z.string().trim().max(20).optional().nullable(),
  workerType: z.enum(['DAILY', 'MONTHLY'], {
    message: 'Worker type must be DAILY or MONTHLY.',
  }),
  dailyWage: optionalPositiveNumber,
  monthlySalary: optionalPositiveNumber,
  notes: z.string().trim().max(500).optional().nullable(),
})

export const updateWorkerSchema = z.object({
  id: z.string().trim().min(1, 'Worker ID is required.'),
  name: z.string().trim().min(1, 'Worker name is required.').max(100),
  phone: z.string().trim().max(20).optional().nullable(),
  workerType: z.enum(['DAILY', 'MONTHLY']),
  dailyWage: optionalPositiveNumber,
  monthlySalary: optionalPositiveNumber,
  active: z.coerce.boolean(),
  notes: z.string().trim().max(500).optional().nullable(),
})

export const recordWorkerPaymentSchema = z.object({
  workerId: z.string().trim().min(1, 'Worker is required.'),
  paymentDate: z
    .string()
    .trim()
    .min(1, 'Payment date is required.')
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please provide a valid payment date.'),
  amount: z.coerce
    .number()
    .finite('Payment amount must be a valid number.')
    .positive('Payment amount must be greater than 0.')
    .max(100_000_000),
  paymentType: z.enum(['WAGE', 'SALARY', 'ADVANCE'], {
    message: 'Payment type must be WAGE, SALARY, or ADVANCE.',
  }),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
    message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
  }),
  notes: z.string().trim().max(1000).optional().nullable(),
})

export type CreateWorkerInput = z.infer<typeof createWorkerSchema>
export type UpdateWorkerInput = z.infer<typeof updateWorkerSchema>
export type RecordWorkerPaymentInput = z.infer<typeof recordWorkerPaymentSchema>
