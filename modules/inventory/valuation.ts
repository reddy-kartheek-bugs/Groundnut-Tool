import { db } from '@/lib/db'
import { StockState } from '@prisma/client'
import { getTenantContext } from '@/lib/tenant'
import {
  RAW_REFERENCE_BAG_WEIGHT_KG,
  PROCESSED_REFERENCE_BAG_WEIGHT_KG,
} from './rules'

export interface MarketPriceItem {
  id: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  stockState: StockState
  minPricePerBag: number
  maxPricePerBag: number
  effectiveDate: Date
  notes?: string | null
  userId?: string | null
  userName?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface LotValuation {
  hasPrice: boolean
  minRatePerBag: number | null
  maxRatePerBag: number | null
  minRatePerKg: number | null
  maxRatePerKg: number | null
  minValuation: number | null
  maxValuation: number | null
  avgValuation: number | null
  applicablePrice: MarketPriceItem | null
}

export interface ValuedStockItem extends LotValuation {
  stockId: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: StockState
  quantityKg: number
  equivalentBags: number
  storageLocation: string
  storageLocationId: string
  sourcePurchaseId?: string | null
  sourceProcessingOutputId?: string | null
}

export interface InventoryValuationSummary {
  totalMinValuation: number
  totalMaxValuation: number
  totalAvgValuation: number
  totalUnsoldKg: number
  totalUnsoldBags: number
  valuedBags: number
  unvaluedBags: number
  valuedLotsCount: number
  unvaluedLotsCount: number
  asOfDate: Date
  items: ValuedStockItem[]
}

export interface MarketPriceHistoryFilter {
  stockState?: StockState | 'ALL'
  variety?: string
  quality?: string
  sizeGrade?: string
  startDate?: string
  endDate?: string
  search?: string
  page?: number
  limit?: number
}

function normalize(val?: string | null): string {
  return (val || '').trim().toLowerCase()
}

/**
 * Deterministically find the latest applicable market price for a given stock lot.
 * Hierarchical matching:
 * 1. Exact match on variety, quality, and sizeGrade
 * 2. Exact match on variety and quality (where market price has no sizeGrade specified)
 * 3. Match on variety alone (where market price has neither quality nor sizeGrade specified)
 * Candidate records are filtered by effectiveDate <= asOfDate, ordered by effectiveDate DESC, createdAt DESC.
 */
export function findApplicableMarketPrice(
  marketPrices: MarketPriceItem[],
  criteria: {
    stockState: StockState
    variety: string
    quality?: string | null
    sizeGrade?: string | null
    asOfDate?: Date
  }
): MarketPriceItem | null {
  const asOf = criteria.asOfDate || new Date()
  const targetVariety = normalize(criteria.variety)
  const targetQuality = normalize(criteria.quality)
  const targetSize = normalize(criteria.sizeGrade)

  // Filter candidates valid as of date matching stockState and variety
  const candidates = marketPrices.filter((p) => {
    if (new Date(p.effectiveDate) > asOf) return false
    if (p.stockState !== criteria.stockState) return false
    if (normalize(p.variety) !== targetVariety) return false
    return true
  })

  if (candidates.length === 0) return null

  // Sort candidate list by effectiveDate DESC, createdAt DESC, id DESC
  const sorted = [...candidates].sort((a, b) => {
    const timeDiff = new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime()
    if (timeDiff !== 0) return timeDiff
    const createdDiff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    if (createdDiff !== 0) return createdDiff
    return b.id.localeCompare(a.id)
  })

  // Level 1: Match variety + quality + sizeGrade
  if (targetQuality || targetSize) {
    const exactMatch = sorted.find((p) => {
      const pQual = normalize(p.quality)
      const pSize = normalize(p.sizeGrade)
      return pQual === targetQuality && pSize === targetSize
    })
    if (exactMatch) return exactMatch
  }

  // Level 2: Match variety + quality (with general/unspecified sizeGrade on market price)
  if (targetQuality) {
    const qualityMatch = sorted.find((p) => {
      const pQual = normalize(p.quality)
      const pSize = normalize(p.sizeGrade)
      return pQual === targetQuality && !pSize
    })
    if (qualityMatch) return qualityMatch
  }

  // Level 3: Fallback match variety alone (where market price specifies neither quality nor size)
  const generalMatch = sorted.find((p) => !normalize(p.quality) && !normalize(p.sizeGrade))
  if (generalMatch) return generalMatch

  // If RAW or HUSK, or if lot has no quality, return latest matching variety record if quality wasn't strictly required
  if (criteria.stockState === 'RAW' || criteria.stockState === 'HUSK' || !targetQuality) {
    const anyVarietyMatch = sorted.find((p) => !normalize(p.sizeGrade))
    if (anyVarietyMatch) return anyVarietyMatch
    return sorted[0] || null
  }

  return null
}

/**
 * Authoritative single valuation calculation for any unsold stock lot.
 * Multiplies equivalent bags by min and max price ranges.
 * If market price is unavailable, leaves valuation null to avoid guessing or fabricating numbers.
 */
export function calculateLotValuation(params: {
  quantityKg: number
  equivalentBags: number
  stockState: StockState
  marketPrice: MarketPriceItem | null
  referenceBagWeightKg?: number
}): LotValuation {
  const { quantityKg, equivalentBags, stockState, marketPrice } = params

  if (!marketPrice || quantityKg <= 0 || equivalentBags <= 0) {
    return {
      hasPrice: false,
      minRatePerBag: null,
      maxRatePerBag: null,
      minRatePerKg: null,
      maxRatePerKg: null,
      minValuation: null,
      maxValuation: null,
      avgValuation: null,
      applicablePrice: null,
    }
  }

  const minRatePerBag = Number(marketPrice.minPricePerBag)
  const maxRatePerBag = Number(marketPrice.maxPricePerBag)

  const refWeight =
    params.referenceBagWeightKg && params.referenceBagWeightKg > 0
      ? params.referenceBagWeightKg
      : stockState === 'RAW'
        ? RAW_REFERENCE_BAG_WEIGHT_KG
        : PROCESSED_REFERENCE_BAG_WEIGHT_KG

  const minValuation = Math.round(equivalentBags * minRatePerBag * 100) / 100
  const maxValuation = Math.round(equivalentBags * maxRatePerBag * 100) / 100
  const avgValuation = Math.round(((minValuation + maxValuation) / 2) * 100) / 100

  const minRatePerKg = Math.round((minRatePerBag / refWeight) * 100) / 100
  const maxRatePerKg = Math.round((maxRatePerBag / refWeight) * 100) / 100

  return {
    hasPrice: true,
    minRatePerBag,
    maxRatePerBag,
    minRatePerKg,
    maxRatePerKg,
    minValuation,
    maxValuation,
    avgValuation,
    applicablePrice: marketPrice,
  }
}

/**
 * Fetch raw market prices from DB and cast properly.
 */
export async function getMarketPrices(limit = 100, overrideTenantId?: string): Promise<MarketPriceItem[]> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId

