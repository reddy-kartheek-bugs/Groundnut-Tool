import { z } from 'zod'

export const DEFAULT_REFERENCE_BAG_WEIGHT_KG = 43

export function calculateEquivalentBags(
  weightKg: number,
  referenceBagWeightKg: number = DEFAULT_REFERENCE_BAG_WEIGHT_KG
): number {
  if (weightKg <= 0 || referenceBagWeightKg <= 0) return 0
  const bags = weightKg / referenceBagWeightKg
  return Math.round(bags * 10000) / 10000
}

export const createStorageLocationSchema = z.object({
  name: z.string().min(1, 'Storage location name is required').max(100),
  description: z.string().optional(),
})

export type CreateStorageLocationInput = z.infer<typeof createStorageLocationSchema>
