import { z } from 'zod'

export const createUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  email: z
    .string()
    .email('Please enter a valid email address')
    .trim()
    .toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
  role: z.enum(['ADMIN', 'DATA_ENTRY'], {
    message: 'Invalid role. Must be ADMIN or DATA_ENTRY',
  }),
  isActive: z.boolean().default(true),
})

export type CreateUserInput = z.infer<typeof createUserSchema>

export const updateUserSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  role: z.enum(['ADMIN', 'DATA_ENTRY'], {
    message: 'Invalid role. Must be ADMIN or DATA_ENTRY',
  }),
  isActive: z.boolean().default(true),
})

export type UpdateUserInput = z.infer<typeof updateUserSchema>

export const resetPasswordSchema = z.object({
  id: z.string().min(1, 'User ID is required'),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .max(100),
})

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
