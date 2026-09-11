import { z } from 'zod'

export const createWorkerSchema = z
  .object({
    name: z.string().trim().min(1, 'Worker name is required.'),
    phone: z.string().trim().optional().nullable(),
    workerType: z.enum(['DAILY', 'MONTHLY'], {
      message: 'Worker type must be DAILY or MONTHLY.',
    }),
    dailyWage: z.coerce.number().positive('Daily wage must be greater than 0.').optional().nullable(),
    monthlySalary: z.coerce.number().positive('Monthly salary must be greater than 0.').optional().nullable(),
    notes: z.string().trim().optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.workerType === 'DAILY' && data.dailyWage !== null && data.dailyWage !== undefined) {
        return data.dailyWage > 0
      }
      return true
    },
    {
      message: 'Please enter a valid daily wage for daily workers.',
      path: ['dailyWage'],
    }
  )
  .refine(
    (data) => {
      if (data.workerType === 'MONTHLY' && (data.monthlySalary === null || data.monthlySalary === undefined)) {
        return false
      }
      return true
    },
    {
      message: 'Monthly salary is required for monthly workers.',
      path: ['monthlySalary'],
    }
  )

export const updateWorkerSchema = z.object({
  id: z.string().min(1, 'Worker ID is required.'),
  name: z.string().trim().min(1, 'Worker name is required.'),
  phone: z.string().trim().optional().nullable(),
  workerType: z.enum(['DAILY', 'MONTHLY']),
  dailyWage: z.coerce.number().positive().optional().nullable(),
  monthlySalary: z.coerce.number().positive().optional().nullable(),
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
