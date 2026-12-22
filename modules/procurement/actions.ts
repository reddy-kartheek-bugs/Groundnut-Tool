'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { assertTenantOwnership, getTenantContext } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'
import { getReferenceBagWeights } from '@/modules/settings/queries'
import {
  calculateEquivalentBags,
  calculateTotalAmount,
  createPurchaseSchema,
  recordPurchasePaymentSchema,
  createProcurementTripSchema,
  updateProcurementTripSchema,
  settleTripHamaliSchema,
} from './rules'

class PurchaseValidationError extends Error {}

function getSafePurchaseError(err: unknown, fallback: string): string {
  if (err instanceof PurchaseValidationError) {
    return err.message
  }
  if (err instanceof Error && err.message.startsWith('Unauthorized:')) {
    return err.message
  }
  return fallback
}

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  purchaseId?: string
  tripId?: string
}

async function generatePurchaseNumber(tenantId: string): Promise<string> {
  const count = await db.purchase.count({ where: { tenantId } })
  const nextNum = count + 1
  const padded = String(nextNum).padStart(5, '0')
  const candidate = `P-${padded}`

  const existing = await db.purchase.findFirst({
    where: { tenantId, purchaseNumber: candidate },
  })

  if (existing) {
    // Fallback if collision
    return `P-${Date.now().toString().slice(-6)}`
  }

  return candidate
}

