'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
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

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  processingId?: string
}

async function generateProcessingNumber(): Promise<string> {
  const count = await db.processing.count()
  const nextNum = count + 1
  const padded = String(nextNum).padStart(5, '0')
  const candidate = `PR-${padded}`

  const existing = await db.processing.findUnique({
    where: { processingNumber: candidate },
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
  await requireAuth()

  const rawData = {
    sourceStockId: (formData.get('sourceStockId') as string) || '',
    inputQuantityKg: formData.get('inputQuantityKg'),
    millType: (formData.get('millType') as 'OWN_MILL' | 'MONTHLY_RENTED_MILL' | 'EXTERNAL_MILL') || 'OWN_MILL',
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

  const sourceStock = await db.stock.findUnique({
    where: { id: data.sourceStockId },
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

  const inputEquivalentBags = calculateEquivalentBags(data.inputQuantityKg, DEFAULT_REFERENCE_BAG_WEIGHT_KG)
  const processingCost = calculateProcessingCost(
    inputEquivalentBags,
    data.millType === 'EXTERNAL_MILL' ? data.processingRatePerBag : null
  )

  let createdId = ''

  try {
    const processingNumber = await generateProcessingNumber()
    const processingDate = new Date(data.processingDate)

    const run = await db.processing.create({
      data: {
        processingNumber,
        processingDate,
        sourceStockId: data.sourceStockId,
        inputQuantityKg: data.inputQuantityKg,
        inputEquivalentBags,
        millType: data.millType,
        externalMillName: data.millType === 'EXTERNAL_MILL' ? data.externalMillName : null,
        processingRatePerBag: data.millType === 'EXTERNAL_MILL' ? data.processingRatePerBag : null,
        processingCost,
        status: data.status,
        notes: data.notes || null,
      },
    })

    createdId = run.id
  } catch (err) {
    console.error('Failed to create processing run:', err)
    return {
      error: 'Failed to record processing run. Please check details and try again.',
    }
  }

  revalidatePath('/processing')
  revalidatePath('/stock')
  redirect(`/processing/${createdId}`)
}

export async function addProcessingOutputAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  await requireAuth()

  const rawData = {
    processingId: (formData.get('processingId') as string) || '',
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

  const run = await db.processing.findUnique({
    where: { id: data.processingId },
  })

  if (!run) {
    return { error: 'Processing run not found.' }
  }

  if (run.status === 'COMPLETED') {
    return { error: 'Cannot add outputs to a completed processing run.' }
  }

  const equivalentBags = calculateEquivalentBags(data.quantityKg, PROCESSED_REFERENCE_BAG_WEIGHT_KG)

  try {
    await db.processingOutput.create({
      data: {
        processingId: data.processingId,
        quality: data.quality,
        sizeGrade: data.sizeGrade,
        quantityKg: data.quantityKg,
        equivalentBags,
        storageLocationId: data.storageLocationId,
      },
    })
  } catch (err) {
    console.error('Failed to add processing output:', err)
    return {
      error: 'Failed to record processing output. Please try again.',
    }
  }

  revalidatePath(`/processing/${data.processingId}`)
  return { success: true }
}

export async function deleteProcessingOutputAction(
  outputId: string,
  processingId: string
): Promise<ActionState> {
  await requireAuth()

  const run = await db.processing.findUnique({
    where: { id: processingId },
  })

  if (!run || run.status === 'COMPLETED') {
    return { error: 'Cannot modify outputs of a completed processing run.' }
  }

  try {
    await db.processingOutput.delete({
      where: { id: outputId },
    })
  } catch (err) {
    console.error('Failed to delete output:', err)
    return { error: 'Failed to remove output.' }
  }

  revalidatePath(`/processing/${processingId}`)
  return { success: true }
}

export async function completeProcessingRunAction(
  processingId: string
): Promise<ActionState> {
  await requireAuth()

  try {
    await db.$transaction(async (tx) => {
      const currentRun = await tx.processing.findUnique({
        where: { id: processingId },
        include: {
          sourceStock: true,
          outputs: true,
        },
      })

      if (!currentRun) {
        throw new Error('Processing run not found.')
      }

      if (currentRun.status === 'COMPLETED') {
        throw new Error('This processing run is already completed.')
      }

      if (currentRun.outputs.length === 0) {
        throw new Error('Please record at least one output grade before completing the run.')
      }

      const inputKg = Number(currentRun.inputQuantityKg)
      const availableKg = Number(currentRun.sourceStock.quantityKg)

      if (inputKg > availableKg) {
        throw new Error(
          `Not enough raw stock available in this lot. Available: ${availableKg} kg, Required: ${inputKg} kg.`
        )
      }

      // 1. Deduct raw stock from source lot atomically (enforcing non-negative stock and concurrency safety)
      const deductionResult = await tx.stock.updateMany({
        where: {
          id: currentRun.sourceStockId,
          quantityKg: { gte: inputKg },
        },
        data: {
          quantityKg: { decrement: inputKg },
        },
      })

      if (deductionResult.count === 0) {
        throw new Error(
          `Not enough raw stock available in this lot. Another operation may have consumed the stock.`
        )
      }

      const updatedSourceStock = await tx.stock.findUniqueOrThrow({
        where: { id: currentRun.sourceStockId },
      })

      const remainingBags = calculateEquivalentBags(
        Number(updatedSourceStock.quantityKg),
        DEFAULT_REFERENCE_BAG_WEIGHT_KG
      )

      await tx.stock.update({
        where: { id: currentRun.sourceStockId },
        data: {
          equivalentBags: remainingBags,
        },
      })

      // 2. Convert each output into PROCESSED stock rows
      for (const output of currentRun.outputs) {
        await tx.stock.create({
          data: {
            storageLocationId: output.storageLocationId,
            variety: currentRun.sourceStock.variety,
            quality: output.quality,
            sizeGrade: output.sizeGrade,
            quantityKg: output.quantityKg,
            equivalentBags: output.equivalentBags,
            status: 'PROCESSED',
            sourceProcessingOutputId: output.id,
            notes: `Produced from Processing Run ${currentRun.processingNumber}`,
          },
        })
      }

      // 3. Mark processing run COMPLETED
      await tx.processing.update({
        where: { id: processingId },
        data: { status: 'COMPLETED' },
      })

      // 4. If EXTERNAL mill and has processingCost > 0: auto-create PAY_SUPPLIER task
      if (
        currentRun.millType === 'EXTERNAL_MILL' &&
        currentRun.processingCost &&
        Number(currentRun.processingCost) > 0
      ) {
        const cost = Number(currentRun.processingCost)
        const millName = currentRun.externalMillName || 'External Mill'
        const dueDate = new Date()
        dueDate.setDate(dueDate.getDate() + 7)

        // Check if task already exists
        const existingTask = await tx.task.findFirst({
          where: {
            taskType: 'PAY_SUPPLIER',
            title: { contains: currentRun.processingNumber },
          },
        })

        if (!existingTask) {
          await tx.task.create({
            data: {
              title: `Pay milling fee ₹${cost.toLocaleString('en-IN')} to ${millName} (${currentRun.processingNumber})`,
              description: `Milling charges for ${currentRun.inputEquivalentBags} bags processed at ${millName}`,
              taskType: 'PAY_SUPPLIER',
              dueDate,
              priority: 'HIGH',
              status: 'PENDING',
              notes: `External milling run ${currentRun.processingNumber} completed on ${new Date().toLocaleDateString('en-IN')}`,
            },
          })
        }
      }
    },
    { maxWait: 15000, timeout: 30000 }
  )
  } catch (err) {
    console.error('Failed to complete processing run:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to complete processing run. Please try again.',
    }
  }

  revalidatePath(`/processing/${processingId}`)
  revalidatePath('/processing')
  revalidatePath('/stock')
  revalidatePath('/money')
  revalidatePath('/expenses')
  revalidatePath('/')
  return { success: true }
}
