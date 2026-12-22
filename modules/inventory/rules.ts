import { z } from 'zod'

export {
  DEFAULT_REFERENCE_BAG_WEIGHT_KG,
  calculateEquivalentBags,
} from '../procurement/rules'

// Standard settlement reference bag weights
export const RAW_REFERENCE_BAG_WEIGHT_KG = 43
export const PROCESSED_REFERENCE_BAG_WEIGHT_KG = 50

export const createStorageLocationSchema = z.object({
  name: z.string().trim().min(1, 'Storage location name is required').max(100),
  description: z.string().trim().max(500).optional(),
})

export type CreateStorageLocationInput = z.infer<typeof createStorageLocationSchema>

export const recordStockMovementSchema = z.object({
  stockId: z.string().trim().min(1, 'Stock is required'),
  destinationLocationId: z.string().trim().min(1, 'Destination location is required'),
  quantityKg: z.coerce
    .number()
    .finite('Transfer quantity must be a valid number')
    .positive('Transfer quantity must be greater than 0')
    .max(10_000_000),
  reason: z.string().trim().max(1000).optional(),
})

export type RecordStockMovementInput = z.infer<typeof recordStockMovementSchema>

export const adjustStockSchema = z.object({
  stockId: z.string().trim().min(1, 'Stock is required'),
  adjustmentType: z.enum(['INCREASE', 'DECREASE']),
  quantityKg: z.coerce
    .number()
    .finite('Adjustment quantity must be a valid number')
    .positive('Adjustment quantity must be greater than 0')
    .max(10_000_000),
  reason: z.string().trim().min(3, 'Audit reason is mandatory for stock adjustment').max(1000),
})

export type AdjustStockInput = z.infer<typeof adjustStockSchema>

export const marketPriceSchema = z
  .object({
    variety: z.string().trim().min(1, 'Variety is required').max(100),
    quality: z.string().max(100).optional().nullable().transform((val) => (val?.trim() ? val.trim() : null)),
    sizeGrade: z.string().max(100).optional().nullable().transform((val) => (val?.trim() ? val.trim() : null)),
    stockState: z.enum(['RAW', 'PROCESSED', 'HUSK']),
    minPricePerBag: z.coerce
      .number()
      .finite('Min price must be a valid number')
      .positive('Min price must be greater than 0')
      .max(10_000_000),
    maxPricePerBag: z.coerce
      .number()
      .finite('Max price must be a valid number')
      .positive('Max price must be greater than 0')
      .max(10_000_000),
    effectiveDate: z
      .string()
      .trim()
      .min(1, 'Effective date is required')
      .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please enter a valid effective date'),
    notes: z.string().max(1000).optional().nullable().transform((val) => (val?.trim() ? val.trim() : null)),
  })
  .refine((data) => data.minPricePerBag <= data.maxPricePerBag, {
    message: 'Maximum price per bag cannot be less than minimum price per bag.',
    path: ['maxPricePerBag'],
  })

export type MarketPriceInput = z.infer<typeof marketPriceSchema>

export const updateMarketPriceSchema = marketPriceSchema.and(
  z.object({
    id: z.string().trim().min(1, 'Price record ID is required'),
  })
)

export type UpdateMarketPriceInput = z.infer<typeof updateMarketPriceSchema>