export async function createPurchaseAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const physicalBagsRaw = formData.get('physicalBags') as string | null
  let parsedBags: Array<{ bagNumber: number; weightKg: number; notes?: string | null }> | null = null
  if (physicalBagsRaw && physicalBagsRaw.trim() !== '') {
    try {
      const parsed = JSON.parse(physicalBagsRaw)
      if (!Array.isArray(parsed)) {
        return { error: 'Invalid physical bags format submitted.' }
      }
      if (parsed.length > 0) {
        const mapped = parsed.map((b, idx) => ({
          bagNumber: Number(b.bagNumber) || idx + 1,
          weightKg: Math.round(Number(b.weightKg) * 1000) / 1000,
          notes: b.notes ? String(b.notes).trim().slice(0, 500) : null,
        }))
        if (mapped.some((b) => !Number.isFinite(b.weightKg) || b.weightKg <= 0 || b.weightKg > 500)) {
          return { error: 'Every physical bag weight must be between 0.001 and 500 kg.' }
        }
        parsedBags = mapped
      }
    } catch {
      return { error: 'Invalid physical bags JSON payload submitted.' }
    }
  }

  // If bag-wise measurements are present, authoritative total weight is the sum of bags
  let totalWeightKg = formData.get('totalWeightKg')
  if (parsedBags && parsedBags.length > 0) {
    const bagSum = parsedBags.reduce((acc, b) => acc + b.weightKg, 0)
    totalWeightKg = String(Math.round(bagSum * 1000) / 1000)
  }

  const stockStateInput = (formData.get('stockState') as 'RAW' | 'PROCESSED') || 'RAW'
  const refWeights = await getReferenceBagWeights()
  const defaultRefBagKg =
    stockStateInput === 'PROCESSED'
      ? refWeights.processedBagWeightKg
      : refWeights.rawBagWeightKg
  const rawRefBagInput = formData.get('referenceBagWeightKg')

  const rawData = {
    supplierId: (formData.get('supplierId') as string) || '',
    sourceType: (formData.get('sourceType') as 'DIRECT_FARMER' | 'BROKER' | 'OTHER_TRADER') || 'DIRECT_FARMER',
    brokerId: (formData.get('brokerId') as string) || null,
    village: (formData.get('village') as string) || null,
    purchaseDate: (formData.get('purchaseDate') as string) || '',
    variety: (formData.get('variety') as string) || 'TMV-2',
    stockState: stockStateInput,
    quality: (formData.get('quality') as string) || null,
    sizeGrade: (formData.get('sizeGrade') as string) || null,
    storageLocationId: (formData.get('storageLocationId') as string) || null,
    totalWeightKg,
    referenceBagWeightKg:
      rawRefBagInput !== null && String(rawRefBagInput).trim() !== ''
        ? rawRefBagInput
        : String(defaultRefBagKg),
    ratePerBag: formData.get('ratePerBag'),
    initialPayment: formData.get('initialPayment') || '0',
    initialPaymentMethod: (formData.get('initialPaymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER' | null) || null,
    sampleTested: formData.get('sampleTested') === 'true' || formData.get('sampleTested') === 'on',
    sampleWeightGrams: formData.get('sampleWeightGrams') || null,
    kernelWeightGrams: formData.get('kernelWeightGrams') || null,
    procurementTripId: (formData.get('procurementTripId') as string) || null,
    notes: (formData.get('notes') as string) || '',
    physicalBags: parsedBags,
  }

  const validated = createPurchaseSchema.safeParse(rawData)

  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const data = validated.data
  const equivalentBags = calculateEquivalentBags(data.totalWeightKg, data.referenceBagWeightKg)
  const totalAmount = calculateTotalAmount(equivalentBags, data.ratePerBag)

  const initialPayment = data.initialPayment || 0
  if (initialPayment > totalAmount) {
    return {
      error: `Initial payment (₹${initialPayment}) cannot exceed total purchase amount (₹${totalAmount}).`,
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

  let createdPurchaseId = ''

  try {
    const purchaseNumber = await generatePurchaseNumber(context.tenantId)
    const purchaseDate = new Date(data.purchaseDate)

    const supplier = await db.contact.findFirst({
      where: { id: data.supplierId, tenantId: context.tenantId },
    })

    if (!supplier) {
      return { error: 'Selected supplier was not found.' }
    }

    await assertTenantOwnership(context.tenantId, {
      contactId: data.sourceType === 'BROKER' ? data.brokerId : null,
      storageLocationId: data.storageLocationId,
      procurementTripId: data.procurementTripId,
    })

    const resolvedVillage = data.village?.trim() || supplier.location?.trim() || null
    const resolvedQuality = data.quality || (data.stockState === 'PROCESSED' ? 'Standard' : null)
    const resolvedSizeGrade = data.sizeGrade || (data.stockState === 'PROCESSED' ? 'Grade A' : null)

    const kernelPercentage =
      data.sampleTested && data.sampleWeightGrams && data.kernelWeightGrams
        ? Math.round(((data.kernelWeightGrams / data.sampleWeightGrams) * 100) * 100) / 100
        : null

    await db.$transaction(async (tx) => {
      // 0. Ensure a storage location exists
      let targetLocationId = data.storageLocationId
      if (!targetLocationId) {
        let firstLoc = await tx.storageLocation.findFirst({
          where: { tenantId: context.tenantId },
        })
        if (!firstLoc) {
          firstLoc = await tx.storageLocation.create({
            data: {
              tenantId: context.tenantId,
              name: 'Main Room 1',
              description: 'Primary storage room for raw and processed groundnut stock',
            },
          })
        }
        targetLocationId = firstLoc.id
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const purchaseData: any = {
        tenantId: context.tenantId,
        purchaseNumber,
        supplierId: data.supplierId,
        sourceType: data.sourceType,
        brokerId: data.sourceType === 'BROKER' ? data.brokerId : null,
        village: resolvedVillage,
        purchaseDate,
        variety: data.variety,
        quality: resolvedQuality,
        sizeGrade: resolvedSizeGrade,
        stockState: data.stockState,
        storageLocationId: targetLocationId,
        totalWeightKg: data.totalWeightKg,
        referenceBagWeightKg: data.referenceBagWeightKg,
        equivalentBags,
        ratePerBag: data.ratePerBag,
        totalAmount,
        amountPaid,
        amountDue,
        paymentStatus,
        sampleTested: Boolean(data.sampleTested),
        sampleWeightGrams: data.sampleTested && data.sampleWeightGrams ? data.sampleWeightGrams : null,
        kernelWeightGrams: data.sampleTested && data.kernelWeightGrams ? data.kernelWeightGrams : null,
        kernelPercentage,
        procurementTripId: data.procurementTripId || null,
        notes: data.notes || null,
      }

      const purchase = await tx.purchase.create({
        data: purchaseData,
      })

      createdPurchaseId = purchase.id

      // 1. Create Physical Bag measurement records if bag-wise weighment was used
      if (parsedBags && parsedBags.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (tx as any).physicalBag.createMany({
          data: parsedBags.map((b, idx) => ({
            tenantId: context.tenantId,
            purchaseId: purchase.id,
            procurementTripId: data.procurementTripId || null,
            supplierId: data.supplierId,
            bagNumber: b.bagNumber || idx + 1,
            weightKg: b.weightKg,
            notes: b.notes || null,
          })),
        })
      }

      // 2. Create Stock entry for this purchase (immediately ready for sales if PROCESSED)
      await tx.stock.create({
        data: {
          tenantId: context.tenantId,
          storageLocationId: targetLocationId,
          variety: data.variety,
          quality: resolvedQuality,
          sizeGrade: resolvedSizeGrade,
          quantityKg: data.totalWeightKg,
          equivalentBags,
          referenceBagWeightKg: data.referenceBagWeightKg,
          status: data.stockState,
          sourcePurchaseId: purchase.id,
          notes: `Purchased via ${purchaseNumber} from ${supplier.name}${
            data.stockState === 'PROCESSED'
              ? ` [${resolvedQuality || ''} • ${resolvedSizeGrade || ''}]`
              : ''
          }`,
        },
      })

      // 2. Record Initial Payment if any
      if (initialPayment > 0 && data.initialPaymentMethod) {
        const payment = await tx.purchasePayment.create({
          data: {
            tenantId: context.tenantId,
            purchaseId: purchase.id,
            paymentDate: purchaseDate,
            amount: initialPayment,
            paymentMethod: data.initialPaymentMethod,
            notes: 'Initial payment at time of purchase entry',
          },
        })

        await recordAuditLog({
          tenantId: context.tenantId,
          action: 'PAYMENT_CREATED',
          entityType: 'PAYMENT',
          entityId: payment.id,
          entityCode: purchaseNumber,
          description: `Initial payment of ₹${initialPayment} recorded for purchase ${purchaseNumber} via ${data.initialPaymentMethod}`,
          afterData: {
            purchaseId: purchase.id,
            amount: initialPayment,
            paymentMethod: data.initialPaymentMethod,
            paymentDate: purchaseDate,
          },
        }, tx)
      }

      // 3. Auto-create Task if amount_due > 0
      if (amountDue > 0) {
        const dueDate = new Date(purchaseDate.getTime() + 7 * 24 * 60 * 60 * 1000)
        await tx.task.create({
          data: {
            tenantId: context.tenantId,
            title: `Pay balance ₹${amountDue.toLocaleString('en-IN')} to ${supplier.name}`,
            description: `Outstanding payment for Purchase ${purchaseNumber} (${equivalentBags} bags ${data.variety})`,
            taskType: 'PAY_SUPPLIER',
            dueDate,
            priority: 'HIGH',
            status: 'PENDING',
            relatedContactId: data.supplierId,
            relatedPurchaseId: purchase.id,
          },
        })
      }

      // 5. Audit Log for Purchase Creation
      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'CREATE',
        entityType: 'PURCHASE',
        entityId: purchase.id,
        entityCode: purchaseNumber,
        description: `Purchase ${purchaseNumber} created for ${data.totalWeightKg} KG (${equivalentBags} bags)${
          parsedBags && parsedBags.length > 0 ? ` with ${parsedBags.length} physical bags weighed` : ''
        } from ${supplier.name} at ₹${data.ratePerBag}/bag, Total ₹${totalAmount}`,
        afterData: {
          purchaseNumber,
          supplierName: supplier.name,
          totalWeightKg: data.totalWeightKg,
          physicalBagsCount: parsedBags?.length || 0,
          ratePerBag: data.ratePerBag,
          totalAmount,
          amountPaid,
          amountDue,
          paymentStatus,
          variety: data.variety,
          stockState: data.stockState,
        },
      }, tx)
    },
    { maxWait: 15000, timeout: 30000 }
  )
  } catch (err) {
    console.error('Failed to create purchase:', err)
    return {
      error: getSafePurchaseError(
        err,
        'Failed to record purchase. Please verify details and try again.'
      ),
    }
  }

  revalidatePath('/purchases')
  revalidatePath('/stock')
  revalidatePath('/processing')
  revalidatePath('/sales')
  revalidatePath('/money')
  revalidatePath('/')
  redirect(`/purchases/${createdPurchaseId}`)
}

export async function recordPurchasePaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    purchaseId: (formData.get('purchaseId') as string) || '',
    paymentDate: (formData.get('paymentDate') as string) || '',
    amount: formData.get('amount'),
    paymentMethod: (formData.get('paymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER') || 'CASH',
    notes: (formData.get('notes') as string) || '',
  }

  const validated = recordPurchasePaymentSchema.safeParse(rawData)

  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const { purchaseId, paymentDate, amount: rawAmount, paymentMethod, notes } = validated.data
  const amount = Math.round(rawAmount * 100) / 100

  try {
    await db.$transaction(async (tx) => {
      // Lock the purchase row for update to prevent concurrent overpayment races
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "purchases"
        WHERE id = ${purchaseId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (locked.length === 0) {
        throw new PurchaseValidationError('Purchase record not found.')
      }

      const purchase = await tx.purchase.findFirst({
        where: { id: purchaseId, tenantId: context.tenantId },
        include: { supplier: true },
      })

      if (!purchase) {
        throw new PurchaseValidationError('Purchase record not found.')
      }

      const currentAmountDue = Math.round(Number(purchase.amountDue) * 100) / 100
      const totalAmount = Math.round(Number(purchase.totalAmount) * 100) / 100

      if (currentAmountDue <= 0) {
        throw new PurchaseValidationError('This purchase is already fully paid.')
      }

      if (amount > currentAmountDue) {
        throw new PurchaseValidationError(
          `Payment amount (₹${amount}) cannot exceed remaining balance due of ₹${currentAmountDue}.`
        )
      }

      // Add additive payment record
      await tx.purchasePayment.create({
        data: {
          tenantId: context.tenantId,
          purchaseId,
          paymentDate: new Date(paymentDate),
          amount,
          paymentMethod,
          notes: notes || null,
        },
      })

      // Aggregate payments directly from database table (strictly additive & self-healing)
      const paymentsSum = await tx.purchasePayment.aggregate({
        where: { purchaseId },
        _sum: { amount: true },
      })
      const newAmountPaid = Math.round(Number(paymentsSum._sum.amount || 0) * 100) / 100
      const newAmountDue = Math.max(0, Math.round((totalAmount - newAmountPaid) * 100) / 100)

      let newStatus: 'UNPAID' | 'PARTIAL' | 'PAID' = 'PARTIAL'
      if (newAmountDue <= 0) {
        newStatus = 'PAID'
      }

      // Update purchase totals and status
      await tx.purchase.update({
        where: { id: purchaseId },
        data: {
          amountPaid: newAmountPaid,
          amountDue: newAmountDue,
          paymentStatus: newStatus,
        },
      })

      // Synchronize linked PAY_SUPPLIER task
      if (newStatus === 'PAID') {
        await tx.task.updateMany({
          where: {
            tenantId: context.tenantId,
            relatedPurchaseId: purchaseId,
            taskType: 'PAY_SUPPLIER',
            status: 'PENDING',
          },
          data: {
            status: 'DONE',
          },
        })
      } else {
        await tx.task.updateMany({
          where: {
            tenantId: context.tenantId,
            relatedPurchaseId: purchaseId,
            taskType: 'PAY_SUPPLIER',
            status: 'PENDING',
          },
          data: {
            title: `Pay balance ₹${newAmountDue.toLocaleString('en-IN')} to ${purchase.supplier.name}`,
          },
        })
      }

      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'PAYMENT_CREATED',
        entityType: 'PAYMENT',
        entityId: purchaseId,
        entityCode: purchase.purchaseNumber,
        description: `Payment of ₹${amount} recorded for purchase ${purchase.purchaseNumber} (${purchase.supplier.name}) via ${paymentMethod}. New balance: ₹${newAmountDue}`,
        beforeData: {
          amountPaid: Number(purchase.amountPaid),
          amountDue: Number(purchase.amountDue),
          paymentStatus: purchase.paymentStatus,
        },
        afterData: {
          paymentAmount: amount,
          paymentMethod,
          amountPaid: newAmountPaid,
          amountDue: newAmountDue,
          paymentStatus: newStatus,
        },
      }, tx)
    },
    { maxWait: 15000, timeout: 30000 }
  )
  } catch (err) {
    console.error('Error recording payment:', err)
    return {
      error: getSafePurchaseError(err, 'Could not record payment. Please try again.'),
    }
  }

  revalidatePath('/purchases')
  revalidatePath(`/purchases/${purchaseId}`)
  revalidatePath('/money')
  revalidatePath('/')
  return { success: true }
}

