'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { assertTenantOwnership, getTenantContext, requireTenantAdmin } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'
import {
  createSaleSchema,
  recordSalePaymentSchema,
  calculateEquivalentBags,
  calculateSaleItemAmount,
  calculateSaleTotal,
} from './rules'
import { getReferenceBagWeights } from '@/modules/settings/queries'
import type { Prisma, StockState } from '@prisma/client'

type StockWithLocation = Prisma.StockGetPayload<{ include: { storageLocation: true } }>

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  saleId?: string
}

class SaleValidationError extends Error {}

function getSafeSaleError(err: unknown, fallback: string): string {
  if (err instanceof SaleValidationError) {
    return err.message
  }
  if (err instanceof Error && err.message.startsWith('Unauthorized:')) {
    return err.message
  }
  return fallback
}

export async function generateSaleNumber(tenantId: string): Promise<string> {
  const count = await db.sale.count({ where: { tenantId } })
  const candidate = `S-${String(count + 1).padStart(5, '0')}`

  const existing = await db.sale.findFirst({
    where: { tenantId, saleNumber: candidate },
  })

  if (existing) {
    return `S-${Date.now().toString().slice(-6)}`
  }

  return candidate
}

export async function createSaleAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  let rawItems: unknown = []
  const itemsJson = formData.get('itemsJson') as string
  if (itemsJson) {
    try {
      const parsed = JSON.parse(itemsJson)
      if (!Array.isArray(parsed)) {
        return { error: 'Sale items must be provided as a list.' }
      }
      rawItems = parsed
    } catch {
      return { error: 'Invalid items format submitted.' }
    }
  }

  const rawData = {
    customerId: (formData.get('customerId') as string) || '',
    saleDate: (formData.get('saleDate') as string) || '',
    items: rawItems,
    initialPayment: formData.get('initialPayment') || 0,
    initialPaymentMethod: (formData.get('initialPaymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER' | null) || null,
    notes: (formData.get('notes') as string) || '',
  }

  const validated = createSaleSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please fill in all required sale information.',
    }
  }

  const data = validated.data

  const refWeights = await getReferenceBagWeights()

  // Calculate items with derived equivalent bags and item amounts based on stock state (raw vs processed)
  const processedItems = data.items.map((item) => {
    let refBagWeight = item.stockState === 'RAW' ? refWeights.rawBagWeightKg : refWeights.processedBagWeightKg
    if (item.referenceBagWeightKg && item.referenceBagWeightKg > 0) {
      refBagWeight = item.referenceBagWeightKg
    }
    const equivalentBags = calculateEquivalentBags(item.quantityKg, refBagWeight)
    const amount = calculateSaleItemAmount(equivalentBags, item.ratePerBag)
    return {
      ...item,
      referenceBagWeightKg: refBagWeight,
      equivalentBags,
      amount,
    }
  })

  const totalAmount = calculateSaleTotal(processedItems)
  const initialPayment = data.initialPayment || 0

  if (initialPayment > totalAmount) {
    return {
      error: `Initial payment (₹${initialPayment.toLocaleString('en-IN')}) cannot exceed total sale amount (₹${totalAmount.toLocaleString('en-IN')}).`,
    }
  }

  if (initialPayment > 0 && !data.initialPaymentMethod) {
    return {
      error: 'Please select a payment method for the initial payment.',
    }
  }

  const amountPaid = initialPayment
  const amountDue = Math.round((totalAmount - amountPaid) * 100) / 100
  let paymentStatus: 'UNPAID' | 'PARTIAL' | 'PAID' = 'UNPAID'
  if (amountDue === 0) {
    paymentStatus = 'PAID'
  } else if (amountPaid > 0) {
    paymentStatus = 'PARTIAL'
  }

  let createdSaleId = ''

  try {
    const saleNumber = await generateSaleNumber(context.tenantId)
    const saleDate = new Date(data.saleDate)

    const customer = await db.contact.findFirst({
      where: { id: data.customerId, tenantId: context.tenantId },
    })

    if (!customer) {
      return { error: 'Selected customer was not found.' }
    }

    // Transactional creation & stock deduction
    await db.$transaction(
      async (tx) => {
        // 1. Verify and deduct stock (raw or processed) for each sale item
      for (const item of processedItems) {
        // Find matching available stock, verifying stockId matches requested room, variety, quality, state
        let stock: StockWithLocation | null = null
        if (item.stockId) {
          stock = await tx.stock.findFirst({
            where: {
              id: item.stockId,
              tenantId: context.tenantId,
              storageLocationId: item.storageLocationId,
              variety: item.variety,
              quality: item.quality,
              status: item.stockState as StockState,
            },
            include: { storageLocation: true },
          })
          if (!stock) {
            throw new SaleValidationError(
              `Selected stock lot does not match ${item.variety} (${item.quality}, ${item.stockState}) in the selected storage room.`
            )
          }
        } else {
          stock = await tx.stock.findFirst({
            where: {
              tenantId: context.tenantId,
              storageLocationId: item.storageLocationId,
              variety: item.variety,
              quality: item.quality,
              status: item.stockState as StockState,
              quantityKg: { gt: 0 },
            },
            orderBy: { createdAt: 'asc' },
            include: { storageLocation: true },
          })
        }

        if (!stock) {
          throw new SaleValidationError(
            `No available ${item.stockState.toLowerCase()} stock found for ${item.variety} (${item.quality}) in the selected storage room.`
          )
        }

        // Lock selected stock row to prevent concurrent equivalentBags overwrites and negative stock
        const lockedStock = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM "stocks"
          WHERE id = ${stock.id} AND tenant_id = ${context.tenantId}
          FOR UPDATE
        `
        if (lockedStock.length === 0) {
          throw new SaleValidationError('Selected stock lot was not found.')
        }

        // Atomic conditional decrement to eliminate concurrency races and prevent negative stock
        const updateResult = await tx.stock.updateMany({
          where: {
            id: stock.id,
            tenantId: context.tenantId,
            quantityKg: { gte: item.quantityKg },
          },
          data: {
            quantityKg: { decrement: item.quantityKg },
          },
        })

        if (updateResult.count === 0) {
          const fresh = await tx.stock.findUnique({ where: { id: stock.id }, select: { quantityKg: true } })
          const avail = Number(fresh?.quantityKg ?? 0)
          throw new SaleValidationError(
            `Not enough ${item.variety} (${item.quality}) stock available in ${stock.storageLocation.name}. Available: ${avail.toLocaleString('en-IN')} kg, Requested: ${item.quantityKg.toLocaleString('en-IN')} kg.`
          )
        }

        // Re-read updated stock row to recalculate equivalentBags from authoritative new quantityKg
        const updatedStock = await tx.stock.findUniqueOrThrow({
          where: { id: stock.id },
        })

        const stockRefWeight = Number(
          updatedStock.referenceBagWeightKg ||
          (updatedStock.status === 'RAW' ? refWeights.rawBagWeightKg : refWeights.processedBagWeightKg)
        )
        const updatedBags = calculateEquivalentBags(
          Number(updatedStock.quantityKg),
          stockRefWeight
        )

        await tx.stock.update({
          where: { id: stock.id },
          data: {
            equivalentBags: updatedBags,
          },
        })

        item.stockId = stock.id
      }

      // 2. Insert Sale record
      const sale = await tx.sale.create({
        data: {
          tenantId: context.tenantId,
          saleNumber,
          customerId: data.customerId,
          saleDate,
          totalAmount,
          amountPaid,
          amountDue,
          paymentStatus,
          notes: data.notes || null,
        },
      })

      createdSaleId = sale.id

      // 3. Insert SaleItem records
      for (const item of processedItems) {
        await assertTenantOwnership(
          context.tenantId,
          { storageLocationId: item.storageLocationId },
          tx
        )

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (tx as any).saleItem.create({
          data: {
            tenantId: context.tenantId,
            saleId: sale.id,
            storageLocationId: item.storageLocationId,
            stockId: item.stockId,
            stockState: item.stockState,
            variety: item.variety,
            quality: item.quality,
            sizeGrade: item.sizeGrade || (item.stockState === 'RAW' ? 'Ungraded' : 'Standard'),
            quantityKg: item.quantityKg,
            equivalentBags: item.equivalentBags,
            referenceBagWeightKg: item.referenceBagWeightKg,
            ratePerBag: item.ratePerBag,
            amount: item.amount,
          },
        })
      }

      // 4. Record Initial Payment if made
      if (initialPayment > 0 && data.initialPaymentMethod) {
        const payment = await tx.salePayment.create({
          data: {
            tenantId: context.tenantId,
            saleId: sale.id,
            paymentDate: saleDate,
            amount: initialPayment,
            paymentMethod: data.initialPaymentMethod,
            notes: 'Initial payment recorded at sale creation',
          },
        })

        await recordAuditLog({
          tenantId: context.tenantId,
          action: 'PAYMENT_CREATED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          entityCode: saleNumber,
          description: `Initial payment of ₹${initialPayment} recorded for sale ${saleNumber} via ${data.initialPaymentMethod}`,
          afterData: {
            saleId: sale.id,
            amount: initialPayment,
            paymentMethod: data.initialPaymentMethod,
            paymentDate: saleDate,
          },
        }, tx)
      }

      // 5. Auto-create follow-up task if balance is due
      if (amountDue > 0) {
        const dueDate = new Date(saleDate)
        dueDate.setDate(dueDate.getDate() + 7) // 7 days standard credit follow-up

        await tx.task.create({
          data: {
            tenantId: context.tenantId,
            title: `Collect balance ₹${amountDue.toLocaleString('en-IN')} from ${customer.name}`,
            description: `Payment follow-up for Sale ${saleNumber}. Outstanding balance: ₹${amountDue.toLocaleString('en-IN')}`,
            taskType: 'COLLECT_PAYMENT',
            dueDate,
            priority: 'HIGH',
            status: 'PENDING',
            relatedContactId: customer.id,
            relatedSaleId: sale.id,
          },
        })
      }

      // 6. Audit log for Sale creation
      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'CREATE',
        entityType: 'SALE',
        entityId: sale.id,
        entityCode: saleNumber,
        description: `Sale ${saleNumber} created for customer ${customer.name}, Total ₹${totalAmount}`,
        afterData: {
          saleNumber,
          customerName: customer.name,
          totalAmount,
          amountPaid,
          amountDue,
          paymentStatus,
          itemCount: processedItems.length,
        },
      }, tx)
    },
    { maxWait: 10000, timeout: 25000 }
  )
  } catch (err) {
    console.error('Failed to create sale:', err)
    return {
      error: getSafeSaleError(err, 'Failed to record sale. Please try again.'),
    }
  }

  revalidatePath('/sales')
  revalidatePath('/stock')
  revalidatePath('/money')
  revalidatePath('/')
  return { success: true, saleId: createdSaleId }
}

export async function recordSalePaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    saleId: (formData.get('saleId') as string) || '',
    paymentDate: (formData.get('paymentDate') as string) || '',
    amount: formData.get('amount'),
    paymentMethod: formData.get('paymentMethod'),
    notes: (formData.get('notes') as string) || '',
  }

  const validated = recordSalePaymentSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid payment details.',
    }
  }

  const data = validated.data
  const paymentAmount = Math.round(data.amount * 100) / 100

  try {
    await db.$transaction(
      async (tx) => {
        // Lock the Sale row for update to prevent concurrent overpayment races
        const lockedSale = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM "sales"
          WHERE id = ${data.saleId} AND tenant_id = ${context.tenantId}
          FOR UPDATE
        `
        if (lockedSale.length === 0) {
          throw new SaleValidationError('Sale record not found.')
        }

        const sale = await tx.sale.findFirst({
          where: { id: data.saleId, tenantId: context.tenantId },
          include: { customer: true, payments: true },
        })

        if (!sale) {
          throw new SaleValidationError('Sale record not found.')
        }

        const currentDue = Math.round(Number(sale.amountDue) * 100) / 100
        if (currentDue <= 0) {
          throw new SaleValidationError('This sale is already fully paid.')
        }

        if (paymentAmount > currentDue) {
          throw new SaleValidationError(
            `Payment amount (₹${paymentAmount.toLocaleString('en-IN')}) exceeds the outstanding balance (₹${currentDue.toLocaleString('en-IN')}).`
          )
        }

        // 1. Add additive payment record
        await tx.salePayment.create({
          data: {
            tenantId: context.tenantId,
            saleId: data.saleId,
            paymentDate: new Date(data.paymentDate),
            amount: paymentAmount,
            paymentMethod: data.paymentMethod,
            notes: data.notes || null,
          },
        })

        // 2. Recalculate totals directly from database table (strictly additive & self-healing)
        const paymentsSum = await tx.salePayment.aggregate({
          where: { saleId: data.saleId },
          _sum: { amount: true },
        })
        const newTotalPaid = Math.round(Number(paymentsSum._sum.amount || 0) * 100) / 100
        const newAmountDue = Math.max(
          0,
          Math.round((Number(sale.totalAmount) - newTotalPaid) * 100) / 100
        )

        let newStatus: 'UNPAID' | 'PARTIAL' | 'PAID' = 'PARTIAL'
        if (newAmountDue === 0) {
          newStatus = 'PAID'
        }

        // 3. Update Sale
        await tx.sale.update({
          where: { id: data.saleId },
          data: {
            amountPaid: newTotalPaid,
            amountDue: newAmountDue,
            paymentStatus: newStatus,
          },
        })

        // 4. Update or complete linked task
        const linkedTask = await tx.task.findFirst({
          where: {
            tenantId: context.tenantId,
            relatedSaleId: data.saleId,
            taskType: 'COLLECT_PAYMENT',
            status: 'PENDING',
          },
        })

        if (linkedTask) {
          if (newStatus === 'PAID') {
            await tx.task.update({
              where: { id: linkedTask.id },
              data: {
                status: 'DONE',
                notes: `Fully settled with final payment of ₹${paymentAmount.toLocaleString('en-IN')}`,
              },
            })
          } else {
            await tx.task.update({
              where: { id: linkedTask.id },
              data: {
                title: `Collect balance ₹${newAmountDue.toLocaleString('en-IN')} from ${sale.customer.name}`,
                description: `Sale ${sale.saleNumber} remaining balance due: ₹${newAmountDue.toLocaleString('en-IN')}`,
              },
            })
          }
        }

        await recordAuditLog({
          tenantId: context.tenantId,
          action: 'PAYMENT_CREATED',
          entityType: 'PAYMENT',
          entityId: data.saleId,
          entityCode: sale.saleNumber,
          description: `Payment of ₹${paymentAmount} recorded for sale ${sale.saleNumber} (${sale.customer.name}) via ${data.paymentMethod}. New balance: ₹${newAmountDue}`,
          beforeData: {
            amountPaid: Number(sale.amountPaid),
            amountDue: Number(sale.amountDue),
            paymentStatus: sale.paymentStatus,
          },
          afterData: {
            paymentAmount,
            paymentMethod: data.paymentMethod,
            amountPaid: newTotalPaid,
            amountDue: newAmountDue,
            paymentStatus: newStatus,
          },
        }, tx)
      },
      { maxWait: 10000, timeout: 25000 }
    )
  } catch (err) {
    console.error('Failed to record sale payment:', err)
    return {
      error: getSafeSaleError(err, 'Failed to record payment. Please try again.'),
    }
  }

  revalidatePath(`/sales/${data.saleId}`)
  revalidatePath('/sales')
  revalidatePath('/money')
  revalidatePath('/')
  return { success: true }
}

