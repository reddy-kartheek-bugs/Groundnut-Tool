'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import {
  createSaleSchema,
  recordSalePaymentSchema,
  calculateEquivalentBags,
  calculateSaleItemAmount,
  calculateSaleTotal,
  DEFAULT_SALE_REFERENCE_BAG_WEIGHT_KG,
} from './rules'

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  saleId?: string
}

export async function generateSaleNumber(): Promise<string> {
  const count = await db.sale.count()
  const candidate = `S-${String(count + 1).padStart(5, '0')}`

  const existing = await db.sale.findUnique({
    where: { saleNumber: candidate },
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
  await requireAuth()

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

  // Calculate items with derived equivalent bags and item amounts
  const processedItems = data.items.map((item) => {
    const equivalentBags = calculateEquivalentBags(
      item.quantityKg,
      DEFAULT_SALE_REFERENCE_BAG_WEIGHT_KG
    )
    const amount = calculateSaleItemAmount(equivalentBags, item.ratePerBag)
    return {
      ...item,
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
    const saleNumber = await generateSaleNumber()
    const saleDate = new Date(data.saleDate)

    const customer = await db.contact.findUnique({
      where: { id: data.customerId },
    })

    if (!customer) {
      return { error: 'Selected customer was not found.' }
    }

    // Transactional creation & stock deduction
    await db.$transaction(
      async (tx) => {
        // 1. Verify and deduct processed stock for each sale item
      for (const item of processedItems) {
        // Find matching available processed stock
        let stock = null
        if (item.stockId) {
          stock = await tx.stock.findUnique({
            where: { id: item.stockId },
            include: { storageLocation: true },
          })
        }

        if (!stock) {
          stock = await tx.stock.findFirst({
            where: {
              storageLocationId: item.storageLocationId,
              quality: item.quality,
              sizeGrade: item.sizeGrade,
              status: 'PROCESSED',
              quantityKg: { gt: 0 },
            },
            include: { storageLocation: true },
          })
        }

        if (!stock) {
          throw new Error(
            `No available processed stock found for ${item.quality} (${item.sizeGrade}) in the selected storage room.`
          )
        }

        const availableKg = Number(stock.quantityKg)
        if (item.quantityKg > availableKg) {
          throw new Error(
            `Not enough ${item.quality} (${item.sizeGrade}) stock in ${stock.storageLocation.name}. Available: ${availableKg.toLocaleString('en-IN')} kg, Requested: ${item.quantityKg.toLocaleString('en-IN')} kg.`
          )
        }

        // Atomic conditional decrement to eliminate concurrency races and prevent negative stock
        const updateResult = await tx.stock.updateMany({
          where: {
            id: stock.id,
            quantityKg: { gte: item.quantityKg },
          },
          data: {
            quantityKg: { decrement: item.quantityKg },
          },
        })

        if (updateResult.count === 0) {
          throw new Error(
            `Not enough ${item.quality} (${item.sizeGrade}) stock available in ${stock.storageLocation.name}. Another transaction may have consumed the stock.`
          )
        }

        // Re-read updated stock row to recalculate equivalentBags from authoritative new quantityKg
        const updatedStock = await tx.stock.findUniqueOrThrow({
          where: { id: stock.id },
        })

        const updatedBags = calculateEquivalentBags(
          Number(updatedStock.quantityKg),
          DEFAULT_SALE_REFERENCE_BAG_WEIGHT_KG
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
        await tx.saleItem.create({
          data: {
            saleId: sale.id,
            storageLocationId: item.storageLocationId,
            stockId: item.stockId,
            variety: item.variety || 'TMV-2',
            quality: item.quality,
            sizeGrade: item.sizeGrade,
            quantityKg: item.quantityKg,
            equivalentBags: item.equivalentBags,
            ratePerBag: item.ratePerBag,
            amount: item.amount,
          },
        })
      }

      // 4. Record Initial Payment if made
      if (initialPayment > 0 && data.initialPaymentMethod) {
        await tx.salePayment.create({
          data: {
            saleId: sale.id,
            paymentDate: saleDate,
            amount: initialPayment,
            paymentMethod: data.initialPaymentMethod,
            notes: 'Initial payment recorded at sale creation',
          },
        })
      }

      // 5. Auto-create follow-up task if balance is due
      if (amountDue > 0) {
        const dueDate = new Date(saleDate)
        dueDate.setDate(dueDate.getDate() + 7) // 7 days standard credit follow-up

        await tx.task.create({
          data: {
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
  await requireAuth()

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
    await db.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id: data.saleId },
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
