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

export const saleItemSchema = z.object({
  storageLocationId: z.string().min(1, 'Storage location is required'),
  stockId: z.string().optional().nullable(),
  stockState: z.enum(['RAW', 'PROCESSED', 'HUSK']).default('PROCESSED'),
  variety: z.string().min(1, 'Variety is required'),
  quality: z.string().min(1, 'Quality is required'),
  sizeGrade: z.string().default('Standard'),
  quantityKg: z.coerce.number().positive('Quantity must be greater than 0'),
  referenceBagWeightKg: z.coerce.number().positive().optional().nullable(),
  ratePerBag: z.coerce.number().positive('Rate per bag must be greater than 0'),
})

export type SaleItemInput = z.infer<typeof saleItemSchema>

export const createSaleSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  saleDate: z.string().min(1, 'Sale date is required'),
  items: z.array(saleItemSchema).min(1, 'At least one sale item is required'),
  initialPayment: z.coerce.number().min(0).default(0),
  initialPaymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']).optional().nullable(),
  notes: z.string().optional(),
})

export type CreateSaleInput = z.infer<typeof createSaleSchema>

export const recordSalePaymentSchema = z.object({
  saleId: z.string().min(1, 'Sale ID is required'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']),
  notes: z.string().optional(),
})

export type RecordSalePaymentInput = z.infer<typeof recordSalePaymentSchema>