export async function allocateSupplierPaymentAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const supplierId = ((formData.get('supplierId') as string) || '').trim()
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

  if (!supplierId) return { error: 'Supplier is required.' }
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
  let manualAllocations: Array<{ purchaseId: string; amount: number }> | null = null
  if (manualAllocationsJson) {
    if (context.role !== 'ADMIN') {
      return { error: 'Only administrators can manually override payment allocations.' }
    }
    try {
      const parsedManual = JSON.parse(manualAllocationsJson)
      if (!Array.isArray(parsedManual)) {
        return { error: 'Manual allocations must be a JSON array.' }
      }
      const seenPurchaseIds = new Set<string>()
      const normalizedManual: Array<{ purchaseId: string; amount: number }> = []
      for (const entry of parsedManual) {
        const pId = typeof entry?.purchaseId === 'string' ? entry.purchaseId.trim() : ''
        const allocAmt = Math.round(Number(entry?.amount) * 100) / 100
        if (!pId || !Number.isFinite(allocAmt) || allocAmt < 0) {
          return { error: 'Every manual allocation must have a valid purchase ID and non-negative amount.' }
        }
        if (seenPurchaseIds.has(pId)) {
          return { error: 'Duplicate purchase IDs are not allowed in manual allocation.' }
        }
        seenPurchaseIds.add(pId)
        if (allocAmt > 0) {
          normalizedManual.push({ purchaseId: pId, amount: allocAmt })
        }
      }
      manualAllocations = normalizedManual
    } catch {
      return { error: 'Invalid manual allocation format.' }
    }
  }

  try {
    await db.$transaction(async (tx) => {
      await assertTenantOwnership(context.tenantId, { contactId: supplierId }, tx)

      const supplier = await tx.contact.findFirst({
        where: { id: supplierId, tenantId: context.tenantId },
        select: { name: true },
      })

      if (manualAllocations && manualAllocations.length > 0) {
        // ADMIN manual override allocation
        const totalManual = Math.round(
          manualAllocations.reduce((sum, a) => sum + a.amount, 0) * 100
        ) / 100
        if (Math.abs(totalManual - amount) > 0.01) {
          throw new PurchaseValidationError(
            `Sum of manual allocations (₹${totalManual}) must equal total payment amount (₹${amount}).`
          )
        }

        // Lock all target purchase rows belonging to this supplier & tenant
        await tx.$queryRaw`
          SELECT id FROM "purchases"
          WHERE supplier_id = ${supplierId} AND tenant_id = ${context.tenantId} AND amount_due > 0
          FOR UPDATE
        `

        for (const alloc of manualAllocations) {
          const purchase = await tx.purchase.findFirst({
            where: {
              id: alloc.purchaseId,
              supplierId,
              tenantId: context.tenantId,
            },
          })
          if (!purchase) {
            throw new PurchaseValidationError(
              `Purchase not found for this supplier: ${alloc.purchaseId}`
            )
          }

          const due = Math.round(Number(purchase.amountDue) * 100) / 100
          if (alloc.amount > due) {
            throw new PurchaseValidationError(
              `Allocated amount (₹${alloc.amount}) exceeds outstanding balance (₹${due}) for purchase ${purchase.purchaseNumber}.`
            )
          }

          // Create additive payment
          await tx.purchasePayment.create({
            data: {
              tenantId: context.tenantId,
              purchaseId: purchase.id,
              paymentDate,
              amount: alloc.amount,
              paymentMethod,
              notes: notes ? `[Admin Allocation] ${notes}` : '[Admin Allocation Override]',
            },
          })

          const sumAgg = await tx.purchasePayment.aggregate({
            where: { purchaseId: purchase.id },
            _sum: { amount: true },
          })
          const newPaid = Math.round(Number(sumAgg._sum.amount || 0) * 100) / 100
          const newDue = Math.max(0, Math.round((Number(purchase.totalAmount) - newPaid) * 100) / 100)
          const newStatus = newDue <= 0 ? 'PAID' : 'PARTIAL'

          await tx.purchase.update({
            where: { id: purchase.id },
            data: {
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
            },
          })

          await tx.task.updateMany({
            where: {
              tenantId: context.tenantId,
              relatedPurchaseId: purchase.id,
              taskType: 'PAY_SUPPLIER',
              status: 'PENDING',
            },
            data:
              newStatus === 'PAID'
                ? { status: 'DONE' }
                : { title: `Pay balance ₹${newDue.toLocaleString('en-IN')} to ${supplier?.name || 'Supplier'}` },
          })
        }
      } else {
        if (manualAllocationsJson) {
          throw new PurchaseValidationError('Please specify positive manual allocation amounts.')
        }

        // Lock outstanding purchases for this supplier to prevent concurrent allocation races
        await tx.$queryRaw`
          SELECT id FROM "purchases"
          WHERE supplier_id = ${supplierId} AND tenant_id = ${context.tenantId} AND amount_due > 0
          FOR UPDATE
        `

        // Default Rule: Oldest outstanding purchase first
        const outstandingPurchases = await tx.purchase.findMany({
          where: {
            supplierId,
            tenantId: context.tenantId,
            amountDue: { gt: 0 },
          },
          orderBy: [{ purchaseDate: 'asc' }, { createdAt: 'asc' }],
        })

        if (outstandingPurchases.length === 0) {
          throw new PurchaseValidationError(
            'This supplier has no outstanding balances to allocate payment against.'
          )
        }

        const totalOutstandingDue = Math.round(
          outstandingPurchases.reduce((sum, p) => sum + Number(p.amountDue), 0) * 100
        ) / 100
        if (amount > totalOutstandingDue) {
          throw new PurchaseValidationError(
            `Payment amount (₹${amount.toLocaleString('en-IN')}) exceeds total outstanding balance (₹${totalOutstandingDue.toLocaleString('en-IN')}). Overpayments must not be partially discarded.`
          )
        }

        let remainingToAllocate = amount
        for (const purchase of outstandingPurchases) {
          if (remainingToAllocate <= 0) break

          const purchaseDue = Math.round(Number(purchase.amountDue) * 100) / 100
          const allocAmount = Math.round(Math.min(remainingToAllocate, purchaseDue) * 100) / 100

          await tx.purchasePayment.create({
            data: {
              tenantId: context.tenantId,
              purchaseId: purchase.id,
              paymentDate,
              amount: allocAmount,
              paymentMethod,
              notes: notes || '[Oldest-First Allocation]',
            },
          })

          const sumAgg = await tx.purchasePayment.aggregate({
            where: { purchaseId: purchase.id },
            _sum: { amount: true },
          })
          const newPaid = Math.round(Number(sumAgg._sum.amount || 0) * 100) / 100
          const newDue = Math.max(0, Math.round((Number(purchase.totalAmount) - newPaid) * 100) / 100)
          const newStatus = newDue <= 0 ? 'PAID' : 'PARTIAL'

          await tx.purchase.update({
            where: { id: purchase.id },
            data: {
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
            },
          })

          await tx.task.updateMany({
            where: {
              tenantId: context.tenantId,
              relatedPurchaseId: purchase.id,
              taskType: 'PAY_SUPPLIER',
              status: 'PENDING',
            },
            data:
              newStatus === 'PAID'
                ? { status: 'DONE' }
                : { title: `Pay balance ₹${newDue.toLocaleString('en-IN')} to ${supplier?.name || 'Supplier'}` },
          })

          remainingToAllocate = Math.round((remainingToAllocate - allocAmount) * 100) / 100
        }

        if (remainingToAllocate > 0.01) {
          throw new PurchaseValidationError(
            `Payment could not be fully allocated. Remaining unallocated: ₹${remainingToAllocate.toLocaleString('en-IN')}.`
          )
        }
      }
    })

    revalidatePath('/purchases')
    revalidatePath('/money')
    revalidatePath('/')
    return { success: true }
  } catch (err: unknown) {
    return {
      error: getSafePurchaseError(err, 'Failed to allocate supplier payment.'),
    }
  }
}

