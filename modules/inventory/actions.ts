'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireAuth, requireAdmin } from '@/lib/auth'
import { recordAuditLog } from '@/modules/audit/service'
import {
  createStorageLocationSchema,
  recordStockMovementSchema,
  adjustStockSchema,
  marketPriceSchema,
  updateMarketPriceSchema,
  calculateEquivalentBags,
} from './rules'
import { getReferenceBagWeights } from '../settings/queries'

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
}

export async function createStorageLocationAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  await requireAuth()

  const rawData = {
    name: (formData.get('name') as string) || '',
    description: (formData.get('description') as string) || '',
  }

  const validated = createStorageLocationSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const data = validated.data

  const existing = await db.storageLocation.findUnique({
    where: { name: data.name },
  })

  if (existing) {
    return {
      error: `Storage location "${data.name}" already exists.`,
    }
  }

  try {
    await db.storageLocation.create({
      data: {
        name: data.name,
        description: data.description || null,
      },
    })
  } catch (err) {
    console.error('Failed to create storage location:', err)
    return {
      error: 'Failed to create storage location. Please try again.',
    }
  }

  revalidatePath('/stock')
  revalidatePath('/purchases/new')
  return { success: true }
}

export async function recordStockMovementAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAuth()

  const rawData = {
    stockId: (formData.get('stockId') as string) || '',
    destinationLocationId: (formData.get('destinationLocationId') as string) || '',
    quantityKg: formData.get('quantityKg'),
    reason: (formData.get('reason') as string) || '',
  }

  const validated = recordStockMovementSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const { stockId, destinationLocationId, quantityKg, reason } = validated.data

  try {
    const refWeights = await getReferenceBagWeights()

    await db.$transaction(async (tx) => {
      const sourceStock = await tx.stock.findUnique({
        where: { id: stockId },
        include: { storageLocation: true },
      })

      if (!sourceStock) {
        throw new Error('Selected stock lot not found.')
      }

      if (sourceStock.storageLocationId === destinationLocationId) {
        throw new Error('Source and destination storage rooms cannot be identical.')
      }

      const availableKg = Number(sourceStock.quantityKg)
      if (quantityKg > availableKg) {
        throw new Error(
          `Insufficient stock in ${sourceStock.storageLocation.name}. Available: ${availableKg.toLocaleString('en-IN')} kg, Requested: ${quantityKg.toLocaleString('en-IN')} kg.`
        )
      }

      // Atomic conditional decrement to eliminate race conditions
      const decrementResult = await tx.stock.updateMany({
        where: {
          id: sourceStock.id,
          quantityKg: { gte: quantityKg },
        },
        data: {
          quantityKg: { decrement: quantityKg },
        },
      })

      if (decrementResult.count === 0) {
        throw new Error('Stock transfer failed due to concurrent modification. Please retry.')
      }

      const refWeight = Number(
        sourceStock.referenceBagWeightKg ||
          (sourceStock.status === 'RAW' ? refWeights.rawBagWeightKg : refWeights.processedBagWeightKg)
      )

      // Recalculate source equivalent bags
      const updatedSource = await tx.stock.findUniqueOrThrow({ where: { id: sourceStock.id } })
      const updatedSourceBags = calculateEquivalentBags(Number(updatedSource.quantityKg), refWeight)
      await tx.stock.update({
        where: { id: sourceStock.id },
        data: { equivalentBags: updatedSourceBags },
      })

      // Find or create matching stock row at destination
      const destExisting = await tx.stock.findFirst({
        where: {
          storageLocationId: destinationLocationId,
          variety: sourceStock.variety,
          quality: sourceStock.quality,
          sizeGrade: sourceStock.sizeGrade,
          status: sourceStock.status,
        },
      })

      const movedBags = calculateEquivalentBags(quantityKg, refWeight)

      if (destExisting) {
        const newDestKg = Number(destExisting.quantityKg) + quantityKg
        const newDestBags = calculateEquivalentBags(newDestKg, refWeight)
        await tx.stock.update({
          where: { id: destExisting.id },
          data: {
            quantityKg: newDestKg,
            equivalentBags: newDestBags,
            referenceBagWeightKg: refWeight,
          },
        })
      } else {
        await tx.stock.create({
          data: {
            storageLocationId: destinationLocationId,
            variety: sourceStock.variety,
            quality: sourceStock.quality,
            sizeGrade: sourceStock.sizeGrade,
            status: sourceStock.status,
            quantityKg,
            equivalentBags: movedBags,
            referenceBagWeightKg: refWeight,
            sourcePurchaseId: sourceStock.sourcePurchaseId,
            sourceProcessingOutputId: sourceStock.sourceProcessingOutputId,
          },
        })
      }

      const destLocation = await tx.storageLocation.findUnique({
        where: { id: destinationLocationId },
      })

      // Record movement audit log
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (tx as any).stockMovement.create({
        data: {
          sourceLocationId: sourceStock.storageLocationId,
          destinationLocationId,
          stockId: sourceStock.id,
          variety: sourceStock.variety,
          quality: sourceStock.quality,
          sizeGrade: sourceStock.sizeGrade,
          status: sourceStock.status,
          quantityKg,
          equivalentBags: movedBags,
          reason: reason || 'Internal warehouse stock transfer',
          userId: session.userId,
          userName: session.name || session.email,
        },
      })

      await recordAuditLog({
        actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
        action: 'STOCK_MOVEMENT',
        entityType: 'STOCK',
        entityId: sourceStock.id,
        entityCode: `${sourceStock.variety} [${sourceStock.status}]`,
        description: `Moved ${quantityKg} KG (${movedBags} bags) of ${sourceStock.variety} from ${sourceStock.storageLocation.name} to ${destLocation?.name || 'Destination'}. Reason: ${reason || 'Internal warehouse stock transfer'}`,
        beforeData: {
          fromLocation: sourceStock.storageLocation.name,
          quantityKg: Number(sourceStock.quantityKg),
        },
        afterData: {
          movedKg: quantityKg,
          toLocation: destLocation?.name || 'Destination',
          remainingSourceKg: Number(updatedSource.quantityKg),
        },
      }, tx)
    })

    revalidatePath('/stock')
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to record stock movement.'
    return { error: message }
  }
}