const salesReturnSchema = z.object({
  saleId: z.string().trim().min(1, 'Sale is required'),
  saleItemId: z.string().trim().min(1, 'Sale item is required'),
  destinationLocationId: z.string().trim().min(1, 'Destination storage room is required (Admin chosen)'),
  variety: z.string().trim().min(1, 'Variety is required').max(100),
  quality: z.string().trim().min(1, 'Quality classification is required (Admin chosen)').max(100),
  sizeGrade: z.string().trim().min(1, 'Size grade classification is required (Admin chosen)').max(100),
  quantityKg: z.coerce
    .number()
    .finite('Return quantity must be a valid number')
    .positive('Return quantity must be greater than 0')
    .max(10_000_000),
  reason: z.string().trim().min(3, 'Return reason is required for auditability').max(1000),
})

export async function recordSalesReturnAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await requireTenantAdmin()

  const rawData = {
    saleId: (formData.get('saleId') as string) || '',
    saleItemId: (formData.get('saleItemId') as string) || '',
    destinationLocationId: (formData.get('destinationLocationId') as string) || '',
    variety: (formData.get('variety') as string) || '',
    quality: (formData.get('quality') as string) || '',
    sizeGrade: (formData.get('sizeGrade') as string) || '',
    quantityKg: formData.get('quantityKg'),
    reason: (formData.get('reason') as string) || '',
  }

  const validated = salesReturnSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const data = validated.data

  try {
    const refWeights = await getReferenceBagWeights()

    await db.$transaction(async (tx) => {
      // Lock Sale row so concurrent return submissions serialize cleanly against returned quantities
      const lockedSale = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "sales"
        WHERE id = ${data.saleId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedSale.length === 0) {
        throw new SaleValidationError('Sale not found.')
      }

      const sale = await tx.sale.findFirst({
        where: { id: data.saleId, tenantId: context.tenantId },
        include: { items: true, returns: true },
      })

      if (!sale) {
        throw new SaleValidationError('Sale not found.')
      }

      const saleItem = sale.items.find((it) => it.id === data.saleItemId)
      if (!saleItem) {
        throw new SaleValidationError('Selected sale item was not found.')
      }

      // Check return quantity does not exceed remaining delivered quantity for this item
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const alreadyReturnedKg = ((sale.returns as any[]) || [])
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((r: any) => r.saleItemId === saleItem.id)
        .reduce((sum, r) => sum + Number(r.quantityKg), 0)

      const remainingDeliveredKg = Math.round((Number(saleItem.quantityKg) - alreadyReturnedKg) * 1000) / 1000
      if (data.quantityKg > remainingDeliveredKg) {
        throw new SaleValidationError(
          `Return quantity (${data.quantityKg} kg) cannot exceed remaining delivered quantity (${remainingDeliveredKg} kg).`
        )
      }

      const count = await tx.salesReturn.count({ where: { tenantId: context.tenantId } })
      const returnNumber = `RET-${String(count + 1).padStart(5, '0')}`

      const stockState = (saleItem as unknown as { stockState?: 'RAW' | 'PROCESSED' }).stockState || 'PROCESSED'
      const itemRefWeight = (saleItem as unknown as { referenceBagWeightKg?: unknown }).referenceBagWeightKg
      const refWeight = Number(
        itemRefWeight ||
        (stockState === 'RAW' ? refWeights.rawBagWeightKg : refWeights.processedBagWeightKg)
      )
      const returnedBags = calculateEquivalentBags(data.quantityKg, refWeight)
      const ratePerBag = Number(saleItem.ratePerBag)
      const deductedAmount = calculateSaleItemAmount(returnedBags, ratePerBag)

      // Find or create stock lot in ADMIN-selected storage room
      await assertTenantOwnership(
        context.tenantId,
        { storageLocationId: data.destinationLocationId },
        tx
      )

      const existingStock = await tx.stock.findFirst({
        where: {
          tenantId: context.tenantId,
          storageLocationId: data.destinationLocationId,
          variety: data.variety,
          quality: data.quality,
          sizeGrade: data.sizeGrade,
          status: stockState,
        },
      })

      if (existingStock) {
        await tx.$queryRaw`
          SELECT id FROM "stocks"
          WHERE id = ${existingStock.id} AND tenant_id = ${context.tenantId}
          FOR UPDATE
        `
        await tx.stock.update({
          where: { id: existingStock.id },
          data: {
            quantityKg: { increment: data.quantityKg },
          },
        })
        const refreshedStock = await tx.stock.findUniqueOrThrow({ where: { id: existingStock.id } })
        const stockRef = Number(refreshedStock.referenceBagWeightKg || refWeight)
        await tx.stock.update({
          where: { id: existingStock.id },
          data: {
            equivalentBags: calculateEquivalentBags(Number(refreshedStock.quantityKg), stockRef),
          },
        })
      } else {
        await tx.stock.create({
          data: {
            tenantId: context.tenantId,
            storageLocationId: data.destinationLocationId,
            variety: data.variety,
            quality: data.quality,
            sizeGrade: data.sizeGrade,
            status: stockState,
            quantityKg: data.quantityKg,
            equivalentBags: returnedBags,
            referenceBagWeightKg: refWeight,
            notes: `Returned from sale ${sale.saleNumber}`,
          },
        })
      }

      // Record SalesReturn audit log with rate and deducted financial amount
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const txAny = tx as any
      await txAny.salesReturn.create({
        data: {
          tenantId: context.tenantId,
          returnNumber,
          saleId: sale.id,
          saleItemId: saleItem.id,
          customerId: sale.customerId,
          destinationLocationId: data.destinationLocationId,
          variety: data.variety,
          quality: data.quality,
          sizeGrade: data.sizeGrade,
          status: stockState,
          quantityKg: data.quantityKg,
          equivalentBags: returnedBags,
          ratePerBag,
          deductedAmount,
          reason: data.reason,
          userId: context.userId,
          userName: context.userName || context.userEmail,
        },
      })

      // Deduct returned money from the sale total and floor due balance at ₹0 (excess tracked as customer advance credit per UBR-006)
      const currentTotal = Number(sale.totalAmount)
      const currentPaid = Number(sale.amountPaid)
      const newTotalAmount = Math.max(0, Math.round((currentTotal - deductedAmount) * 100) / 100)
      const newAmountDue = Math.max(0, Math.round((newTotalAmount - currentPaid) * 100) / 100)
      const excessCustomerCredit =
        currentPaid > newTotalAmount ? Math.round((currentPaid - newTotalAmount) * 100) / 100 : 0
      const newPaymentStatus =
        newAmountDue === 0
          ? 'PAID'
          : currentPaid > 0
          ? 'PARTIAL'
          : 'UNPAID'

      await tx.sale.update({
        where: { id: sale.id },
        data: {
          totalAmount: newTotalAmount,
          amountDue: newAmountDue,
          paymentStatus: newPaymentStatus,
        },
      })

      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'STOCK_MOVEMENT',
        entityType: 'STOCK',
        entityId: sale.id,
        entityCode: returnNumber,
        description: `Sales Return ${returnNumber} of ${data.quantityKg} KG (${returnedBags} bags) from sale ${sale.saleNumber}. Value deducted: ₹${deductedAmount}. Reason: ${data.reason}`,
        beforeData: {
          totalAmount: currentTotal,
          amountDue: Number(sale.amountDue),
          paymentStatus: sale.paymentStatus,
        },
        afterData: {
          returnNumber,
          quantityKg: data.quantityKg,
          deductedAmount,
          totalAmount: newTotalAmount,
          amountDue: newAmountDue,
          excessCustomerCredit,
          paymentStatus: newPaymentStatus,
        },
      }, tx)
    })

    revalidatePath(`/sales/${data.saleId}`)
    revalidatePath('/sales')
    revalidatePath('/sales/receivables')
    revalidatePath('/money')
    revalidatePath('/')
    revalidatePath('/stock')
    revalidatePath('/reports')
    return { success: true }
  } catch (err: unknown) {
    return { error: getSafeSaleError(err, 'Failed to record sales return.') }
  }
}