  const prices = await db.marketPrice.findMany({
    where: { tenantId },
    take: limit,
    orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
  })

  return prices.map((p) => ({
    id: p.id,
    variety: p.variety,
    quality: p.quality,
    sizeGrade: p.sizeGrade,
    stockState: p.stockState,
    minPricePerBag: Number(p.minPricePerBag),
    maxPricePerBag: Number(p.maxPricePerBag),
    effectiveDate: p.effectiveDate,
    notes: p.notes,
    userId: p.userId,
    userName: p.userName,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }))
}

/**
 * Fetch distinct current market prices (the latest applicable record for each active variety/quality/sizeGrade/stockState).
 */
export async function getCurrentEffectiveMarketPrices(asOfDate?: Date, overrideTenantId?: string): Promise<MarketPriceItem[]> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const asOf = asOfDate || new Date()
  const allPrices = await db.marketPrice.findMany({
    where: {
      tenantId,
      effectiveDate: { lte: asOf },
    },
    orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
  })

  // Deduplicate by distinct pricing key
  const seen = new Set<string>()
  const distinctCurrent: MarketPriceItem[] = []

  for (const p of allPrices) {
    const key = [
      p.stockState,
      normalize(p.variety),
      normalize(p.quality),
      normalize(p.sizeGrade),
    ].join('::')

    if (!seen.has(key)) {
      seen.add(key)
      distinctCurrent.push({
        id: p.id,
        variety: p.variety,
        quality: p.quality,
        sizeGrade: p.sizeGrade,
        stockState: p.stockState,
        minPricePerBag: Number(p.minPricePerBag),
        maxPricePerBag: Number(p.maxPricePerBag),
        effectiveDate: p.effectiveDate,
        notes: p.notes,
        userId: p.userId,
        userName: p.userName,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })
    }
  }

  return distinctCurrent
}

/**
 * Query historical market prices with filtering and pagination.
 */
