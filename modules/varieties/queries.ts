import { db } from '@/lib/db'
import { ensureDefaultVarieties } from './seeds'
import { VarietyItem, VarietyUsageStats } from './types'

export async function getVarieties(options?: {
  activeOnly?: boolean
  tenantId?: string | null
}): Promise<VarietyItem[]> {
  try {
    let resolvedTenantId = options?.tenantId?.trim() || ''
    if (!resolvedTenantId) {
      const { getTenantContext } = await import('@/lib/tenant')
      resolvedTenantId = (await getTenantContext()).tenantId
    }

    await ensureDefaultVarieties(resolvedTenantId)

    const whereClause: Record<string, unknown> = {
      tenantId: resolvedTenantId,
    }
    if (options?.activeOnly) {
      whereClause.isActive = true
    }

    const records = await db.variety.findMany({
      where: whereClause,
      orderBy: [{ isDefault: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    })

    return records.map((r) => ({
      id: r.id,
      tenantId: r.tenantId,
      name: r.name,
      code: r.code,
      description: r.description,
      isDefault: r.isDefault,
      isActive: r.isActive,
      sortOrder: r.sortOrder,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }))
  } catch (err) {
    console.error('Error fetching varieties:', err)
    return []
  }
}

export async function getVarietyUsageStats(
  tenantId?: string | null
): Promise<Record<string, VarietyUsageStats>> {
  try {
    let resolvedTenantId = tenantId?.trim() || ''
    if (!resolvedTenantId) {
      const { getTenantContext } = await import('@/lib/tenant')
      resolvedTenantId = (await getTenantContext()).tenantId
    }
    const whereTenant = { tenantId: resolvedTenantId }

    const [purchases, stocks] = await Promise.all([
      db.purchase.findMany({
        where: whereTenant,
        select: {
          variety: true,
          totalWeightKg: true,
        },
      }),
      db.stock.findMany({
        where: {
          ...whereTenant,
          quantityKg: { gt: 0 },
        },
        select: {
          variety: true,
          quantityKg: true,
          equivalentBags: true,
        },
      }),
    ])

    const statsMap: Record<string, VarietyUsageStats> = {}

    for (const p of purchases) {
      const v = p.variety.trim()
      if (!statsMap[v]) {
        statsMap[v] = {
          varietyName: v,
          totalPurchasedKg: 0,
          totalPurchasesCount: 0,
          currentStockKg: 0,
          currentStockBags: 0,
        }
      }
      statsMap[v].totalPurchasesCount += 1
      statsMap[v].totalPurchasedKg += Number(p.totalWeightKg)
    }

    for (const s of stocks) {
      const v = s.variety.trim()
      if (!statsMap[v]) {
        statsMap[v] = {
          varietyName: v,
          totalPurchasedKg: 0,
          totalPurchasesCount: 0,
          currentStockKg: 0,
          currentStockBags: 0,
        }
      }
      statsMap[v].currentStockKg += Number(s.quantityKg)
      statsMap[v].currentStockBags += Number(s.equivalentBags)
    }

    return statsMap
  } catch (err) {
    console.error('Error calculating variety usage stats:', err)
    return {}
  }
}

