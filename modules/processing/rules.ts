import { z } from 'zod'

export const createProcessingRunSchema = z
  .object({
    sourceStockId: z.string().trim().min(1, 'Please select source raw stock'),
    inputQuantityKg: z.coerce
      .number()
      .finite('Input weight must be a valid number')
      .positive('Input weight must be greater than 0')
      .max(10_000_000, 'Input weight exceeds maximum limit'),
    millType: z.enum(['OWN_MILL', 'MONTHLY_RENTED_MILL', 'EXTERNAL_MILL']),
    externalMillContactId: z.string().trim().optional(),
    externalMillName: z.string().trim().max(150).optional(),
    processingRatePerBag: z.coerce
      .number()
      .finite('Processing rate must be a valid number')
      .min(0, 'Processing rate cannot be negative')
      .max(1_000_000)
      .optional(),
    processingDate: z
      .string()
      .trim()
      .min(1, 'Processing date is required')
      .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please enter a valid processing date'),
    status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED']).default('PLANNED'),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) => {
      if (data.millType === 'EXTERNAL_MILL') {
        return (
          (!!data.externalMillContactId && data.externalMillContactId.trim().length > 0) ||
          (!!data.externalMillName && data.externalMillName.trim().length > 0)
        )
      }
      return true
    },
    {
      message: 'Please select an external mill contact or specify mill name',
      path: ['externalMillContactId'],
    }
  )

export type CreateProcessingRunInput = z.infer<typeof createProcessingRunSchema>

export const addProcessingOutputSchema = z.object({
  processingId: z.string().trim().min(1, 'Processing ID is required'),
  outputType: z.enum(['KERNEL', 'HUSK']).default('KERNEL'),
  quality: z.string().trim().min(1, 'Quality description is required').max(100),
  sizeGrade: z.string().trim().min(1, 'Size grade is required').max(100),
  quantityKg: z.coerce
    .number()
    .finite('Output quantity must be a valid number')
    .positive('Output quantity must be greater than 0')
    .max(10_000_000, 'Output quantity exceeds maximum limit'),
  storageLocationId: z.string().trim().min(1, 'Storage location is required'),
})

export type AddProcessingOutputInput = z.infer<typeof addProcessingOutputSchema>

export function calculateProcessingCost(
  inputEquivalentBags: number,
  ratePerBag?: number | null
): number | null {
  if (!ratePerBag || ratePerBag <= 0) return null
  return Math.round(inputEquivalentBags * ratePerBag * 100) / 100
}
