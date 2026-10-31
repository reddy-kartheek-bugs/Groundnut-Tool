import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'

export const DEFAULT_RAW_REF_WEIGHT = 43
export const DEFAULT_PROCESSED_REF_WEIGHT = 50

export async function getReferenceBagWeights(): Promise<{
  rawBagWeightKg: number
  processedBagWeightKg: number
}> {
  try {
    const context = await getTenantContext()
    const tenant = await db.tenant.findUnique({
      where: { id: context.tenantId },
      select: {
        rawBagWeightKg: true,
        processedBagWeightKg: true,
      },
    })

    if (tenant) {
      const raw = Number(tenant.rawBagWeightKg)
      const proc = Number(tenant.processedBagWeightKg)
      return {
        rawBagWeightKg: isNaN(raw) || raw <= 0 ? DEFAULT_RAW_REF_WEIGHT : raw,
        processedBagWeightKg: isNaN(proc) || proc <= 0 ? DEFAULT_PROCESSED_REF_WEIGHT : proc,
      }
    }

    const [rawSetting, processedSetting] = await Promise.all([
      db.systemSetting.findUnique({ where: { key: 'RAW_REFERENCE_BAG_WEIGHT_KG' } }),
      db.systemSetting.findUnique({ where: { key: 'PROCESSED_REFERENCE_BAG_WEIGHT_KG' } }),
    ])

    const rawBagWeightKg = rawSetting ? parseFloat(rawSetting.value) : DEFAULT_RAW_REF_WEIGHT
    const processedBagWeightKg = processedSetting
      ? parseFloat(processedSetting.value)
      : DEFAULT_PROCESSED_REF_WEIGHT

    return {
      rawBagWeightKg: isNaN(rawBagWeightKg) || rawBagWeightKg <= 0 ? DEFAULT_RAW_REF_WEIGHT : rawBagWeightKg,
      processedBagWeightKg:
        isNaN(processedBagWeightKg) || processedBagWeightKg <= 0
          ? DEFAULT_PROCESSED_REF_WEIGHT
          : processedBagWeightKg,
    }
  } catch (error) {
    console.error('Error fetching reference bag weights:', error)
    return {
      rawBagWeightKg: DEFAULT_RAW_REF_WEIGHT,
      processedBagWeightKg: DEFAULT_PROCESSED_REF_WEIGHT,
    }
  }
}

export async function getLowStockThresholdBags(): Promise<number | null> {
  try {
    const context = await getTenantContext()
    const tenant = await db.tenant.findUnique({
      where: { id: context.tenantId },
      select: { lowStockThresholdBags: true },
    })
    return tenant?.lowStockThresholdBags ?? null
  } catch {
    return null
  }
}

export async function getTenantUpiSettings(): Promise<{
  upiId: string | null
  upiPayeeName: string | null
}> {
  try {
    const context = await getTenantContext()
    const tenant = await db.tenant.findUnique({
      where: { id: context.tenantId },
      select: {
        upiId: true,
        upiPayeeName: true,
        name: true,
      },
    })
    return {
      upiId: tenant?.upiId ?? null,
      upiPayeeName: tenant?.upiPayeeName ?? tenant?.name ?? null,
    }
  } catch (error) {
    console.error('Error fetching tenant UPI settings:', error)
    return { upiId: null, upiPayeeName: null }
  }
}
