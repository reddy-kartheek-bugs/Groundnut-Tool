'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { assertTenantOwnership, getTenantContext } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'
import {
  calculateEquivalentBags,
  DEFAULT_REFERENCE_BAG_WEIGHT_KG,
  PROCESSED_REFERENCE_BAG_WEIGHT_KG,
} from '../inventory/rules'
import {
  addProcessingOutputSchema,
  calculateProcessingCost,
  createProcessingRunSchema,
} from './rules'
import type { StockState } from '@prisma/client'

export type ProcessingOutputType = 'KERNEL' | 'HUSK'

function safeRevalidatePath(path: string) {
  try {
    revalidatePath(path)
  } catch {
    // Safe fallback when executed outside of an active HTTP request context (e.g. tests)
  }
}

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  processingId?: string
}

class ProcessingValidationError extends Error {}

function getSafeProcessingError(err: unknown, fallback: string): string {
  if (err instanceof ProcessingValidationError) {
    return err.message
  }
  if (err instanceof Error && err.message.startsWith('Unauthorized:')) {
    return err.message
  }
  return fallback
}

async function generateProcessingNumber(tenantId: string): Promise<string> {
  const count = await db.processing.count({ where: { tenantId } })
  const nextNum = count + 1
  const padded = String(nextNum).padStart(5, '0')
  const candidate = `PR-${padded}`

  const existing = await db.processing.findFirst({
    where: { tenantId, processingNumber: candidate },
  })

  if (existing) {
    return `PR-${Date.now().toString().slice(-6)}`
  }

  return candidate
}

