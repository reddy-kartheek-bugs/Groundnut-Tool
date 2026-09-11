import { z } from 'zod'

export {
  DEFAULT_REFERENCE_BAG_WEIGHT_KG,
  calculateEquivalentBags,
} from '../procurement/rules'

export const createStorageLocationSchema = z.object({
  name: z.string().min(1, 'Storage location name is required').max(100),
  description: z.string().optional(),
})

export type CreateStorageLocationInput = z.infer<typeof createStorageLocationSchema>
