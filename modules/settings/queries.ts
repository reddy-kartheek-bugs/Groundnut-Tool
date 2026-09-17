import { db } from '@/lib/db'

export const DEFAULT_RAW_REF_WEIGHT = 43
export const DEFAULT_PROCESSED_REF_WEIGHT = 50

export async function getReferenceBagWeights(): Promise<{
  rawBagWeightKg: number
  processedBagWeightKg: number
}> {
  try {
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