async function generateTripNumber(tenantId: string): Promise<string> {
  const count = await db.procurementTrip.count({ where: { tenantId } })
  const nextNum = count + 1
  const padded = String(nextNum).padStart(4, '0')
  const candidate = `TRIP-${padded}`
  const existing = await db.procurementTrip.findFirst({
    where: { tenantId, tripNumber: candidate },
  })
  if (existing) {
    return `TRIP-${Date.now().toString().slice(-6)}`
  }
  return candidate
}

export async function createProcurementTripAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    tripDate: (formData.get('tripDate') as string) || '',
    village: (formData.get('village') as string) || '',
    vehicle: (formData.get('vehicle') as string) || null,
    driver: (formData.get('driver') as string) || null,
    fuelIncluded: formData.get('fuelIncluded') === 'true' || formData.get('fuelIncluded') === 'on',
    driverIncluded: formData.get('driverIncluded') === 'true' || formData.get('driverIncluded') === 'on',
    status: (formData.get('status') as 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED') || 'COMPLETED',
    notes: (formData.get('notes') as string) || null,
  }

  const validated = createProcurementTripSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  try {
    const tripNumber = await generateTripNumber(context.tenantId)
    const tripDate = new Date(validated.data.tripDate)

    const trip = await db.procurementTrip.create({
      data: {
        tenantId: context.tenantId,
        tripNumber,
        tripDate,
        village: validated.data.village.trim(),
        vehicle: validated.data.vehicle?.trim() || null,
        driver: validated.data.driver?.trim() || null,
        fuelIncluded: validated.data.fuelIncluded,
        driverIncluded: validated.data.driverIncluded,
        status: validated.data.status,
        notes: validated.data.notes?.trim() || null,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'CREATE',
      entityType: 'PROCUREMENT_TRIP',
      entityId: trip.id,
      entityCode: tripNumber,
      description: `Procurement trip ${tripNumber} created for village ${trip.village}`,
      afterData: {
        tripNumber,
        village: trip.village,
        vehicle: trip.vehicle,
        driver: trip.driver,
        status: trip.status,
      },
    })

    revalidatePath('/purchases')
    revalidatePath('/purchases/trips')
    revalidatePath('/purchases/villages')
    return { success: true, tripId: trip.id }
  } catch (err: unknown) {
    console.error('Error creating procurement trip:', err)
    return { error: err instanceof Error ? err.message : 'Failed to create procurement trip.' }
  }
}

