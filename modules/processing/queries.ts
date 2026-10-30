import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
import { Prisma, ProcessingStatus } from '@prisma/client'

export async function getProcessingRuns(statusFilter?: string) {
  const context = await getTenantContext()
  const where: Prisma.ProcessingWhereInput = {
    tenantId: context.tenantId,
  }
  if (statusFilter && statusFilter !== 'ALL') {
    where.status = statusFilter as ProcessingStatus
  }

  const runs = await db.processing.findMany({
    where,
    include: {
      sourceStock: {
        include: {
          storageLocation: { select: { name: true } },
          sourcePurchase: { select: { purchaseNumber: true, supplier: { select: { name: true } } } },
        },
      },
      outputs: {
        include: {
          storageLocation: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return runs.map((run) => {
    let totalOutputKg = 0
    let totalOutputBags = 0
    run.outputs.forEach((o) => {
      totalOutputKg += Number(o.quantityKg)
      totalOutputBags += Number(o.equivalentBags)
    })

    return {
      ...run,
      inputQuantityKg: Number(run.inputQuantityKg),
      inputEquivalentBags: Number(run.inputEquivalentBags),
      processingRatePerBag: run.processingRatePerBag ? Number(run.processingRatePerBag) : null,
      processingCost: run.processingCost ? Number(run.processingCost) : null,
      sourceStock: {
        ...run.sourceStock,
        quantityKg: Number(run.sourceStock.quantityKg),
        equivalentBags: Number(run.sourceStock.equivalentBags),
      },
      totalOutputKg: Math.round(totalOutputKg * 1000) / 1000,
      totalOutputBags: Math.round(totalOutputBags * 100) / 100,
      outputCount: run.outputs.length,
    }
  })
}

export async function getProcessingRunById(id: string) {
  const context = await getTenantContext()
  const run = await db.processing.findFirst({
    where: { id, tenantId: context.tenantId },
    include: {
      sourceStock: {
        include: {
          storageLocation: { select: { name: true } },
          sourcePurchase: { select: { purchaseNumber: true, supplier: { select: { name: true } } } },
        },
      },
      outputs: {
        include: {
          storageLocation: { select: { name: true } },
          stocks: { select: { id: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!run) return null

  let totalOutputKg = 0
  let totalOutputBags = 0

  const outputs = run.outputs.map((o) => {
    const kg = Number(o.quantityKg)
    const bags = Number(o.equivalentBags)
    totalOutputKg += kg
    totalOutputBags += bags
    return {
      ...o,
      quantityKg: kg,
      equivalentBags: bags,
      stockId: o.stocks?.[0]?.id || null,
    }
  })

  return {
    ...run,
    inputQuantityKg: Number(run.inputQuantityKg),
    inputEquivalentBags: Number(run.inputEquivalentBags),
    processingRatePerBag: run.processingRatePerBag ? Number(run.processingRatePerBag) : null,
    processingCost: run.processingCost ? Number(run.processingCost) : null,
    sourceStock: {
      ...run.sourceStock,
      quantityKg: Number(run.sourceStock.quantityKg),
      equivalentBags: Number(run.sourceStock.equivalentBags),
    },
    outputs,
    totalOutputKg: Math.round(totalOutputKg * 1000) / 1000,
    totalOutputBags: Math.round(totalOutputBags * 100) / 100,
  }
}
