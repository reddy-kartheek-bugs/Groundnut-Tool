'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireTenantAdmin } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'

export type SettingsActionState = {
  error?: string
  success?: boolean
}

export async function updateReferenceBagWeightsAction(
  prevState: SettingsActionState | null,
  formData: FormData
): Promise<SettingsActionState> {
  const context = await requireTenantAdmin()

  const rawBagWeightKg = parseFloat(formData.get('rawBagWeightKg') as string)
  const processedBagWeightKg = parseFloat(formData.get('processedBagWeightKg') as string)

  if (isNaN(rawBagWeightKg) || rawBagWeightKg <= 0) {
    return { error: 'Raw reference bag weight must be a positive number.' }
  }

  if (isNaN(processedBagWeightKg) || processedBagWeightKg <= 0) {
    return { error: 'Processed reference bag weight must be a positive number.' }
  }

  try {
    await db.tenant.update({
      where: { id: context.tenantId },
      data: {
        rawBagWeightKg,
        processedBagWeightKg,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: 'UPDATE',
      entityType: 'SETTINGS',
      entityCode: 'REFERENCE_BAG_WEIGHTS',
      description: `Reference bag weights updated: Raw ${rawBagWeightKg} KG, Processed ${processedBagWeightKg} KG`,
      afterData: {
        rawBagWeightKg,
        processedBagWeightKg,
      },
    })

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
