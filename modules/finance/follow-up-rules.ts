import { z } from 'zod'

export type DueDateStatus = 'OVERDUE' | 'DUE_TODAY' | 'DUE_SOON' | 'UPCOMING' | 'NO_DUE_DATE'

export type FollowUpStatus = 'OVERDUE' | 'TODAY' | 'UPCOMING' | 'NONE'

/**
 * Default number of days considered "Due Soon".
 * A payment promised within the next 3 days (after today) is categorized as DUE_SOON.
 */
export const DEFAULT_DUE_SOON_DAYS = 3

/**
 * Calculates factual due date status based on the provided due date.
 * Does not invent a due date if null or undefined.
 */
export function calculateDueDateStatus(
  dueDate: Date | string | null | undefined,
  dueSoonDays: number = DEFAULT_DUE_SOON_DAYS,
  referenceDate: Date = new Date()
): DueDateStatus {
  if (!dueDate) return 'NO_DUE_DATE'

  const due = new Date(dueDate)
  if (isNaN(due.getTime())) return 'NO_DUE_DATE'

  const startOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  )
  const endOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  )
  const endOfSoon = new Date(
    startOfToday.getTime() + (dueSoonDays + 1) * 24 * 60 * 60 * 1000 - 1
  )

  if (due < startOfToday) {
    return 'OVERDUE'
  }
  if (due >= startOfToday && due <= endOfToday) {
    return 'DUE_TODAY'
  }
  if (due > endOfToday && due <= endOfSoon) {
    return 'DUE_SOON'
  }
  return 'UPCOMING'
}

/**
 * Calculates factual follow-up date status.
 */
export function calculateFollowUpStatus(
  followUpDate: Date | string | null | undefined,
  referenceDate: Date = new Date()
): FollowUpStatus {
  if (!followUpDate) return 'NONE'

  const target = new Date(followUpDate)
  if (isNaN(target.getTime())) return 'NONE'

  const startOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  )
  const endOfToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    23,
    59,
    59,
    999
  )

  if (target < startOfToday) {
    return 'OVERDUE'
  }
  if (target >= startOfToday && target <= endOfToday) {
    return 'TODAY'
  }
  return 'UPCOMING'
}

const optionalValidDateString = z
  .string()
  .nullable()
  .optional()
  .refine(
    (val) => !val || val.trim() === '' || !Number.isNaN(new Date(val).getTime()),
    'Please provide a valid date.'
  )

export const updatePromisedDateSchema = z.object({
  targetType: z.enum(['CONTACT', 'SALE', 'PURCHASE', 'EXPENSE'], {
    message: 'Invalid target type.',
  }),
  targetId: z.string().trim().min(1, 'Target ID is required.'),
  promisedPaymentDate: optionalValidDateString,
  notes: z.string().trim().max(1000).nullable().optional(),
})

export type UpdatePromisedDateInput = z.infer<typeof updatePromisedDateSchema>

export const updateFollowUpDateSchema = z.object({
  targetType: z.enum(['CONTACT', 'SALE', 'PURCHASE', 'EXPENSE'], {
    message: 'Invalid target type.',
  }),
  targetId: z.string().trim().min(1, 'Target ID is required.'),
  nextFollowUpDate: optionalValidDateString,
  notes: z.string().trim().max(1000).nullable().optional(),
})

export type UpdateFollowUpDateInput = z.infer<typeof updateFollowUpDateSchema>

export const createFollowUpTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required.').max(250),
  dueDate: z
    .string()
    .trim()
    .min(1, 'Follow-up date is required.')
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please provide a valid follow-up date.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  taskType: z.enum(['COLLECT_PAYMENT', 'PAY_SUPPLIER', 'OTHER']).default('COLLECT_PAYMENT'),
  relatedContactId: z.string().trim().nullable().optional(),
  relatedSaleId: z.string().trim().nullable().optional(),
  relatedPurchaseId: z.string().trim().nullable().optional(),
  relatedExpenseId: z.string().trim().nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
})

export type CreateFollowUpTaskInput = z.infer<typeof createFollowUpTaskSchema>