export async function allocateCustomerPaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const customerId = ((formData.get('customerId') as string) || '').trim()
  const paymentDateStr = ((formData.get('paymentDate') as string) || '').trim()
  const rawAmount = parseFloat((formData.get('amount') as string) || '0')
  const amount = Math.round(rawAmount * 100) / 100
  const paymentMethodRaw = ((formData.get('paymentMethod') as string) || 'CASH').trim()
  if (paymentMethodRaw !== 'CASH' && paymentMethodRaw !== 'UPI' && paymentMethodRaw !== 'BANK_TRANSFER') {
    return { error: 'Payment method must be CASH, UPI, or BANK_TRANSFER.' }
  }
  const paymentMethod = paymentMethodRaw
  const notes = ((formData.get('notes') as string) || '').trim().slice(0, 1000)
  const manualAllocationsJson = ((formData.get('manualAllocationsJson') as string) || '').trim()

  if (!customerId) return { error: 'Customer is required.' }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
    return { error: 'Payment amount must be a valid positive number.' }
  }

  if (!paymentDateStr) {
    return { error: 'Payment date is required.' }
  }
  const paymentDate = new Date(paymentDateStr)
  if (Number.isNaN(paymentDate.getTime())) {
    return { error: 'Please provide a valid payment date.' }
  }

  // If manual override is requested, verify caller is ADMIN
  let manualAllocations: Array<{ saleId: string; amount: number }> | null = null
  if (manualAllocationsJson) {
    if (context.role !== 'ADMIN') {
      return { error: 'Only administrators can manually override payment allocations.' }
    }
    try {
      const parsedManual = JSON.parse(manualAllocationsJson)
      if (!Array.isArray(parsedManual)) {
        return { error: 'Manual allocations must be a JSON array.' }
      }
      const seenSaleIds = new Set<string>()
      const normalizedManual: Array<{ saleId: string; amount: number }> = []
      for (const entry of parsedManual) {
        const sId = typeof entry?.saleId === 'string' ? entry.saleId.trim() : ''
        const allocAmt = Math.round(Number(entry?.amount) * 100) / 100
        if (!sId || !Number.isFinite(allocAmt) || allocAmt < 0) {
          return { error: 'Every manual allocation must have a valid sale ID and non-negative amount.' }
        }
        if (seenSaleIds.has(sId)) {
          return { error: 'Duplicate sale IDs are not allowed in manual allocation.' }
        }
        seenSaleIds.add(sId)
        if (allocAmt > 0) {
          normalizedManual.push({ saleId: sId, amount: allocAmt })
        }
      }
      manualAllocations = normalizedManual
    } catch {
      return { error: 'Invalid manual allocation format.' }
    }
  }

  try {
    await db.$transaction(async (tx) => {
      await assertTenantOwnership(context.tenantId, { contactId: customerId }, tx)

      const customer = await tx.contact.findFirst({
        where: { id: customerId, tenantId: context.tenantId },
        select: { name: true },
      })

      if (manualAllocations && manualAllocations.length > 0) {
        // ADMIN manual override allocation
        const totalManual = Math.round(
          manualAllocations.reduce((sum, a) => sum + a.amount, 0) * 100
        ) / 100
        if (Math.abs(totalManual - amount) > 0.01) {
          throw new SaleValidationError(
            `Sum of manual allocations (₹${totalManual}) must equal total payment amount (₹${amount}).`
          )
        }

        // Lock all outstanding sales for this customer to prevent concurrent allocation races
        await tx.$queryRaw`
          SELECT id FROM "sales"
          WHERE customer_id = ${customerId} AND tenant_id = ${context.tenantId} AND amount_due > 0
          FOR UPDATE
        `

        for (const alloc of manualAllocations) {
          const sale = await tx.sale.findFirst({
            where: {
              id: alloc.saleId,
              customerId,
              tenantId: context.tenantId,
            },
          })
          if (!sale) {
            throw new SaleValidationError(`Sale not found for this customer: ${alloc.saleId}`)
          }

          const due = Math.round(Number(sale.amountDue) * 100) / 100
          if (alloc.amount > due) {
            throw new SaleValidationError(
              `Allocated amount (₹${alloc.amount}) exceeds outstanding balance (₹${due}) for sale ${sale.saleNumber}.`
            )
          }

          // Create additive payment
          await tx.salePayment.create({
            data: {
              tenantId: context.tenantId,
              saleId: sale.id,
              paymentDate,
              amount: alloc.amount,
              paymentMethod,
              notes: notes ? `[Admin Allocation] ${notes}` : '[Admin Allocation Override]',
            },
          })

          const sumAgg = await tx.salePayment.aggregate({
            where: { saleId: sale.id },
            _sum: { amount: true },
          })
          const newPaid = Math.round(Number(sumAgg._sum.amount || 0) * 100) / 100
          const newDue = Math.max(0, Math.round((Number(sale.totalAmount) - newPaid) * 100) / 100)
          const newStatus = newDue <= 0 ? 'PAID' : 'PARTIAL'

          await tx.sale.update({
            where: { id: sale.id },
            data: {
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
            },
          })

          await tx.task.updateMany({
            where: {
              tenantId: context.tenantId,
              relatedSaleId: sale.id,
              taskType: 'COLLECT_PAYMENT',
              status: 'PENDING',
            },
            data:
              newStatus === 'PAID'
                ? { status: 'DONE' }
                : { title: `Collect balance ₹${newDue.toLocaleString('en-IN')} from ${customer?.name || 'Customer'}` },
          })
        }
      } else {
        if (manualAllocationsJson) {
          throw new SaleValidationError('Please specify positive manual allocation amounts.')
        }

        // Lock customer's outstanding sales before FIFO calculation
        await tx.$queryRaw`
          SELECT id FROM "sales"
          WHERE customer_id = ${customerId} AND tenant_id = ${context.tenantId} AND amount_due > 0
          FOR UPDATE
        `

        // Default Rule: Oldest outstanding sale first
        const outstandingSales = await tx.sale.findMany({
          where: {
            customerId,
            tenantId: context.tenantId,
            amountDue: { gt: 0 },
          },
          orderBy: [{ saleDate: 'asc' }, { createdAt: 'asc' }],
        })

        if (outstandingSales.length === 0) {
          throw new SaleValidationError(
            'This customer has no outstanding balances to allocate payment against.'
          )
        }

        const totalOutstandingDue = Math.round(
          outstandingSales.reduce((sum, s) => sum + Number(s.amountDue), 0) * 100
        ) / 100
        if (amount > totalOutstandingDue) {
          throw new SaleValidationError(
            `Payment amount (₹${amount.toLocaleString('en-IN')}) exceeds total outstanding balance (₹${totalOutstandingDue.toLocaleString('en-IN')}). Overpayments must not be partially discarded.`
          )
        }

        let remainingToAllocate = amount
        for (const sale of outstandingSales) {
          if (remainingToAllocate <= 0) break

          const saleDue = Math.round(Number(sale.amountDue) * 100) / 100
          const allocAmount = Math.round(Math.min(remainingToAllocate, saleDue) * 100) / 100

          await tx.salePayment.create({
            data: {
              tenantId: context.tenantId,
              saleId: sale.id,
              paymentDate,
              amount: allocAmount,
              paymentMethod,
              notes: notes || '[Oldest-First Allocation]',
            },
          })

          const sumAgg = await tx.salePayment.aggregate({
            where: { saleId: sale.id },
            _sum: { amount: true },
          })
          const newPaid = Math.round(Number(sumAgg._sum.amount || 0) * 100) / 100
          const newDue = Math.max(0, Math.round((Number(sale.totalAmount) - newPaid) * 100) / 100)
          const newStatus = newDue <= 0 ? 'PAID' : 'PARTIAL'

          await tx.sale.update({
            where: { id: sale.id },
            data: {
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
            },
          })

          await tx.task.updateMany({
            where: {
              tenantId: context.tenantId,
              relatedSaleId: sale.id,
              taskType: 'COLLECT_PAYMENT',
              status: 'PENDING',
            },
            data:
              newStatus === 'PAID'
                ? { status: 'DONE' }
                : { title: `Collect balance ₹${newDue.toLocaleString('en-IN')} from ${customer?.name || 'Customer'}` },
          })

          remainingToAllocate = Math.round((remainingToAllocate - allocAmount) * 100) / 100
        }

        if (remainingToAllocate > 0.01) {
          throw new SaleValidationError(
            `Payment could not be fully allocated. Remaining unallocated: ₹${remainingToAllocate.toLocaleString('en-IN')}.`
          )
        }
      }
    })

    revalidatePath('/sales')
    revalidatePath('/money')
    revalidatePath('/')
    return { success: true }
  } catch (err: unknown) {
    return { error: getSafeSaleError(err, 'Failed to allocate customer payment.') }
  }
}