export async function createProcessingRunAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    sourceStockId: (formData.get('sourceStockId') as string) || '',
    inputQuantityKg: formData.get('inputQuantityKg'),
    millType: (formData.get('millType') as 'OWN_MILL' | 'MONTHLY_RENTED_MILL' | 'EXTERNAL_MILL') || 'OWN_MILL',
    externalMillContactId: (formData.get('externalMillContactId') as string) || undefined,
    externalMillName: (formData.get('externalMillName') as string) || undefined,
    processingRatePerBag: formData.get('processingRatePerBag') || undefined,
    processingDate: (formData.get('processingDate') as string) || '',
    status: (formData.get('status') as 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED') || 'IN_PROGRESS',
    notes: (formData.get('notes') as string) || undefined,
  }

  const validated = createProcessingRunSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const data = validated.data

  const sourceStock = await db.stock.findFirst({
    where: { id: data.sourceStockId, tenantId: context.tenantId },
  })

  if (!sourceStock) {
    return { error: 'Selected raw stock lot was not found.' }
  }

  if (sourceStock.status !== 'RAW') {
    return { error: 'Processing can only be started from RAW stock.' }
  }

  const availableKg = Number(sourceStock.quantityKg)
  if (data.inputQuantityKg > availableKg) {
    return {
      error: `Input weight (${data.inputQuantityKg} kg) exceeds available raw stock (${availableKg} kg).`,
    }
  }

  // Lookup external mill contact if provided
  let resolvedMillName = data.externalMillName || null
  let resolvedContactId: string | null = null
  if (data.millType === 'EXTERNAL_MILL') {
    if (data.externalMillContactId) {
      const contact = await db.contact.findFirst({
        where: { id: data.externalMillContactId, tenantId: context.tenantId },
      })
      if (contact) {
        resolvedContactId = contact.id
        resolvedMillName = contact.name
      }
    }
    if (!resolvedMillName) {
      return { error: 'Please select an external mill contact or provide a mill name.' }
    }
  }

  const rawRefBagWeight = Number(sourceStock.referenceBagWeightKg) || DEFAULT_REFERENCE_BAG_WEIGHT_KG
  const inputEquivalentBags = calculateEquivalentBags(data.inputQuantityKg, rawRefBagWeight)
  const processingCost = calculateProcessingCost(
    inputEquivalentBags,
    data.millType === 'EXTERNAL_MILL' ? data.processingRatePerBag : null
  )

  let createdId = ''

  try {
    const processingNumber = await generateProcessingNumber(context.tenantId)
    const processingDate = new Date(data.processingDate)
    const ratePerBag =
      data.millType === 'EXTERNAL_MILL' && data.processingRatePerBag !== undefined
        ? Math.round(data.processingRatePerBag * 100) / 100
        : null

    await db.$transaction(async (tx) => {
      // Lock source raw stock row and verify non-negative availability atomically
      const lockedStock = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "stocks"
        WHERE id = ${data.sourceStockId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedStock.length === 0) {
        throw new ProcessingValidationError('Selected raw stock lot was not found.')
      }

      const freshStock = await tx.stock.findFirst({
        where: { id: data.sourceStockId, tenantId: context.tenantId },
      })
      if (!freshStock || freshStock.status !== 'RAW') {
        throw new ProcessingValidationError('Processing can only be started from RAW stock.')
      }
      if (data.inputQuantityKg > Number(freshStock.quantityKg)) {
        throw new ProcessingValidationError(
          `Input weight (${data.inputQuantityKg} kg) exceeds available raw stock (${Number(freshStock.quantityKg)} kg).`
        )
      }

      const run = await tx.processing.create({
        data: {
          tenantId: context.tenantId,
          processingNumber,
          processingDate,
          sourceStockId: data.sourceStockId,
          inputQuantityKg: data.inputQuantityKg,
          inputEquivalentBags,
          millType: data.millType,
          externalMillContactId: data.millType === 'EXTERNAL_MILL' ? resolvedContactId : null,
          externalMillName: data.millType === 'EXTERNAL_MILL' ? resolvedMillName : null,
          processingRatePerBag: ratePerBag,
          processingCost,
          status: data.status,
          notes: data.notes || null,
        },
      })

      createdId = run.id

      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'PROCESSING_CREATED',
        entityType: 'PROCESSING',
        entityId: run.id,
        entityCode: processingNumber,
        description: `Processing run ${processingNumber} created with ${data.inputQuantityKg} KG (${inputEquivalentBags} bags) input at ${data.millType}`,
        afterData: {
          processingNumber,
          millType: data.millType,
          inputQuantityKg: data.inputQuantityKg,
          status: data.status,
        },
      }, tx)
    })
  } catch (err) {
    console.error('Failed to create processing run:', err)
    return {
      error: getSafeProcessingError(
        err,
        'Failed to record processing run. Please check details and try again.'
      ),
    }
  }

  safeRevalidatePath('/processing')
  safeRevalidatePath('/stock')
  redirect(`/processing/${createdId}`)
}

