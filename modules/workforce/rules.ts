import { z } from 'zod'

const optionalPositiveNumber = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null
  const num = Number(val)
  return isNaN(num) ? val : num
}, z.number().positive('Must be greater than 0.').nullable().optional())

export const createWorkerSchema = z.object({
  name: z.string().trim().min(1, 'Worker name is required.'),
  phone: z.string().trim().optional().nullable(),
  workerType: z.enum(['DAILY', 'MONTHLY'], {
    message: 'Worker type must be DAILY or MONTHLY.',
  }),
  dailyWage: optionalPositiveNumber,
  monthlySalary: optionalPositiveNumber,
  notes: z.string().trim().optional().nullable(),
})

export const updateWorkerSchema = z.object({
  id: z.string().min(1, 'Worker ID is required.'),
  name: z.string().trim().min(1, 'Worker name is required.'),
  phone: z.string().trim().optional().nullable(),
  workerType: z.enum(['DAILY', 'MONTHLY']),
  dailyWage: optionalPositiveNumber,
  monthlySalary: optionalPositiveNumber,
  active: z.coerce.boolean(),
  notes: z.string().trim().optional().nullable(),
})

export const recordWorkerPaymentSchema = z.object({
  workerId: z.string().min(1, 'Worker is required.'),
  paymentDate: z.string().min(1, 'Payment date is required.'),
  amount: z.coerce.number().positive('Payment amount must be greater than 0.'),
  paymentType: z.enum(['WAGE', 'SALARY', 'ADVANCE'], {
    message: 'Payment type must be WAGE, SALARY, or ADVANCE.',
  }),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER'], {
    message: 'Payment method must be CASH, UPI, or BANK_TRANSFER.',
  }),
  notes: z.string().trim().optional().nullable(),
})

export type CreateWorkerInput = z.infer<typeof createWorkerSchema>
export type UpdateWorkerInput = z.infer<typeof updateWorkerSchema>
export type RecordWorkerPaymentInput = z.infer<typeof recordWorkerPaymentSchema>