export async function updateProcurementTripAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    tripId: (formData.get('tripId') as string) || '',
    tripDate: (formData.get('tripDate') as string) || '',
    village: (formData.get('village') as string) || '',
    vehicle: (formData.get('vehicle') as string) || null,
    driver: (formData.get('driver') as string) || null,
    fuelIncluded: formData.get('fuelIncluded') === 'true' || formData.get('fuelIncluded') === 'on',
    driverIncluded: formData.get('driverIncluded') === 'true' || formData.get('driverIncluded') === 'on',
    status: (formData.get('status') as 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED') || 'COMPLETED',
    notes: (formData.get('notes') as string) || null,
  }

  const validated = updateProcurementTripSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  try {
    const existingTrip = await db.procurementTrip.findFirst({
      where: { id: validated.data.tripId, tenantId: context.tenantId },
    })

    if (!existingTrip) {
      return { error: 'Procurement trip not found.' }
    }

    const trip = await db.procurementTrip.update({
      where: { id: validated.data.tripId, tenantId: context.tenantId },
      data: {
        tripDate: new Date(validated.data.tripDate),
        village: validated.data.village.trim(),
        vehicle: validated.data.vehicle?.trim() || null,
        driver: validated.data.driver?.trim() || null,
        fuelIncluded: validated.data.fuelIncluded,
        driverIncluded: validated.data.driverIncluded,
        status: validated.data.status,
        notes: validated.data.notes?.trim() || null,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'UPDATE',
      entityType: 'PROCUREMENT_TRIP',
      entityId: trip.id,
      entityCode: existingTrip.tripNumber,
      description: `Procurement trip ${existingTrip.tripNumber} updated`,
      beforeData: {
        village: existingTrip.village,
        vehicle: existingTrip.vehicle,
        driver: existingTrip.driver,
        status: existingTrip.status,
      },
      afterData: {
        village: trip.village,
        vehicle: trip.vehicle,
        driver: trip.driver,
        status: trip.status,
      },
    })

    revalidatePath('/purchases/trips')
    revalidatePath(`/purchases/trips/${trip.id}`)
    revalidatePath('/purchases/villages')
    return { success: true, tripId: trip.id }
  } catch (err: unknown) {
    console.error('Error updating procurement trip:', err)
    return { error: err instanceof Error ? err.message : 'Failed to update procurement trip.' }
  }
}

