import { z } from 'zod'

export const TASK_TYPES = [
  'COLLECT_PAYMENT',
  'PAY_SUPPLIER',
  'DELIVERY',
  'PROCUREMENT',
  'PROCESSING',
  'OTHER',
] as const

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const

export const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE', 'OVERDUE'] as const

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task title is required.')
    .max(200, 'Title cannot exceed 200 characters.'),
  dueDate: z
    .string()
    .trim()
    .min(1, 'Due date is required.')
    .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please provide a valid due date.'),
  taskType: z.enum(TASK_TYPES, {
    message: 'Please select a valid task type.',
  }).default('OTHER'),
  priority: z.enum(TASK_PRIORITIES, {
    message: 'Priority must be LOW, MEDIUM, or HIGH.',
  }).default('MEDIUM'),
  description: z.string().trim().max(1000).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  relatedContactId: z.string().trim().optional().nullable(),
  relatedPurchaseId: z.string().trim().optional().nullable(),
  relatedSaleId: z.string().trim().optional().nullable(),
  relatedExpenseId: z.string().trim().optional().nullable(),
})

export const updateTaskSchema = createTaskSchema.extend({
  status: z.enum(TASK_STATUSES, {
    message: 'Status must be PENDING, IN_PROGRESS, DONE, or OVERDUE.',
  }).default('PENDING'),
})

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>
