import { z } from 'zod'

export const contactTypeEnum = z.enum(['FARMER', 'BROKER', 'TRADER', 'CUSTOMER', 'BOTH', 'EXTERNAL_MILL'])

export const contactSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters')
    .trim(),
  phone: z
    .string()
    .max(20, 'Phone number must not exceed 20 characters')
    .trim()
    .optional()
    .or(z.literal('')),
  location: z
    .string()
    .max(100, 'Location/village must not exceed 100 characters')
    .trim()
    .optional()
    .or(z.literal('')),
  contactType: contactTypeEnum,
  notes: z
    .string()
    .max(500, 'Notes must not exceed 500 characters')
    .trim()
    .optional()
    .or(z.literal('')),
})

export type CreateContactInput = z.infer<typeof contactSchema>
export type ContactType = z.infer<typeof contactTypeEnum>
export type UpdateContactInput = Partial<CreateContactInput> & { id: string }

export interface Contact {
  id: string
  tenantId?: string | null
  name: string
  phone: string | null
  location: string | null
  contactType: ContactType
  notes: string | null
  promisedPaymentDate?: Date | null
  nextFollowUpDate?: Date | null
  shareToken?: string | null
  shareTokenCreatedAt?: Date | null
  createdAt: Date
  updatedAt: Date
}