export async function updateProcurementTripStatusAction(
  tripId: string,
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED'
): Promise<ActionState> {
  const context = await getTenantContext()

  if (status !== 'PLANNED' && status !== 'IN_PROGRESS' && status !== 'COMPLETED') {
    return { error: 'Invalid trip status.' }
  }

  try {
    const existingTrip = await db.procurementTrip.findFirst({
      where: { id: tripId, tenantId: context.tenantId },
    })

    if (!existingTrip) {
      return { error: 'Procurement trip not found.' }
    }

    await db.procurementTrip.update({
      where: { id: tripId, tenantId: context.tenantId },
      data: { status },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'STATUS_CHANGED',
      entityType: 'PROCUREMENT_TRIP',
      entityId: tripId,
      entityCode: existingTrip.tripNumber,
      description: `Procurement trip status changed from ${existingTrip.status} to ${status}`,
      beforeData: { status: existingTrip.status },
      afterData: { status },
    })

    revalidatePath('/purchases/trips')
    revalidatePath(`/purchases/trips/${tripId}`)
    return { success: true }
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to update trip status.' }
  }
}

export async function linkPurchaseToTripAction(
  purchaseId: string,
  tripId: string | null
): Promise<ActionState> {
  const context = await getTenantContext()

  try {
    const existing = await db.purchase.findFirst({
      where: { id: purchaseId, tenantId: context.tenantId },
      select: { procurementTripId: true },
    })

    if (!existing) {
      return { error: 'Purchase not found.' }
    }

    if (tripId) {
      const trip = await db.procurementTrip.findFirst({
        where: { id: tripId, tenantId: context.tenantId },
      })
      if (!trip) {
        return { error: 'Trip not found.' }
      }
    }

    await db.purchase.update({
      where: { id: purchaseId },
      data: { procurementTripId: tripId },
    })

    revalidatePath('/purchases')
    revalidatePath(`/purchases/${purchaseId}`)
    revalidatePath('/purchases/trips')
    if (tripId) {
      revalidatePath(`/purchases/trips/${tripId}`)
    }
    if (existing?.procurementTripId && existing.procurementTripId !== tripId) {
      revalidatePath(`/purchases/trips/${existing.procurementTripId}`)
    }
    return { success: true }
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to link purchase to trip.' }
  }
}

export async function linkExpenseToTripAction(
  expenseId: string,
  tripId: string | null
): Promise<ActionState> {
  const context = await getTenantContext()

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const expenseDelegate = (db as any).expense
    const existing = await expenseDelegate.findFirst({
      where: { id: expenseId, tenantId: context.tenantId },
      select: { procurementTripId: true },
    })

    if (!existing) {
      return { error: 'Expense not found.' }
    }

    if (tripId) {
      const trip = await db.procurementTrip.findFirst({
        where: { id: tripId, tenantId: context.tenantId },
      })
      if (!trip) {
        return { error: 'Trip not found.' }
      }
    }

    await expenseDelegate.update({
      where: { id: expenseId },
      data: { procurementTripId: tripId },
    })

    revalidatePath('/expenses')
    revalidatePath('/money')
    revalidatePath('/purchases/trips')
    if (tripId) {
      revalidatePath(`/purchases/trips/${tripId}`)
    }
    if (existing?.procurementTripId && existing.procurementTripId !== tripId) {
      revalidatePath(`/purchases/trips/${existing.procurementTripId}`)
    }
    return { success: true }
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Failed to link expense to trip.' }
  }
}

export type SettleHamaliResult = ActionState & {
  settledCount?: number
  totalSettledAmount?: number
}

