'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

export type SettingsActionState = {
  error?: string
  success?: boolean
}

export async function updateReferenceBagWeightsAction(
  prevState: SettingsActionState | null,
  formData: FormData
): Promise<SettingsActionState> {
  await requireAdmin()

  const rawBagWeightKg = parseFloat(formData.get('rawBagWeightKg') as string)
  const processedBagWeightKg = parseFloat(formData.get('processedBagWeightKg') as string)

  if (isNaN(rawBagWeightKg) || rawBagWeightKg <= 0) {
    return { error: 'Raw reference bag weight must be a positive number.' }
  }

  if (isNaN(processedBagWeightKg) || processedBagWeightKg <= 0) {
    return { error: 'Processed reference bag weight must be a positive number.' }
  }

  try {
    await db.$transaction([
      db.systemSetting.upsert({
        where: { key: 'RAW_REFERENCE_BAG_WEIGHT_KG' },
        update: { value: rawBagWeightKg.toString() },
        create: { key: 'RAW_REFERENCE_BAG_WEIGHT_KG', value: rawBagWeightKg.toString() },
      }),
      db.systemSetting.upsert({
        where: { key: 'PROCESSED_REFERENCE_BAG_WEIGHT_KG' },
        update: { value: processedBagWeightKg.toString() },
        create: { key: 'PROCESSED_REFERENCE_BAG_WEIGHT_KG', value: processedBagWeightKg.toString() },
      }),
    ])

    revalidatePath('/settings')
    revalidatePath('/stock')
    revalidatePath('/purchases/new')
    revalidatePath('/sales/new')

    return { success: true }
  } catch (error) {
    console.error('Error updating reference bag weights:', error)
    return { error: 'Failed to save reference bag weights. Please try again.' }
  }
}
