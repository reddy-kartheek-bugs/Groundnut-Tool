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

  let rawItems = []
  const itemsJson = formData.get('itemsJson') as string
  if (itemsJson) {
    try {
      rawItems = JSON.parse(itemsJson)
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
        // Find matching available stock
        let stock: StockWithLocation | null = null
        if (item.stockId) {
          stock = await tx.stock.findFirst({
            where: { id: item.stockId, tenantId: context.tenantId },
            include: { storageLocation: true },
          })
        }

        if (!stock) {
          stock = await tx.stock.findFirst({
            where: {
              tenantId: context.tenantId,
              storageLocationId: item.storageLocationId,
              variety: item.variety,
              quality: item.quality,
              status: item.stockState as StockState,
              quantityKg: { gt: 0 },
            },
            include: { storageLocation: true },
          })
        }

        if (!stock) {
          throw new Error(
            `No available ${item.stockState.toLowerCase()} stock found for ${item.variety} (${item.quality}) in the selected storage room.`
          )
        }

        const availableKg = Number(stock.quantityKg)
        if (item.quantityKg > availableKg) {
          throw new Error(
            `Not enough ${item.variety} (${item.quality}) stock in ${stock.storageLocation.name}. Available: ${availableKg.toLocaleString('en-IN')} kg, Requested: ${item.quantityKg.toLocaleString('en-IN')} kg.`
          )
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
          throw new Error(
            `Not enough ${item.variety} stock available in ${stock.storageLocation.name}. Another transaction may have consumed the stock.`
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
      error: err instanceof Error ? err.message : 'Failed to record sale. Please try again.',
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
  const paymentAmount = data.amount

  try {
    await db.$transaction(
      async (tx) => {
        const sale = await tx.sale.findFirst({
          where: { id: data.saleId, tenantId: context.tenantId },
          include: { customer: true, payments: true },
        })

        if (!sale) {
          throw new Error('Sale record not found.')
        }

        const currentDue = Number(sale.amountDue)
        if (currentDue <= 0) {
          throw new Error('This sale is already fully paid.')
        }

        if (paymentAmount > currentDue) {
          throw new Error(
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
      error: err instanceof Error ? err.message : 'Failed to record payment. Please try again.',
    }
  }

  revalidatePath(`/sales/${data.saleId}`)
  revalidatePath('/sales')
  revalidatePath('/money')
  revalidatePath('/')
  return { success: true }
}

const salesReturnSchema = z.object({
  saleId: z.string().min(1, 'Sale is required'),
  saleItemId: z.string().min(1, 'Sale item is required'),
  destinationLocationId: z.string().min(1, 'Destination storage room is required (Admin chosen)'),
  variety: z.string().min(1, 'Variety is required'),
  quality: z.string().min(1, 'Quality classification is required (Admin chosen)'),
  sizeGrade: z.string().min(1, 'Size grade classification is required (Admin chosen)'),
  quantityKg: z.coerce.number().positive('Return quantity must be greater than 0'),
  reason: z.string().min(3, 'Return reason is required for auditability'),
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
      const sale = await tx.sale.findFirst({
        where: { id: data.saleId, tenantId: context.tenantId },
        include: { items: true, returns: true },
      })

      if (!sale) {
        throw new Error('Sale not found.')
      }

      const saleItem = sale.items.find((it) => it.id === data.saleItemId)
      if (!saleItem) {
        throw new Error('Selected sale item was not found.')
      }

      // Check return quantity does not exceed remaining delivered quantity for this item
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const alreadyReturnedKg = ((sale.returns as any[]) || [])
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((r: any) => r.saleItemId === saleItem.id)
        .reduce((sum, r) => sum + Number(r.quantityKg), 0)

      const remainingDeliveredKg = Number(saleItem.quantityKg) - alreadyReturnedKg
      if (data.quantityKg > remainingDeliveredKg) {
        throw new Error(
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
        const stockRef = Number(existingStock.referenceBagWeightKg || refWeight)
        const newKg = Number(existingStock.quantityKg) + data.quantityKg
        const newBags = calculateEquivalentBags(newKg, stockRef)
        await tx.stock.update({
          where: { id: existingStock.id },
          data: {
            quantityKg: newKg,
            equivalentBags: newBags,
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

      // Deduct returned money from the sale total and recalculate due balance
      const currentTotal = Number(sale.totalAmount)
      const currentPaid = Number(sale.amountPaid)
      const newTotalAmount = Math.max(0, Math.round((currentTotal - deductedAmount) * 100) / 100)
      const newAmountDue = Math.max(0, Math.round((newTotalAmount - currentPaid) * 100) / 100)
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
    const message = err instanceof Error ? err.message : 'Failed to record sales return.'
    return { error: message }
  }
}

export async function allocateCustomerPaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const customerId = (formData.get('customerId') as string) || ''
  const paymentDateStr = (formData.get('paymentDate') as string) || ''
  const amount = parseFloat((formData.get('amount') as string) || '0')
  const paymentMethod = (formData.get('paymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER') || 'CASH'
  const notes = (formData.get('notes') as string) || ''
  const manualAllocationsJson = (formData.get('manualAllocationsJson') as string) || ''

  if (!customerId) return { error: 'Customer is required.' }
  if (isNaN(amount) || amount <= 0) return { error: 'Payment amount must be greater than zero.' }

  const paymentDate = paymentDateStr ? new Date(paymentDateStr) : new Date()

  // If manual override is requested, verify caller is ADMIN
  let manualAllocations: Array<{ saleId: string; amount: number }> | null = null
  if (manualAllocationsJson) {
    if (context.role !== 'ADMIN') {
      return { error: 'Only administrators can manually override payment allocations.' }
    }
    try {
      manualAllocations = JSON.parse(manualAllocationsJson)
    } catch {
      return { error: 'Invalid manual allocation format.' }
    }
  }

  try {
    await db.$transaction(async (tx) => {
      await assertTenantOwnership(context.tenantId, { contactId: customerId }, tx)

      if (manualAllocations && manualAllocations.length > 0) {
        // ADMIN manual override allocation
        const totalManual = manualAllocations.reduce((sum, a) => sum + Number(a.amount || 0), 0)
        if (Math.abs(totalManual - amount) > 0.01) {
          throw new Error(
            `Sum of manual allocations (₹${totalManual}) must equal total payment amount (₹${amount}).`
          )
        }

        for (const alloc of manualAllocations) {
          if (alloc.amount <= 0) continue
          const sale = await tx.sale.findFirst({
            where: { id: alloc.saleId, tenantId: context.tenantId },
          })
          if (!sale) throw new Error(`Sale not found for ID ${alloc.saleId}`)

          const due = Number(sale.amountDue)
          if (alloc.amount > due) {
            throw new Error(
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
          const newPaid = Number(sumAgg._sum.amount || 0)
          const newDue = Math.max(0, Number(sale.totalAmount) - newPaid)
          const newStatus = newDue <= 0 ? 'PAID' : 'PARTIAL'

          await tx.sale.update({
            where: { id: sale.id },
            data: {
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
            },
          })
        }
      } else {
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
          throw new Error('This customer has no outstanding balances to allocate payment against.')
        }

        const totalOutstandingDue = outstandingSales.reduce(
          (sum, s) => sum + Number(s.amountDue),
          0
        )
        if (amount > totalOutstandingDue) {
          throw new Error(
            `Payment amount (₹${amount.toLocaleString('en-IN')}) exceeds total outstanding balance (₹${totalOutstandingDue.toLocaleString('en-IN')}). Overpayments must not be partially discarded.`
          )
        }

        let remainingToAllocate = amount
        for (const sale of outstandingSales) {
          if (remainingToAllocate <= 0) break

          const saleDue = Number(sale.amountDue)
          const allocAmount = Math.min(remainingToAllocate, saleDue)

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
          const newPaid = Number(sumAgg._sum.amount || 0)
          const newDue = Math.max(0, Number(sale.totalAmount) - newPaid)
          const newStatus = newDue <= 0 ? 'PAID' : 'PARTIAL'

          await tx.sale.update({
            where: { id: sale.id },
            data: {
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
            },
          })

          remainingToAllocate = Math.round((remainingToAllocate - allocAmount) * 100) / 100
        }

        if (remainingToAllocate > 0.01) {
          throw new Error(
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
    const message = err instanceof Error ? err.message : 'Failed to allocate customer payment.'
    return { error: message }
  }
}