export async function settleTripHamaliAction(
  prevState: SettleHamaliResult | null,
  formData: FormData
): Promise<SettleHamaliResult> {
  const context = await getTenantContext()

  const rawExpenseId = formData.get('expenseId') as string | null
  const rawData = {
    tripId: (formData.get('tripId') as string) || '',
    expenseId: rawExpenseId && rawExpenseId !== 'ALL' ? rawExpenseId : null,
    amount: formData.get('amount') || null,
    paymentMethod: (formData.get('paymentMethod') as 'CASH' | 'UPI' | 'BANK_TRANSFER') || 'CASH',
    paymentDate: (formData.get('paymentDate') as string) || new Date().toISOString().split('T')[0],
    reference: (formData.get('reference') as string) || null,
    notes: (formData.get('notes') as string) || null,
  }

  const validated = settleTripHamaliSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
      error: 'Please provide valid payment details.',
    }
  }

  const data = validated.data
  const paymentDate = new Date(data.paymentDate)
  const modifiedWorkerIds: string[] = []
  let totalSettled = 0
  let countSettled = 0

  try {
    await db.$transaction(async (tx) => {
      const trip = await tx.procurementTrip.findFirst({
        where: { id: data.tripId, tenantId: context.tenantId },
        select: { id: true, tripNumber: true, village: true },
      })

      if (!trip) {
        throw new PurchaseValidationError('Procurement trip not found.')
      }

      // Lock unpaid hamali expenses to prevent double-settlement under concurrent clicks
      await tx.$queryRaw`
        SELECT id FROM "expenses"
        WHERE tenant_id = ${context.tenantId}
          AND procurement_trip_id = ${data.tripId}
          AND category = 'LABOUR'
          AND amount_due > 0
        FOR UPDATE
      `

      // Query unpaid hamali labour expenses for this trip
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const expenseDelegate = (tx as any).expense
      const whereClause: Record<string, unknown> = {
        tenantId: context.tenantId,
        procurementTripId: data.tripId,
        category: 'LABOUR',
        amountDue: { gt: 0 },
      }

      if (data.expenseId) {
        whereClause.id = data.expenseId
      }

      const pendingExpenses = await expenseDelegate.findMany({
        where: whereClause,
        include: {
          worker: { select: { id: true, name: true } },
        },
        orderBy: { expenseDate: 'asc' },
      })

      if (!pendingExpenses || pendingExpenses.length === 0) {
        throw new PurchaseValidationError('No pending hamali wages found to settle for this trip.')
      }

      for (const exp of pendingExpenses) {
        const currentDue = Math.round(Number(exp.amountDue) * 100) / 100
        if (currentDue <= 0 || exp.paymentStatus === 'PAID') {
          continue
        }

        let payAmt = currentDue
        // If single expense specified and custom amount provided
        if (data.expenseId && data.amount && data.amount > 0) {
          const roundedInput = Math.round(data.amount * 100) / 100
          if (roundedInput > currentDue) {
            throw new PurchaseValidationError(
              `Payment amount (₹${roundedInput.toLocaleString('en-IN')}) exceeds current balance due (₹${currentDue.toLocaleString('en-IN')}).`
            )
          }
          payAmt = roundedInput
        }

        if (payAmt <= 0) continue

        // 1. Additive historical expense payment record
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const payment = await (tx as any).expensePayment.create({
          data: {
            tenantId: context.tenantId,
            expenseId: exp.id,
            paymentDate,
            amount: payAmt,
            paymentMethod: data.paymentMethod,
            reference: data.reference || null,
            notes:
              data.notes ||
              `Hamali loading wage settlement for Trip ${trip.tripNumber} (${exp.description})`,
          },
        })

        // 2. Update Expense balances atomically
        const newPaid = Math.round((Number(exp.amountPaid) + payAmt) * 100) / 100
        const newDue = Math.max(0, Math.round((currentDue - payAmt) * 100) / 100)
        const newStatus = newDue === 0 ? 'PAID' : 'PARTIAL'

        await expenseDelegate.update({
          where: { id: exp.id },
          data: {
            amountPaid: newPaid,
            amountDue: newDue,
            paymentStatus: newStatus,
          },
        })

        // 3. If linked to an active Worker, record a WorkerPayment to synchronize workforce ledger
        if (exp.workerId) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (tx as any).workerPayment.create({
            data: {
              tenantId: context.tenantId,
              workerId: exp.workerId,
              paymentDate,
              amount: payAmt,
              paymentType: 'WAGE',
              paymentMethod: data.paymentMethod,
              notes:
                data.notes ||
                `Procurement Trip ${trip.tripNumber} loading wage settlement (${exp.description})`,
            },
          })
          if (!modifiedWorkerIds.includes(exp.workerId)) {
            modifiedWorkerIds.push(exp.workerId)
          }
        }

        // 4. Audit Log
        await recordAuditLog(
          {
            tenantId: context.tenantId,
            action: 'PAYMENT_CREATED',
            entityType: 'PAYMENT',
            entityId: payment.id,
            entityCode: 'HAMALI_SETTLEMENT',
            description: `Hamali wage settlement of ₹${payAmt.toLocaleString('en-IN')} paid for "${exp.description}" (Trip ${trip.tripNumber}) via ${data.paymentMethod}`,
            beforeData: {
              amountPaid: Number(exp.amountPaid),
              amountDue: currentDue,
              paymentStatus: exp.paymentStatus,
            },
            afterData: {
              tripId: trip.id,
              tripNumber: trip.tripNumber,
              expenseId: exp.id,
              paymentAmount: payAmt,
              paymentMethod: data.paymentMethod,
              amountPaid: newPaid,
              amountDue: newDue,
              paymentStatus: newStatus,
              workerId: exp.workerId,
            },
          },
          tx
        )

        totalSettled += payAmt
        countSettled += 1
      }
    })

    // Revalidate paths
    revalidatePath(`/purchases/trips/${data.tripId}`)
    revalidatePath('/purchases/trips')
    revalidatePath('/money')
    revalidatePath('/expenses')
    revalidatePath('/workers')
    for (const wId of modifiedWorkerIds) {
      revalidatePath(`/workers/${wId}`)
    }
    revalidatePath('/')

    return {
      success: true,
      settledCount: countSettled,
      totalSettledAmount: totalSettled,
    }
  } catch (err: unknown) {
    console.error('Failed to settle hamali wages:', err)
    return {
      error: getSafePurchaseError(
        err,
        'Failed to settle hamali wages. Please try again.'
      ),
    }
  }
}