export async function adjustStockAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAdmin()

  const rawData = {
    stockId: (formData.get('stockId') as string) || '',
    adjustmentType: formData.get('adjustmentType') as 'INCREASE' | 'DECREASE',
    quantityKg: formData.get('quantityKg'),
    reason: (formData.get('reason') as string) || '',
  }

  const validated = adjustStockSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const { stockId, adjustmentType, quantityKg, reason } = validated.data

  try {
    const refWeights = await getReferenceBagWeights()

    await db.$transaction(async (tx) => {
      const stock = await tx.stock.findUnique({
        where: { id: stockId },
        include: { storageLocation: true },
      })

      if (!stock) {
        throw new Error('Stock lot not found.')
      }

      const refWeight = Number(
        stock.referenceBagWeightKg ||
          (stock.status === 'RAW' ? refWeights.rawBagWeightKg : refWeights.processedBagWeightKg)
      )
      const adjBags = calculateEquivalentBags(quantityKg, refWeight)

      if (adjustmentType === 'DECREASE') {
        const availableKg = Number(stock.quantityKg)
        if (quantityKg > availableKg) {
          throw new Error(
            `Adjustment would cause negative inventory in ${stock.storageLocation.name}. Current: ${availableKg} kg, Decrement: ${quantityKg} kg.`
          )
        }

        const res = await tx.stock.updateMany({
          where: {
            id: stock.id,
            quantityKg: { gte: quantityKg },
          },
          data: {
            quantityKg: { decrement: quantityKg },
          },
        })

        if (res.count === 0) {
          throw new Error('Stock adjustment failed due to concurrent modification.')
        }
      } else {
        await tx.stock.update({
          where: { id: stock.id },
          data: {
            quantityKg: { increment: quantityKg },
          },
        })
      }

      const updated = await tx.stock.findUniqueOrThrow({ where: { id: stock.id } })
      const newBags = calculateEquivalentBags(Number(updated.quantityKg), refWeight)
      await tx.stock.update({
        where: { id: stock.id },
        data: { equivalentBags: newBags },
      })

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (tx as any).stockAdjustment.create({
        data: {
          stockId: stock.id,
          adjustmentType,
          quantityKg,
          equivalentBags: adjBags,
          reason,
          userId: session.userId,
          userName: session.name || session.email,
        },
      })

      await recordAuditLog({
        actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
        action: 'STOCK_MOVEMENT',
        entityType: 'STOCK',
        entityId: stock.id,
        entityCode: `${stock.variety} [${stock.status}]`,
        description: `Admin stock adjustment (${adjustmentType}) of ${quantityKg} KG in ${stock.storageLocation.name}. Reason: ${reason}`,
        beforeData: {
          quantityKg: Number(stock.quantityKg),
          equivalentBags: Number(stock.equivalentBags),
        },
        afterData: {
          adjustmentType,
          adjustedKg: quantityKg,
          newQuantityKg: Number(updated.quantityKg),
          newEquivalentBags: newBags,
          reason,
        },
      }, tx)
    })

    revalidatePath('/stock')
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to adjust stock.'
    return { error: message }
  }
}

