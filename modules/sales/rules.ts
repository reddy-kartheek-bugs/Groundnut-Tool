import { z } from 'zod'
import { PROCESSED_REFERENCE_BAG_WEIGHT_KG } from '../inventory/rules'

export { PROCESSED_REFERENCE_BAG_WEIGHT_KG }

export const DEFAULT_SALE_REFERENCE_BAG_WEIGHT_KG = PROCESSED_REFERENCE_BAG_WEIGHT_KG // 50 kg

export function calculateEquivalentBags(
  weightKg: number,
  refBagWeight: number = DEFAULT_SALE_REFERENCE_BAG_WEIGHT_KG
): number {
  if (!refBagWeight || refBagWeight <= 0) return 0
  return Math.round((weightKg / refBagWeight) * 10000) / 10000
}

export function calculateSaleItemAmount(bags: number, ratePerBag: number): number {
  return Math.round(bags * ratePerBag * 100) / 100
}

export function calculateSaleTotal(items: Array<{ amount: number }>): number {
  const sum = items.reduce((acc, item) => acc + Number(item.amount || 0), 0)
  return Math.round(sum * 100) / 100
}

const validDateString = z
  .string()
  .trim()
  .min(1, 'Date is required')
  .refine((val) => !Number.isNaN(new Date(val).getTime()), 'Please provide a valid date')

export const saleItemSchema = z.object({
  storageLocationId: z.string().trim().min(1, 'Storage location is required'),
  stockId: z.string().trim().optional().nullable(),
  stockState: z.enum(['RAW', 'PROCESSED', 'HUSK']).default('PROCESSED'),
  variety: z.string().trim().min(1, 'Variety is required').max(100),
  quality: z.string().trim().min(1, 'Quality is required').max(100),
  sizeGrade: z.string().trim().max(100).default('Standard'),
  quantityKg: z.coerce
    .number()
    .finite('Quantity must be a valid number')
    .positive('Quantity must be greater than 0')
    .max(10_000_000),
  referenceBagWeightKg: z.coerce
    .number()
    .finite('Reference bag weight must be a valid number')
    .positive('Reference bag weight must be greater than 0')
    .max(500)
    .optional()
    .nullable(),
  ratePerBag: z.coerce
    .number()
    .finite('Rate per bag must be a valid number')
    .positive('Rate per bag must be greater than 0')
    .max(10_000_000),
})

export type SaleItemInput = z.infer<typeof saleItemSchema>

export const createSaleSchema = z.object({
  customerId: z.string().trim().min(1, 'Customer is required'),
  saleDate: validDateString,
  items: z.array(saleItemSchema).min(1, 'At least one sale item is required').max(200),
  initialPayment: z.coerce
    .number()
    .finite('Initial payment must be a valid number')
    .min(0, 'Initial payment cannot be negative')
    .max(100_000_000)
    .default(0),
  initialPaymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']).optional().nullable(),
  notes: z.string().trim().max(1000).optional(),
})

export type CreateSaleInput = z.infer<typeof createSaleSchema>

export const recordSalePaymentSchema = z.object({
  saleId: z.string().trim().min(1, 'Sale ID is required'),
  paymentDate: validDateString,
  amount: z.coerce
    .number()
    .finite('Payment amount must be a valid number')
    .positive('Payment amount must be greater than 0')
    .max(100_000_000),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']),
  notes: z.string().trim().max(1000).optional(),
})

export type RecordSalePaymentInput = z.infer<typeof recordSalePaymentSchema>