export async function getMarketPriceHistory(filters: MarketPriceHistoryFilter = {}, overrideTenantId?: string) {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const page = Math.max(1, filters.page || 1)
  const limit = Math.max(1, Math.min(100, filters.limit || 20))
  const skip = (page - 1) * limit

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    tenantId,
  }

  if (filters.stockState && filters.stockState !== 'ALL') {
    where.stockState = filters.stockState
  }

  if (filters.variety && filters.variety.trim()) {
    where.variety = { contains: filters.variety.trim(), mode: 'insensitive' }
  }

  if (filters.quality && filters.quality.trim()) {
    where.quality = { contains: filters.quality.trim(), mode: 'insensitive' }
  }

  if (filters.sizeGrade && filters.sizeGrade.trim()) {
    where.sizeGrade = { contains: filters.sizeGrade.trim(), mode: 'insensitive' }
  }

  if (filters.startDate || filters.endDate) {
    where.effectiveDate = {}
    if (filters.startDate) {
      where.effectiveDate.gte = new Date(filters.startDate)
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate)
      end.setHours(23, 59, 59, 999)
      where.effectiveDate.lte = end
    }
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim()
    where.OR = [
      { variety: { contains: q, mode: 'insensitive' } },
      { quality: { contains: q, mode: 'insensitive' } },
      { sizeGrade: { contains: q, mode: 'insensitive' } },
      { notes: { contains: q, mode: 'insensitive' } },
      { userName: { contains: q, mode: 'insensitive' } },
    ]
  }

  const [totalCount, records] = await Promise.all([
    db.marketPrice.count({ where }),
    db.marketPrice.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
    }),
  ])

  const items: MarketPriceItem[] = records.map((p) => ({
    id: p.id,
    variety: p.variety,
    quality: p.quality,
    sizeGrade: p.sizeGrade,
    stockState: p.stockState,
    minPricePerBag: Number(p.minPricePerBag),
    maxPricePerBag: Number(p.maxPricePerBag),
    effectiveDate: p.effectiveDate,
    notes: p.notes,
    userId: p.userId,
    userName: p.userName,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }))

  const totalPages = Math.ceil(totalCount / limit) || 1

  return {
    items,
    totalCount,
    page,
    totalPages,
  }
}

/**
 * Authoritative unsold inventory valuation service for active godown stock.
 */
export async function getInventoryValuation(asOfDate?: Date, overrideTenantId?: string): Promise<InventoryValuationSummary> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const asOf = asOfDate || new Date()

  const [activeStocks, marketPrices] = await Promise.all([
    db.stock.findMany({
      where: { tenantId, quantityKg: { gt: 0 } },
      include: {
        storageLocation: { select: { id: true, name: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    }),
    db.marketPrice.findMany({
      where: { tenantId, effectiveDate: { lte: asOf } },
      orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
    }),
  ])

  const formattedMarketPrices: MarketPriceItem[] = marketPrices.map((p) => ({
    id: p.id,
    variety: p.variety,
    quality: p.quality,
    sizeGrade: p.sizeGrade,
    stockState: p.stockState,
    minPricePerBag: Number(p.minPricePerBag),
    maxPricePerBag: Number(p.maxPricePerBag),
    effectiveDate: p.effectiveDate,
    notes: p.notes,
    userId: p.userId,
    userName: p.userName,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }))

  let totalMinValuation = 0
  let totalMaxValuation = 0
  let totalAvgValuation = 0
  let totalUnsoldKg = 0
  let totalUnsoldBags = 0
  let valuedBags = 0
  let unvaluedBags = 0
  let valuedLotsCount = 0
  let unvaluedLotsCount = 0

  const items: ValuedStockItem[] = activeStocks.map((stock) => {
    const quantityKg = Number(stock.quantityKg)
    const equivalentBags = Number(stock.equivalentBags)
    totalUnsoldKg += quantityKg
    totalUnsoldBags += equivalentBags

    const applicablePrice = findApplicableMarketPrice(formattedMarketPrices, {
      stockState: stock.status,
      variety: stock.variety,
      quality: stock.quality,
      sizeGrade: stock.sizeGrade,
      asOfDate: asOf,
    })

    const valuation = calculateLotValuation({
      quantityKg,
      equivalentBags,
      stockState: stock.status,
      marketPrice: applicablePrice,
      referenceBagWeightKg: stock.referenceBagWeightKg ? Number(stock.referenceBagWeightKg) : undefined,
    })

    if (valuation.hasPrice && valuation.minValuation !== null && valuation.maxValuation !== null) {
      totalMinValuation += valuation.minValuation
      totalMaxValuation += valuation.maxValuation
      totalAvgValuation += valuation.avgValuation || 0
      valuedBags += equivalentBags
      valuedLotsCount++
    } else {
      unvaluedBags += equivalentBags
      unvaluedLotsCount++
    }

    return {
      stockId: stock.id,
      variety: stock.variety,
      quality: stock.quality,
      sizeGrade: stock.sizeGrade,
      status: stock.status,
      quantityKg,
      equivalentBags,
      storageLocation: stock.storageLocation?.name || 'Godown',
      storageLocationId: stock.storageLocationId,
      sourcePurchaseId: stock.sourcePurchaseId,
      sourceProcessingOutputId: stock.sourceProcessingOutputId,
      ...valuation,
    }
  })

  return {
    totalMinValuation: Math.round(totalMinValuation * 100) / 100,
    totalMaxValuation: Math.round(totalMaxValuation * 100) / 100,
    totalAvgValuation: Math.round(totalAvgValuation * 100) / 100,
    totalUnsoldKg: Math.round(totalUnsoldKg * 1000) / 1000,
    totalUnsoldBags: Math.round(totalUnsoldBags * 10000) / 10000,
    valuedBags: Math.round(valuedBags * 100) / 100,
    unvaluedBags: Math.round(unvaluedBags * 100) / 100,
    valuedLotsCount,
    unvaluedLotsCount,
    asOfDate: asOf,
    items,
  }
}