export async function updatePurchaseBagsAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const purchaseId = ((formData.get('purchaseId') as string) || '').trim()
  const physicalBagsRaw = formData.get('physicalBags') as string | null

  if (!purchaseId) {
    return { error: 'Purchase ID is required.' }
  }

  let parsedBags: Array<{ bagNumber: number; weightKg: number; notes?: string | null }> = []
  if (physicalBagsRaw) {
    try {
      const parsed = JSON.parse(physicalBagsRaw)
      if (!Array.isArray(parsed)) {
        return { error: 'Invalid physical bag data format.' }
      }
      if (parsed.length > 0) {
        const mapped = parsed.map((b, idx) => ({
          bagNumber: Number(b.bagNumber) || idx + 1,
          weightKg: Math.round(Number(b.weightKg) * 1000) / 1000,
          notes: b.notes ? String(b.notes).trim().slice(0, 500) : null,
        }))
        if (mapped.some((b) => !Number.isFinite(b.weightKg) || b.weightKg <= 0 || b.weightKg > 500)) {
          return { error: 'Every physical bag weight must be between 0.001 and 500 kg.' }
        }
        parsedBags = mapped
      }
    } catch {
      return { error: 'Invalid physical bag data provided.' }
    }
  }

  if (parsedBags.length === 0) {
    return { error: 'At least one physical bag with valid weight is required.' }
  }

  try {
    let tripIdToRevalidate: string | null = null

    await db.$transaction(async (tx) => {
      // Lock the purchase and associated stock lot rows to serialize updates
      const lockedPurchase = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "purchases"
        WHERE id = ${purchaseId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedPurchase.length === 0) {
        throw new PurchaseValidationError('Purchase record not found.')
      }

      const purchase = await tx.purchase.findFirst({
        where: { id: purchaseId, tenantId: context.tenantId },
        include: { supplier: { select: { name: true } } },
      })

      if (!purchase) {
        throw new PurchaseValidationError('Purchase record not found.')
      }

      await tx.$queryRaw`
        SELECT id FROM "stocks"
        WHERE source_purchase_id = ${purchase.id} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `

      const stockLots = await tx.stock.findMany({
        where: { sourcePurchaseId: purchase.id, tenantId: context.tenantId },
      })

      tripIdToRevalidate = purchase.procurementTripId

      // Calculate new bag totals
      const oldTotalWeightKg = Number(purchase.totalWeightKg)
      const totalWeightKg = Math.round(parsedBags.reduce((acc, b) => acc + b.weightKg, 0) * 1000) / 1000
      const deltaKg = Math.round((totalWeightKg - oldTotalWeightKg) * 1000) / 1000
      const refWeight = Number(purchase.referenceBagWeightKg) || 43
      const equivalentBags = calculateEquivalentBags(totalWeightKg, refWeight)
      const ratePerBag = Number(purchase.ratePerBag)
      const totalAmount = calculateTotalAmount(equivalentBags, ratePerBag)
      const amountPaid = Math.round(Number(purchase.amountPaid) * 100) / 100

      if (totalAmount < amountPaid) {
        throw new PurchaseValidationError(
          `Updated total amount (₹${totalAmount.toLocaleString('en-IN')}) cannot be less than already paid supplier amount (₹${amountPaid.toLocaleString('en-IN')}).`
        )
      }

      if (stockLots.length > 1) {
        throw new PurchaseValidationError(
          'Cannot re-weigh physical bags after stock from this purchase has been split across multiple storage rooms.'
        )
      }

      let newStockKg = totalWeightKg
      let stockRefWeight = refWeight
      if (stockLots.length === 1) {
        const lot = stockLots[0]
        stockRefWeight = Number(lot.referenceBagWeightKg) || refWeight
        newStockKg = Math.round((Number(lot.quantityKg) + deltaKg) * 1000) / 1000
        if (newStockKg < 0) {
          throw new PurchaseValidationError(
            'Cannot reduce bag weights below stock already sold, processed, or adjusted.'
          )
        }
      }

      const amountDue = Math.max(0, Math.round((totalAmount - amountPaid) * 100) / 100)
      const paymentStatus = amountDue <= 0 ? 'PAID' : amountPaid > 0 ? 'PARTIAL' : 'UNPAID'

      // 1. Delete old physical bags for this purchase
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bagDelegate = (tx as any).physicalBag
      await bagDelegate.deleteMany({
        where: { purchaseId: purchase.id, tenantId: context.tenantId },
      })

      // 2. Create new physical bags
      await bagDelegate.createMany({
        data: parsedBags.map((b, idx) => ({
          tenantId: context.tenantId,
          purchaseId: purchase.id,
          procurementTripId: purchase.procurementTripId,
          supplierId: purchase.supplierId,
          bagNumber: b.bagNumber || idx + 1,
          weightKg: b.weightKg,
          notes: b.notes || null,
        })),
      })

      // 3. Update purchase totals
      await tx.purchase.update({
        where: { id: purchase.id },
        data: {
          totalWeightKg,
          equivalentBags,
          totalAmount,
          amountDue,
          paymentStatus,
        },
      })

      // 4. Apply exact delta to the linked stock lot without overwriting sold/processed deductions
      if (stockLots.length === 1) {
        await tx.stock.update({
          where: { id: stockLots[0].id },
          data: {
            quantityKg: newStockKg,
            equivalentBags: calculateEquivalentBags(newStockKg, stockRefWeight),
          },
        })
      }

      // 5. Audit Log
      await recordAuditLog(
        {
          tenantId: context.tenantId,
          action: 'UPDATE',
          entityType: 'PURCHASE',
          entityId: purchase.id,
          entityCode: purchase.purchaseNumber,
          description: `Physical bag weights updated for Purchase ${purchase.purchaseNumber}: ${parsedBags.length} bags, total ${totalWeightKg} KG (${equivalentBags} bags) from ${purchase.supplier.name}`,
          beforeData: {
            totalWeightKg: Number(purchase.totalWeightKg),
            equivalentBags: Number(purchase.equivalentBags),
            totalAmount: Number(purchase.totalAmount),
          },
          afterData: {
            physicalBagsCount: parsedBags.length,
            totalWeightKg,
            equivalentBags,
            totalAmount,
            amountDue,
            paymentStatus,
          },
        },
        tx
      )
    })

    revalidatePath(`/purchases/${purchaseId}`)
    revalidatePath('/purchases')
    revalidatePath('/stock')
    if (tripIdToRevalidate) {
      revalidatePath(`/purchases/trips/${tripIdToRevalidate}`)
    }
    revalidatePath('/purchases/trips')
    revalidatePath('/')

    return { success: true }
  } catch (err: unknown) {
    console.error('Failed to update purchase bags:', err)
    return {
      error: getSafePurchaseError(
        err,
        'Failed to update physical bags. Please try again.'
      ),
    }
  }
}