export async function addProcessingOutputAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

  const rawData = {
    processingId: (formData.get('processingId') as string) || '',
    outputType: (formData.get('outputType') as 'KERNEL' | 'HUSK') || 'KERNEL',
    quality: (formData.get('quality') as string) || '',
    sizeGrade: (formData.get('sizeGrade') as string) || '',
    quantityKg: formData.get('quantityKg'),
    storageLocationId: (formData.get('storageLocationId') as string) || '',
  }

  const validated = addProcessingOutputSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const data = validated.data

  const run = await db.processing.findFirst({
    where: { id: data.processingId, tenantId: context.tenantId },
  })

  if (!run) {
    return { error: 'Processing run not found.' }
  }

  if (run.status === 'COMPLETED') {
    return { error: 'Cannot add outputs to a completed processing run.' }
  }

  // Confirmed Business Rule: Husk can ONLY be recorded for OWN_MILL.
  // For RENTED and EXTERNAL mills, the mill operator keeps the husk; we only receive kernels.
  if (data.outputType === 'HUSK' && run.millType !== 'OWN_MILL') {
    return {
      error: 'Husk output can only be recorded for OWN_MILL. Under rented and external mills, the mill operator retains the husk.',
    }
  }

  const equivalentBags = calculateEquivalentBags(data.quantityKg, PROCESSED_REFERENCE_BAG_WEIGHT_KG)

  try {
    await assertTenantOwnership(context.tenantId, {
      storageLocationId: data.storageLocationId,
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const createData: any = {
      tenantId: context.tenantId,
      processingId: data.processingId,
      outputType: data.outputType,
      quality: data.quality,
      sizeGrade: data.sizeGrade,
      quantityKg: data.quantityKg,
      equivalentBags,
      storageLocationId: data.storageLocationId,
    }

    await db.processingOutput.create({
      data: createData,
    })

    const parentRun = await db.processing.findFirst({
      where: { id: data.processingId, tenantId: context.tenantId },
      select: { processingNumber: true },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'PROCESSING_UPDATED',
      entityType: 'PROCESSING',
      entityId: data.processingId,
      entityCode: parentRun?.processingNumber,
      description: `Added ${data.outputType} output of ${data.quantityKg} KG (${equivalentBags} bags) to Processing Run ${parentRun?.processingNumber}`,
      afterData: {
        outputType: data.outputType,
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        quantityKg: data.quantityKg,
        equivalentBags,
      },
    })
  } catch (err) {
    console.error('Failed to add processing output:', err)
    return {
      error: getSafeProcessingError(
        err,
        'Failed to record processing output. Please try again.'
      ),
    }
  }

  safeRevalidatePath(`/processing/${data.processingId}`)
  return { success: true }
}

export async function deleteProcessingOutputAction(
  outputId: string,
  processingId: string
): Promise<ActionState> {
  const context = await getTenantContext()

  if (!outputId || !processingId) {
    return { error: 'Output ID and processing ID are required.' }
  }

  try {
    await db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "processings"
        WHERE id = ${processingId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (locked.length === 0) {
        throw new ProcessingValidationError('Processing run not found.')
      }

      const run = await tx.processing.findFirst({
        where: { id: processingId, tenantId: context.tenantId },
        select: { status: true },
      })

      if (!run || run.status === 'COMPLETED') {
        throw new ProcessingValidationError('Cannot modify outputs of a completed processing run.')
      }

      await tx.processingOutput.deleteMany({
        where: {
          id: outputId,
          processingId,
          tenantId: context.tenantId,
        },
      })
    })
  } catch (err) {
    console.error('Failed to delete output:', err)
    return { error: getSafeProcessingError(err, 'Failed to remove output.') }
  }

  safeRevalidatePath(`/processing/${processingId}`)
  return { success: true }
}

