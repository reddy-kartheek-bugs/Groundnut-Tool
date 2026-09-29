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

export const recordStockMovementSchema = z.object({
  stockId: z.string().min(1, 'Stock is required'),
  destinationLocationId: z.string().min(1, 'Destination location is required'),
  quantityKg: z.coerce.number().positive('Transfer quantity must be greater than 0'),
  reason: z.string().optional(),
})

export type RecordStockMovementInput = z.infer<typeof recordStockMovementSchema>

export const adjustStockSchema = z.object({
  stockId: z.string().min(1, 'Stock is required'),
  adjustmentType: z.enum(['INCREASE', 'DECREASE']),
  quantityKg: z.coerce.number().positive('Adjustment quantity must be greater than 0'),
  reason: z.string().min(3, 'Audit reason is mandatory for stock adjustment'),
})

export type AdjustStockInput = z.infer<typeof adjustStockSchema>

export const marketPriceSchema = z
  .object({
    variety: z.string().min(1, 'Variety is required').max(100),
    quality: z.string().optional().nullable().transform((val) => (val?.trim() ? val.trim() : null)),
    sizeGrade: z.string().optional().nullable().transform((val) => (val?.trim() ? val.trim() : null)),
    stockState: z.enum(['RAW', 'PROCESSED', 'HUSK']),
    minPricePerBag: z.coerce.number().positive('Min price must be greater than 0'),
    maxPricePerBag: z.coerce.number().positive('Max price must be greater than 0'),
    effectiveDate: z.string().min(1, 'Effective date is required'),
    notes: z.string().optional().nullable().transform((val) => (val?.trim() ? val.trim() : null)),
  })
  .refine((data) => data.minPricePerBag <= data.maxPricePerBag, {
    message: 'Maximum price per bag cannot be less than minimum price per bag.',
    path: ['maxPricePerBag'],
  })

export type MarketPriceInput = z.infer<typeof marketPriceSchema>

export const updateMarketPriceSchema = marketPriceSchema.and(
  z.object({
    id: z.string().min(1, 'Price record ID is required'),
  })
)

export type UpdateMarketPriceInput = z.infer<typeof updateMarketPriceSchema>

