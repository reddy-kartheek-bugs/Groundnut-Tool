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

export function calculateKernelPercentage(
  sampleWeightGrams: number,
  kernelWeightGrams: number
): number | null {
  if (!sampleWeightGrams || sampleWeightGrams <= 0 || !kernelWeightGrams || kernelWeightGrams <= 0) {
    return null
  }
  if (kernelWeightGrams > sampleWeightGrams) {
    return null
  }
  const pct = (kernelWeightGrams / sampleWeightGrams) * 100
  return Math.round(pct * 100) / 100
}

export const physicalBagItemSchema = z.object({
  bagNumber: z.coerce.number().int().positive('Bag number must be positive'),
  weightKg: z.coerce.number().positive('Bag weight must be greater than 0 kg'),
  notes: z.string().optional().nullable(),
})

export type PhysicalBagItemInput = z.infer<typeof physicalBagItemSchema>

export const createPurchaseSchema = z
  .object({
    supplierId: z.string().min(1, 'Please select a supplier'),
    sourceType: z.enum(['DIRECT_FARMER', 'BROKER', 'OTHER_TRADER']),
    brokerId: z.string().optional().nullable(),
    village: z.string().optional().nullable(),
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
    sampleTested: z.coerce.boolean().optional().default(false),
    sampleWeightGrams: z.coerce.number().min(0, 'Sample weight cannot be negative').optional().nullable(),
    kernelWeightGrams: z.coerce.number().min(0, 'Kernel weight cannot be negative').optional().nullable(),
    procurementTripId: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
    physicalBags: z.array(physicalBagItemSchema).optional().nullable(),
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
    if (data.sampleTested) {
      if (!data.sampleWeightGrams || data.sampleWeightGrams <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['sampleWeightGrams'],
          message: 'Sample weight must be greater than 0 grams (e.g. 100g)',
        })
      }
      if (!data.kernelWeightGrams || data.kernelWeightGrams <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['kernelWeightGrams'],
          message: 'Kernel weight must be greater than 0 grams',
        })
      }
      if (
        data.sampleWeightGrams &&
        data.kernelWeightGrams &&
        data.kernelWeightGrams > data.sampleWeightGrams
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['kernelWeightGrams'],
          message: 'Kernel weight cannot exceed sample weight',
        })
      }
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

export const createProcurementTripSchema = z.object({
  tripDate: z.string().min(1, 'Trip date is required'),
  village: z.string().min(1, 'Village / Location is required'),
  vehicle: z.string().optional().nullable(),
  driver: z.string().optional().nullable(),
  fuelIncluded: z.boolean().default(false),
  driverIncluded: z.boolean().default(false),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED']).default('COMPLETED'),
  notes: z.string().optional().nullable(),
})

export type CreateProcurementTripInput = z.infer<typeof createProcurementTripSchema>

export const updateProcurementTripSchema = z.object({
  tripId: z.string().min(1, 'Trip ID is required'),
  tripDate: z.string().min(1, 'Trip date is required'),
  village: z.string().min(1, 'Village / Location is required'),
  vehicle: z.string().optional().nullable(),
  driver: z.string().optional().nullable(),
  fuelIncluded: z.boolean().default(false),
  driverIncluded: z.boolean().default(false),
  status: z.enum(['PLANNED', 'IN_PROGRESS', 'COMPLETED']).default('COMPLETED'),
  notes: z.string().optional().nullable(),
})

export type UpdateProcurementTripInput = z.infer<typeof updateProcurementTripSchema>

export const settleTripHamaliSchema = z.object({
  tripId: z.string().min(1, 'Trip ID is required'),
  expenseId: z.string().optional().nullable(),
  amount: z.coerce.number().min(0).optional().nullable(),
  paymentMethod: z.enum(['CASH', 'UPI', 'BANK_TRANSFER']).default('CASH'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
})

export type SettleTripHamaliInput = z.infer<typeof settleTripHamaliSchema>

export interface BagWiseTotals {
  physicalBagCount: number
  totalActualKg: number
  avgBagWeightKg: number
  standardBagEquivalent: number
}

export function calculateBagWiseTotals(
  bags: Array<{ weightKg: number }>,
  referenceBagWeightKg: number = DEFAULT_REFERENCE_BAG_WEIGHT_KG
): BagWiseTotals {
  const count = bags.length
  if (count === 0) {
    return {
      physicalBagCount: 0,
      totalActualKg: 0,
      avgBagWeightKg: 0,
      standardBagEquivalent: 0,
    }
  }

  const totalKg = bags.reduce((acc, b) => acc + (Number(b.weightKg) || 0), 0)
  const roundedTotalKg = Math.round(totalKg * 1000) / 1000
  const avg = count > 0 ? Math.round((roundedTotalKg / count) * 1000) / 1000 : 0
  const refWeight = referenceBagWeightKg > 0 ? referenceBagWeightKg : DEFAULT_REFERENCE_BAG_WEIGHT_KG
  const eqBags = Math.round((roundedTotalKg / refWeight) * 10000) / 10000

  return {
    physicalBagCount: count,
    totalActualKg: roundedTotalKg,
    avgBagWeightKg: avg,
    standardBagEquivalent: eqBags,
  }
}

export const updatePurchaseBagsSchema = z.object({
  purchaseId: z.string().min(1, 'Purchase ID is required'),
  bags: z.array(physicalBagItemSchema).min(1, 'At least one physical bag is required'),
})

export type UpdatePurchaseBagsInput = z.infer<typeof updatePurchaseBagsSchema>