export async function completeProcessingRunAction(
  processingId: string
): Promise<ActionState> {
  const context = await getTenantContext()

  if (!processingId) {
    return { error: 'Processing run ID is required.' }
  }

  try {
    await db.$transaction(async (tx) => {
      // Lock the Processing run first so concurrent completion attempts serialize cleanly
      const lockedRun = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "processings"
        WHERE id = ${processingId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedRun.length === 0) {
        throw new ProcessingValidationError('Processing run not found.')
      }

      const currentRun = await tx.processing.findFirst({
        where: { id: processingId, tenantId: context.tenantId },
        include: {
          sourceStock: true,
          outputs: true,
        },
      })

      if (!currentRun) {
        throw new ProcessingValidationError('Processing run not found.')
      }

      if (currentRun.status === 'COMPLETED') {
        throw new ProcessingValidationError('This processing run is already completed.')
      }

      if (currentRun.outputs.length === 0) {
        throw new ProcessingValidationError('Please record at least one output grade before completing the run.')
      }

      // Lock the source Stock row so concurrent runs or sales cannot interleave
      const lockedStock = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "stocks"
        WHERE id = ${currentRun.sourceStockId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedStock.length === 0) {
        throw new ProcessingValidationError('Source raw stock lot was not found.')
      }

      // Re-claim run status atomically before mutating stock
      const claimedRun = await tx.processing.updateMany({
        where: {
          id: processingId,
          tenantId: context.tenantId,
          status: { not: 'COMPLETED' },
        },
        data: { status: 'COMPLETED' },
      })

      if (claimedRun.count !== 1) {
        throw new ProcessingValidationError('This processing run is already completed.')
      }

      const inputKg = Number(currentRun.inputQuantityKg)

      // 1. Deduct raw stock from source lot atomically (enforcing non-negative stock and concurrency safety)
      const deductionResult = await tx.stock.updateMany({
        where: {
          id: currentRun.sourceStockId,
          tenantId: context.tenantId,
          quantityKg: { gte: inputKg },
        },
        data: {
          quantityKg: { decrement: inputKg },
        },
      })

      if (deductionResult.count === 0) {
        throw new ProcessingValidationError(
          `Not enough raw stock available in this lot. Another operation may have consumed the stock.`
        )
      }

      const updatedSourceStock = await tx.stock.findUniqueOrThrow({
        where: { id: currentRun.sourceStockId },
        include: { sourcePurchase: true },
      })

      const rawRefBagWeight = Number(
        updatedSourceStock.referenceBagWeightKg ||
        updatedSourceStock.sourcePurchase?.referenceBagWeightKg ||
        DEFAULT_REFERENCE_BAG_WEIGHT_KG
      )

      const remainingBags = calculateEquivalentBags(
        Number(updatedSourceStock.quantityKg),
        rawRefBagWeight
      )

      await tx.stock.update({
        where: { id: currentRun.sourceStockId },
        data: {
          equivalentBags: remainingBags,
        },
      })

      // 2. Convert outputs into stock rows according to mill ownership rules
      for (const output of currentRun.outputs) {
        if ((output as { outputType?: string }).outputType === 'HUSK') {
          // Strictly only OWN_MILL receives and creates HUSK stock
          if (currentRun.millType === 'OWN_MILL') {
            await tx.stock.create({
              data: {
                tenantId: context.tenantId,
                storageLocationId: output.storageLocationId,
                variety: currentRun.sourceStock.variety,
                quality: output.quality,
                sizeGrade: output.sizeGrade,
                quantityKg: output.quantityKg,
                equivalentBags: output.equivalentBags,
                referenceBagWeightKg: PROCESSED_REFERENCE_BAG_WEIGHT_KG,
                status: 'HUSK' as StockState,
                sourceProcessingOutputId: output.id,
                notes: `Husk by-product produced from Processing Run ${currentRun.processingNumber}`,
              },
            })
          }
          // For rented and external mills, do NOT create stock for husk
        } else {
          await tx.stock.create({
            data: {
              tenantId: context.tenantId,
              storageLocationId: output.storageLocationId,
              variety: currentRun.sourceStock.variety,
              quality: output.quality,
              sizeGrade: output.sizeGrade,
              quantityKg: output.quantityKg,
              equivalentBags: output.equivalentBags,
              referenceBagWeightKg: PROCESSED_REFERENCE_BAG_WEIGHT_KG,
              status: 'PROCESSED',
              sourceProcessingOutputId: output.id,
              notes: `Produced from Processing Run ${currentRun.processingNumber}`,
            },
          })
        }
      }

      // 3. Audit Log
      await recordAuditLog({
        tenantId: context.tenantId,
        action: 'STATUS_CHANGED',
        entityType: 'PROCESSING',
        entityId: processingId,
        entityCode: currentRun.processingNumber,
        description: `Processing run ${currentRun.processingNumber} completed. Consumed ${currentRun.inputQuantityKg} KG raw stock. Produced ${currentRun.outputs.length} outputs.`,
        beforeData: { status: currentRun.status },
        afterData: { status: 'COMPLETED', outputsCount: currentRun.outputs.length },
      }, tx)
    },
    { maxWait: 15000, timeout: 30000 }
  )
  } catch (err) {
    console.error('Failed to complete processing run:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to complete processing run. Please try again.',
    }
  }

  safeRevalidatePath(`/processing/${processingId}`)
  safeRevalidatePath('/processing')
  safeRevalidatePath('/stock')
  safeRevalidatePath('/money')
  safeRevalidatePath('/expenses')
  safeRevalidatePath('/')
  return { success: true }
}
