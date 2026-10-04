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
    let huskKg = 0
    let huskBags = 0

    loc.stocks.forEach((s: Stock) => {
      const kg = Number(s.quantityKg)
      const bags = Number(s.equivalentBags)
      if ((s.status as string) === 'RAW') {
        rawKg += kg
        rawBags += bags
      } else if ((s.status as string) === 'HUSK') {
        huskKg += kg
        huskBags += bags
      } else {
        processedKg += kg
        processedBags += bags
      }
    })

    const serializedStocks = loc.stocks.map((s: Stock) => ({
      ...s,
      quantityKg: Number(s.quantityKg),
      equivalentBags: Number(s.equivalentBags),
      referenceBagWeightKg: s.referenceBagWeightKg ? Number(s.referenceBagWeightKg) : (s.status === 'RAW' ? 43 : 50),
    }))

    return {
      ...loc,
      stocks: serializedStocks,
      rawKg: Math.round(rawKg * 1000) / 1000,
      rawBags: Math.round(rawBags * 100) / 100,
      processedKg: Math.round(processedKg * 1000) / 1000,
      processedBags: Math.round(processedBags * 100) / 100,
      huskKg: Math.round(huskKg * 1000) / 1000,
      huskBags: Math.round(huskBags * 100) / 100,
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
  let huskKg = 0
  let huskBags = 0

  const stocks = location.stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)
    if ((s.status as string) === 'RAW') {
      rawKg += kg
      rawBags += bags
    } else if ((s.status as string) === 'HUSK') {
      huskKg += kg
      huskBags += bags
    } else {
      processedKg += kg
      processedBags += bags
    }
    return {
      ...s,
      quantityKg: kg,
      equivalentBags: bags,
      referenceBagWeightKg: s.referenceBagWeightKg ? Number(s.referenceBagWeightKg) : (s.status === 'RAW' ? 43 : 50),
    }
  })

  return {
    ...location,
    stocks,
    rawKg: Math.round(rawKg * 1000) / 1000,
    rawBags: Math.round(rawBags * 100) / 100,
    processedKg: Math.round(processedKg * 1000) / 1000,
    processedBags: Math.round(processedBags * 100) / 100,
    huskKg: Math.round(huskKg * 1000) / 1000,
    huskBags: Math.round(huskBags * 100) / 100,
  }
}

export interface StockSummaryItem {
  id: string
  storageLocationId: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  quantityKg: number
  equivalentBags: number
  referenceBagWeightKg?: number | null
  status: string
  notes: string | null
  createdAt: Date
  updatedAt: Date
  storageLocation: { id: string; name: string }
  sourcePurchaseId?: string | null
  sourcePurchase?: { purchaseNumber: string; supplier?: { name: string } | null } | null
  sourceProcessingOutputId?: string | null
  sourceProcessingOutput?: { id: string; processingId: string; processing?: { processingNumber: string } } | null
}

export async function getStockSummary() {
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
  let totalHuskKg = 0
  let totalHuskBags = 0

  const formattedStocks = stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)

    if ((s.status as string) === 'RAW') {
      totalRawKg += kg
      totalRawBags += bags
    } else if ((s.status as string) === 'HUSK') {
      totalHuskKg += kg
      totalHuskBags += bags
    } else {
      totalProcessedKg += kg
      totalProcessedBags += bags
    }

    return {
      ...s,
      quantityKg: kg,
      equivalentBags: bags,
      referenceBagWeightKg: s.referenceBagWeightKg ? Number(s.referenceBagWeightKg) : (s.status === 'RAW' ? 43 : 50),
    }
  })

  return {
    stocks: formattedStocks,
    totalRawKg: Math.round(totalRawKg * 1000) / 1000,
    totalRawBags: Math.round(totalRawBags * 100) / 100,
    totalProcessedKg: Math.round(totalProcessedKg * 1000) / 1000,
    totalProcessedBags: Math.round(totalProcessedBags * 100) / 100,
    totalHuskKg: Math.round(totalHuskKg * 1000) / 1000,
    totalHuskBags: Math.round(totalHuskBags * 100) / 100,
  }
}

export async function getAvailableRawStock() {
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
    referenceBagWeightKg: s.referenceBagWeightKg ? Number(s.referenceBagWeightKg) : 43,
  }))
}

export interface StockMovementItem {
  id: string
  movementDate: Date
  sourceLocationId: string
  destinationLocationId: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: string
  quantityKg: number
  equivalentBags: number
  reason: string | null
  userName: string
  sourceLocation: { id: string; name: string }
  destinationLocation: { id: string; name: string }
}

export async function getStockMovements(limit = 50): Promise<StockMovementItem[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const delegate = (db as any).stockMovement
  const movements = await delegate.findMany({
    take: limit,
    orderBy: [{ movementDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      sourceLocation: { select: { id: true, name: true } },
      destinationLocation: { select: { id: true, name: true } },
    },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return movements.map((m: any) => ({
    ...m,
    quantityKg: Number(m.quantityKg),
    equivalentBags: Number(m.equivalentBags),
  }))
}

export interface StockAdjustmentItem {
  id: string
  adjustmentDate: Date
  stockId: string
  adjustmentType: string
  quantityKg: number
  equivalentBags: number
  reason: string
  userName: string
  stock: {
    id: string
    variety: string
    quality: string | null
    status: string
    storageLocation: { name: string }
  }
}

export async function getStockAdjustments(limit = 50): Promise<StockAdjustmentItem[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const delegate = (db as any).stockAdjustment
  const adjustments = await delegate.findMany({
    take: limit,
    orderBy: [{ adjustmentDate: 'desc' }, { createdAt: 'desc' }],
    include: {
      stock: {
        select: {
          id: true,
          variety: true,
          quality: true,
          status: true,
          storageLocation: { select: { name: true } },
        },
      },
    },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return adjustments.map((a: any) => ({
    ...a,
    quantityKg: Number(a.quantityKg),
    equivalentBags: Number(a.equivalentBags),
  }))
}

export type {
  MarketPriceItem,
  LotValuation,
  ValuedStockItem,
  InventoryValuationSummary,
  MarketPriceHistoryFilter,
} from './valuation'

export {
  getMarketPrices,
  getInventoryValuation,
  getMarketPriceHistory,
  getCurrentEffectiveMarketPrices,
  findApplicableMarketPrice,
  calculateLotValuation,
} from './valuation'
