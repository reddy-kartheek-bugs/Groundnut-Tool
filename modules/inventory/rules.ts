import { z } from 'zod'

export {
  DEFAULT_REFERENCE_BAG_WEIGHT_KG,
  calculateEquivalentBags,
} from '../procurement/rules'

// Standard settlement reference bag weights
export const RAW_REFERENCE_BAG_WEIGHT_KG = 43
export const PROCESSED_REFERENCE_BAG_WEIGHT_KG = 50

export const createStorageLocationSchema = z.object({
  name: z.string().min(1, 'Storage location name is required').max(100),
  description: z.string().optional(),
})

export type CreateStorageLocationInput = z.infer<typeof createStorageLocationSchema>
