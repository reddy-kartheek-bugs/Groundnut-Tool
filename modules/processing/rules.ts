import { z } from 'zod'

export const createProcessingRunSchema = z
  .object({
    sourceStockId: z.string().min(1, 'Please select source raw stock'),
    inputQuantityKg: z.coerce.number().positive('Input weight must be greater than 0'),
    millType: z.enum(['OWN_MILL', 'MONTHLY_RENTED_MILL', 'EXTERNAL_MILL']),
    externalMillContactId: z.string().optional(),
    externalMillName: z.string().optional(),
    processingRatePerBag: z.coerce.number().min(0).optional(),
    processingDate: z.string().min(1, 'Processing date is required'),
    status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED']).default('PLANNED'),
    notes: z.string().optional(),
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
  processingId: z.string().min(1, 'Processing ID is required'),
  outputType: z.enum(['KERNEL', 'HUSK']).default('KERNEL'),
  quality: z.string().min(1, 'Quality description is required'),
  sizeGrade: z.string().min(1, 'Size grade is required'),
  quantityKg: z.coerce.number().positive('Output quantity must be greater than 0'),
  storageLocationId: z.string().min(1, 'Storage location is required'),
})

export type AddProcessingOutputInput = z.infer<typeof addProcessingOutputSchema>

export function calculateProcessingCost(
  inputEquivalentBags: number,
  ratePerBag?: number | null
): number | null {
  if (!ratePerBag || ratePerBag <= 0) return null
  return Math.round(inputEquivalentBags * ratePerBag * 100) / 100
}