export async function recordMarketPriceAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAdmin()

  const rawData = {
    variety: (formData.get('variety') as string) || '',
    quality: (formData.get('quality') as string) || '',
    sizeGrade: (formData.get('sizeGrade') as string) || '',
    stockState: (formData.get('stockState') as 'RAW' | 'PROCESSED' | 'HUSK') || 'PROCESSED',
    minPricePerBag: formData.get('minPricePerBag'),
    maxPricePerBag: formData.get('maxPricePerBag'),
    effectiveDate: (formData.get('effectiveDate') as string) || '',
    notes: (formData.get('notes') as string) || '',
  }

  const validated = marketPriceSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const data = validated.data

  try {
    const created = await db.marketPrice.create({
      data: {
        variety: data.variety.trim(),
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        stockState: data.stockState,
        minPricePerBag: data.minPricePerBag,
        maxPricePerBag: data.maxPricePerBag,
        effectiveDate: new Date(data.effectiveDate),
        notes: data.notes,
        userId: session.userId,
        userName: session.name || session.email,
      },
    })

    await recordAuditLog({
      actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
      action: 'MARKET_PRICE_CREATED',
      entityType: 'MARKET_PRICE',
      entityId: created.id,
      entityCode: `${data.variety} [${data.stockState}]`,
      description: `Market price recorded for ${data.variety} (${data.stockState}) [₹${data.minPricePerBag} - ₹${data.maxPricePerBag}/bag]`,
      afterData: {
        variety: data.variety,
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        stockState: data.stockState,
        minPricePerBag: data.minPricePerBag,
        maxPricePerBag: data.maxPricePerBag,
        effectiveDate: data.effectiveDate,
      },
    })

    revalidatePath('/stock')
    revalidatePath('/stock/market-prices')
    revalidatePath('/reports')
    revalidatePath('/')
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to record market price.'
    return { error: message }
  }
}

export async function updateMarketPriceAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAdmin()

  const rawData = {
    id: (formData.get('id') as string) || '',
    variety: (formData.get('variety') as string) || '',
    quality: (formData.get('quality') as string) || '',
    sizeGrade: (formData.get('sizeGrade') as string) || '',
    stockState: (formData.get('stockState') as 'RAW' | 'PROCESSED' | 'HUSK') || 'PROCESSED',
    minPricePerBag: formData.get('minPricePerBag'),
    maxPricePerBag: formData.get('maxPricePerBag'),
    effectiveDate: (formData.get('effectiveDate') as string) || '',
    notes: (formData.get('notes') as string) || '',
  }

  const validated = updateMarketPriceSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const data = validated.data

  try {
    const existing = await db.marketPrice.findUnique({
      where: { id: data.id },
    })

    if (!existing) {
      return { error: 'Market price record not found.' }
    }

    await db.marketPrice.update({
      where: { id: data.id },
      data: {
        variety: data.variety.trim(),
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        stockState: data.stockState,
        minPricePerBag: data.minPricePerBag,
        maxPricePerBag: data.maxPricePerBag,
        effectiveDate: new Date(data.effectiveDate),
        notes: data.notes,
        userId: session.userId,
        userName: session.name || session.email,
      },
    })

    await recordAuditLog({
      actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
      action: 'MARKET_PRICE_UPDATED',
      entityType: 'MARKET_PRICE',
      entityId: data.id,
      entityCode: `${data.variety} [${data.stockState}]`,
      description: `Market price updated for ${data.variety} [₹${data.minPricePerBag} - ₹${data.maxPricePerBag}/bag]`,
      beforeData: {
        minPricePerBag: Number(existing.minPricePerBag),
        maxPricePerBag: Number(existing.maxPricePerBag),
        effectiveDate: existing.effectiveDate,
      },
      afterData: {
        minPricePerBag: data.minPricePerBag,
        maxPricePerBag: data.maxPricePerBag,
        effectiveDate: data.effectiveDate,
      },
    })

    revalidatePath('/stock')
    revalidatePath('/stock/market-prices')
    revalidatePath('/reports')
    revalidatePath('/')
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update market price.'
    return { error: message }
  }
}

export async function deleteMarketPriceAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const session = await requireAdmin()

  const id = formData.get('id') as string
  if (!id) {
    return { error: 'Price record ID is required.' }
  }

  try {
    const existing = await db.marketPrice.findUnique({
      where: { id },
    })

    await db.marketPrice.delete({
      where: { id },
    })

    await recordAuditLog({
      actor: { id: session.userId, name: session.name, email: session.email, role: session.role },
      action: 'DELETE',
      entityType: 'MARKET_PRICE',
      entityId: id,
      entityCode: existing ? `${existing.variety} [${existing.stockState}]` : id,
      description: `Market price record deleted for ${existing?.variety || id}`,
      beforeData: existing
        ? {
            variety: existing.variety,
            stockState: existing.stockState,
            minPricePerBag: Number(existing.minPricePerBag),
            maxPricePerBag: Number(existing.maxPricePerBag),
          }
        : undefined,
    })

    revalidatePath('/stock')
    revalidatePath('/stock/market-prices')
    revalidatePath('/reports')
    revalidatePath('/')
    return { success: true }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete market price.'
    return { error: message }
  }
}
