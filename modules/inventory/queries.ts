import { db } from '@/lib/db'
import { StorageLocation, Stock } from '@prisma/client'

export async function syncExistingPurchasesToStock() {
  let defaultLoc = await db.storageLocation.findFirst()
  if (!defaultLoc) {
    defaultLoc = await db.storageLocation.create({
      data: {
        name: 'Main Room 1',
        description: 'Primary storage room for raw and processed groundnut stock',
      },
    })
  }

  const unlinkedPurchases = await db.purchase.findMany({
    where: {
      stocks: {
        none: {},
      },
    },
    include: {
      supplier: { select: { name: true } },
    },
  })

  for (const p of unlinkedPurchases) {
    const locId = p.storageLocationId || defaultLoc.id

    if (!p.storageLocationId) {
      await db.purchase.update({
        where: { id: p.id },
        data: { storageLocationId: locId },
      })
    }

    await db.stock.create({
      data: {
        storageLocationId: locId,
        variety: p.variety,
        quantityKg: p.totalWeightKg,
        equivalentBags: p.equivalentBags,
        status: p.stockState,
        sourcePurchaseId: p.id,
        notes: `Purchased via ${p.purchaseNumber} from ${p.supplier?.name || 'Supplier'}`,
      },
    })
  }

  return defaultLoc
}

export async function ensureDefaultStorageLocation() {
  return await syncExistingPurchasesToStock()
}

export async function getStorageLocations() {
  await ensureDefaultStorageLocation()
  
  const locations = await db.storageLocation.findMany({
    include: {
      stocks: {
        where: {
          quantityKg: { gt: 0 },
        },
      },
    },
    orderBy: { name: 'asc' },
  })

  return locations.map((loc: StorageLocation & { stocks: Stock[] }) => {
    let rawKg = 0
    let rawBags = 0
    let processedKg = 0
    let processedBags = 0

    loc.stocks.forEach((s: Stock) => {
      const kg = Number(s.quantityKg)
      const bags = Number(s.equivalentBags)
      if (s.status === 'RAW') {
        rawKg += kg
        rawBags += bags
      } else {
        processedKg += kg
        processedBags += bags
      }
    })

    const serializedStocks = loc.stocks.map((s: Stock) => ({
      ...s,
      quantityKg: Number(s.quantityKg),
      equivalentBags: Number(s.equivalentBags),
    }))

    return {
      ...loc,
      stocks: serializedStocks,
      rawKg: Math.round(rawKg * 1000) / 1000,
      rawBags: Math.round(rawBags * 100) / 100,
      processedKg: Math.round(processedKg * 1000) / 1000,
      processedBags: Math.round(processedBags * 100) / 100,
      itemCount: loc.stocks.length,
    }
  })
}

export async function getStorageLocationById(id: string) {
  const location = await db.storageLocation.findUnique({
    where: { id },
    include: {
      stocks: {
        where: { quantityKg: { gt: 0 } },
        include: {
          sourcePurchase: {
            select: { purchaseNumber: true, supplier: { select: { name: true } } },
          },
          sourceProcessingOutput: {
            select: { processing: { select: { processingNumber: true } } },
          },
        },
        orderBy: { updatedAt: 'desc' },
      },
    },
  })

  if (!location) return null

  let rawKg = 0
  let rawBags = 0
  let processedKg = 0
  let processedBags = 0

  const stocks = location.stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)
    if (s.status === 'RAW') {
      rawKg += kg
      rawBags += bags
    } else {
      processedKg += kg
      processedBags += bags
    }
    return {
      ...s,
      quantityKg: kg,
      equivalentBags: bags,
    }
  })

  return {
    ...location,
    stocks,
    rawKg: Math.round(rawKg * 1000) / 1000,
    rawBags: Math.round(rawBags * 100) / 100,
    processedKg: Math.round(processedKg * 1000) / 1000,
    processedBags: Math.round(processedBags * 100) / 100,
  }
}

export async function getStockSummary() {
  await ensureDefaultStorageLocation()

  const stocks = await db.stock.findMany({
    where: {
      quantityKg: { gt: 0 },
    },
    include: {
      storageLocation: { select: { id: true, name: true } },
      sourcePurchase: { select: { purchaseNumber: true, supplier: { select: { name: true } } } },
      sourceProcessingOutput: {
        select: {
          id: true,
          processingId: true,
          processing: { select: { processingNumber: true } },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  let totalRawKg = 0
  let totalRawBags = 0
  let totalProcessedKg = 0
  let totalProcessedBags = 0

  const formattedStocks = stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)

    if (s.status === 'RAW') {
      totalRawKg += kg
      totalRawBags += bags
    } else {
      totalProcessedKg += kg
      totalProcessedBags += bags
    }

    return {
      ...s,
      quantityKg: kg,
      equivalentBags: bags,
    }
  })

  return {
    stocks: formattedStocks,
    totalRawKg: Math.round(totalRawKg * 1000) / 1000,
    totalRawBags: Math.round(totalRawBags * 100) / 100,
    totalProcessedKg: Math.round(totalProcessedKg * 1000) / 1000,
    totalProcessedBags: Math.round(totalProcessedBags * 100) / 100,
  }
}

export async function getAvailableRawStock() {
  await ensureDefaultStorageLocation()
  const rawStocks = await db.stock.findMany({
    where: {
      status: 'RAW',
      quantityKg: { gt: 0 },
    },
    include: {
      storageLocation: { select: { id: true, name: true } },
      sourcePurchase: {
        select: {
          purchaseNumber: true,
          supplier: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return rawStocks.map((s) => ({
    ...s,
    quantityKg: Number(s.quantityKg),
    equivalentBags: Number(s.equivalentBags),
  }))
}
