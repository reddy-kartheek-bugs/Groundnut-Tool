import { z } from 'zod'

export const DEFAULT_REFERENCE_BAG_WEIGHT_KG = 43
export const DEFAULT_PROCESSED_REFERENCE_BAG_WEIGHT_KG = 50

export type SourceType = 'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER'
export type StockState = 'RAW' | 'PROCESSED'
export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID'
export type PaymentMethod = 'CASH' | 'UPI' | 'BANK_TRANSFER'

export function getDefaultReferenceBagWeightKg(stockState: StockState = 'RAW'): number {
  return stockState === 'PROCESSED'
    ? DEFAULT_PROCESSED_REFERENCE_BAG_WEIGHT_KG
    : DEFAULT_REFERENCE_BAG_WEIGHT_KG
}

export function calculateEquivalentBags(
  totalWeightKg: number,
  referenceBagWeightKg: number = DEFAULT_REFERENCE_BAG_WEIGHT_KG
): number {
  if (!totalWeightKg || totalWeightKg <= 0 || !referenceBagWeightKg || referenceBagWeightKg <= 0) {
    return 0
  }
  // Fixed precision calculation to 4 decimal places
  const bags = totalWeightKg / referenceBagWeightKg
  return Math.round(bags * 10000) / 10000
}

export function calculateTotalAmount(equivalentBags: number, ratePerBag: number): number {
  if (!equivalentBags || equivalentBags <= 0 || !ratePerBag || ratePerBag <= 0) {
    return 0
  }
  // Fixed precision money calculation to 2 decimal places
  const amount = equivalentBags * ratePerBag
  return Math.round(amount * 100) / 100
}

export function calculateAmountDue(totalAmount: number, amountPaid: number): number {
  const due = Math.max(0, (totalAmount || 0) - (amountPaid || 0))
  return Math.round(due * 100) / 100
}

export const createPurchaseSchema = z
  .object({
    supplierId: z.string().min(1, 'Please select a supplier'),
    sourceType: z.enum(['DIRECT_FARMER', 'BROKER', 'OTHER_TRADER']),
    brokerId: z.string().optional().nullable(),
    purchaseDate: z.string().min(1, 'Purchase date is required'),
    variety: z.string().min(1, 'Groundnut variety is required'),
    stockState: z.enum(['RAW', 'PROCESSED']).default('RAW'),
    quality: z.string().optional().nullable(),
    sizeGrade: z.string().optional().nullable(),
    storageLocationId: z.string().optional().nullable(),
    totalWeightKg: z.coerce.number().gt(0, 'Total weight must be greater than 0 kg'),
    referenceBagWeightKg: z.coerce
      .number()
      .gt(0, 'Reference bag weight must be greater than 0 kg')
      .default(DEFAULT_REFERENCE_BAG_WEIGHT_KG),
    ratePerBag: z.coerce.number().gt(0, 'Rate per bag must be greater than 0'),
    initialPayment: z.coerce.number().min(0, 'Initial payment cannot be negative').optional().default(0),
    initialPaymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']).optional().nullable(),
    notes: z.string().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.sourceType === 'BROKER' && (!data.brokerId || data.brokerId.trim() === '')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['brokerId'],
        message: 'Broker must be selected when source is BROKER',
      })
    }
    if (data.initialPayment && data.initialPayment > 0 && !data.initialPaymentMethod) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['initialPaymentMethod'],
        message: 'Payment method is required for initial payment',
      })
    }
  })

export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>

export const recordPurchasePaymentSchema = z.object({
  purchaseId: z.string().min(1, 'Purchase ID is required'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  amount: z.coerce.number().gt(0, 'Payment amount must be greater than ₹0'),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']),
  notes: z.string().optional().nullable(),
})

export type RecordPurchasePaymentInput = z.infer<typeof recordPurchasePaymentSchema>
