'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getTenantContext, requireTenantAdmin } from '@/lib/tenant'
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

class InventoryValidationError extends Error {}

function getSafeInventoryError(err: unknown, fallback: string): string {
  if (err instanceof InventoryValidationError) {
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
}

export async function createStorageLocationAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await getTenantContext()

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

  const existing = await db.storageLocation.findFirst({
    where: { name: data.name, tenantId: context.tenantId },
  })

  if (existing) {
    return {
      error: `Storage location "${data.name}" already exists in your business.`,
    }
  }

  try {
    await db.storageLocation.create({
      data: {
        tenantId: context.tenantId,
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
  const context = await getTenantContext()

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
      // Lock source stock lot for update to serialize concurrent moves/sales
      const lockedSource = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "stocks"
        WHERE id = ${stockId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedSource.length === 0) {
        throw new InventoryValidationError('Selected stock lot not found in your business.')
      }

      const sourceStock = await tx.stock.findFirst({
        where: { id: stockId, tenantId: context.tenantId },
        include: { storageLocation: true },
      })

      if (!sourceStock) {
        throw new InventoryValidationError('Selected stock lot not found in your business.')
      }

      if (sourceStock.storageLocationId === destinationLocationId) {
        throw new InventoryValidationError('Source and destination storage rooms cannot be identical.')
      }

      const destLocation = await tx.storageLocation.findFirst({
        where: { id: destinationLocationId, tenantId: context.tenantId },
      })
      if (!destLocation) {
        throw new InventoryValidationError('Destination storage room not found in your business.')
      }

      const availableKg = Number(sourceStock.quantityKg)
      if (quantityKg > availableKg) {
        throw new InventoryValidationError(
          `Insufficient stock in ${sourceStock.storageLocation.name}. Available: ${availableKg.toLocaleString('en-IN')} kg, Requested: ${quantityKg.toLocaleString('en-IN')} kg.`
        )
      }

      // Atomic conditional decrement to eliminate race conditions
      const decrementResult = await tx.stock.updateMany({
        where: {
          id: sourceStock.id,
          tenantId: context.tenantId,
          quantityKg: { gte: quantityKg },
        },
        data: {
          quantityKg: { decrement: quantityKg },
        },
      })

      if (decrementResult.count === 0) {
        throw new InventoryValidationError('Stock transfer failed due to concurrent modification. Please retry.')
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

      // Find or create matching stock row at destination (lock if existing)
      const destExisting = await tx.stock.findFirst({
        where: {
          tenantId: context.tenantId,
          storageLocationId: destinationLocationId,
          variety: sourceStock.variety,
          quality: sourceStock.quality,
          sizeGrade: sourceStock.sizeGrade,
          status: sourceStock.status,
        },
      })

      const movedBags = calculateEquivalentBags(quantityKg, refWeight)

      if (destExisting) {
        await tx.$queryRaw`
          SELECT id FROM "stocks"
          WHERE id = ${destExisting.id} AND tenant_id = ${context.tenantId}
          FOR UPDATE
        `
        await tx.stock.update({
          where: { id: destExisting.id },
          data: {
            quantityKg: { increment: quantityKg },
          },
        })
        const refreshedDest = await tx.stock.findUniqueOrThrow({ where: { id: destExisting.id } })
        const destRefWeight = Number(refreshedDest.referenceBagWeightKg || refWeight)
        await tx.stock.update({
          where: { id: destExisting.id },
          data: {
            equivalentBags: calculateEquivalentBags(Number(refreshedDest.quantityKg), destRefWeight),
            referenceBagWeightKg: destRefWeight,
          },
        })
      } else {
        await tx.stock.create({
          data: {
            tenantId: context.tenantId,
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

      // Record movement audit log
      await tx.stockMovement.create({
        data: {
          tenantId: context.tenantId,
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
          userId: context.userId,
          userName: context.userName,
        },
      })

      await recordAuditLog({
        tenantId: context.tenantId,
        actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.role },
        action: 'STOCK_MOVEMENT',
        entityType: 'STOCK',
        entityId: sourceStock.id,
        entityCode: `${sourceStock.variety} [${sourceStock.status}]`,
        description: `Moved ${quantityKg} KG (${movedBags} bags) of ${sourceStock.variety} from ${sourceStock.storageLocation.name} to ${destLocation.name}. Reason: ${reason || 'Internal warehouse stock transfer'}`,
        beforeData: {
          fromLocation: sourceStock.storageLocation.name,
          quantityKg: Number(sourceStock.quantityKg),
        },
        afterData: {
          movedKg: quantityKg,
          toLocation: destLocation.name,
          remainingSourceKg: Number(updatedSource.quantityKg),
        },
      }, tx)
    })

    revalidatePath('/stock')
    return { success: true }
  } catch (err: unknown) {
    return { error: getSafeInventoryError(err, 'Failed to record stock movement.') }
  }
}

export async function adjustStockAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await requireTenantAdmin()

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
      const lockedStock = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "stocks"
        WHERE id = ${stockId} AND tenant_id = ${context.tenantId}
        FOR UPDATE
      `
      if (lockedStock.length === 0) {
        throw new InventoryValidationError('Stock lot not found in your business.')
      }

      const stock = await tx.stock.findFirst({
        where: { id: stockId, tenantId: context.tenantId },
        include: { storageLocation: true },
      })

      if (!stock) {
        throw new InventoryValidationError('Stock lot not found in your business.')
      }

      const refWeight = Number(
        stock.referenceBagWeightKg ||
          (stock.status === 'RAW' ? refWeights.rawBagWeightKg : refWeights.processedBagWeightKg)
      )
      const adjBags = calculateEquivalentBags(quantityKg, refWeight)

      if (adjustmentType === 'DECREASE') {
        const availableKg = Number(stock.quantityKg)
        if (quantityKg > availableKg) {
          throw new InventoryValidationError(
            `Adjustment would cause negative inventory in ${stock.storageLocation.name}. Current: ${availableKg} kg, Decrement: ${quantityKg} kg.`
          )
        }

        const res = await tx.stock.updateMany({
          where: {
            id: stock.id,
            tenantId: context.tenantId,
            quantityKg: { gte: quantityKg },
          },
          data: {
            quantityKg: { decrement: quantityKg },
          },
        })

        if (res.count === 0) {
          throw new InventoryValidationError('Stock adjustment failed due to concurrent modification.')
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

      await tx.stockAdjustment.create({
        data: {
          tenantId: context.tenantId,
          stockId: stock.id,
          adjustmentType,
          quantityKg,
          equivalentBags: adjBags,
          reason,
          userId: context.userId,
          userName: context.userName,
        },
      })

      await recordAuditLog({
        tenantId: context.tenantId,
        actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.role },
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
    return { error: getSafeInventoryError(err, 'Failed to adjust stock.') }
  }
}

export async function recordMarketPriceAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await requireTenantAdmin()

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
        tenantId: context.tenantId,
        variety: data.variety.trim(),
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        stockState: data.stockState,
        minPricePerBag: data.minPricePerBag,
        maxPricePerBag: data.maxPricePerBag,
        effectiveDate: new Date(data.effectiveDate),
        notes: data.notes,
        userId: context.userId,
        userName: context.userName,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.role },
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
    return { error: getSafeInventoryError(err, 'Failed to record market price.') }
  }
}

export async function updateMarketPriceAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await requireTenantAdmin()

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
    const existing = await db.marketPrice.findFirst({
      where: { id: data.id, tenantId: context.tenantId },
    })

    if (!existing) {
      return { error: 'Market price record not found in your business.' }
    }

    await db.marketPrice.update({
      where: { id: existing.id },
      data: {
        variety: data.variety.trim(),
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        stockState: data.stockState,
        minPricePerBag: data.minPricePerBag,
        maxPricePerBag: data.maxPricePerBag,
        effectiveDate: new Date(data.effectiveDate),
        notes: data.notes,
        userId: context.userId,
        userName: context.userName,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.role },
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
    return { error: getSafeInventoryError(err, 'Failed to update market price.') }
  }
}

export async function deleteMarketPriceAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  const context = await requireTenantAdmin()

  const id = formData.get('id') as string
  if (!id) {
    return { error: 'Price record ID is required.' }
  }

  try {
    const existing = await db.marketPrice.findFirst({
      where: { id, tenantId: context.tenantId },
    })

    if (!existing) {
      return { error: 'Market price record not found in your business.' }
    }

    await db.marketPrice.delete({
      where: { id: existing.id },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.role },
      action: 'DELETE',
      entityType: 'MARKET_PRICE',
      entityId: id,
      entityCode: `${existing.variety} [${existing.stockState}]`,
      description: `Market price record deleted for ${existing.variety}`,
      beforeData: existing,
    })

    revalidatePath('/stock')
    revalidatePath('/stock/market-prices')
    revalidatePath('/reports')
    revalidatePath('/')
    return { success: true }
  } catch (err: unknown) {
    return { error: getSafeInventoryError(err, 'Failed to delete market price.') }
  }
}
