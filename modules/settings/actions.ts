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

  if (!Number.isFinite(rawBagWeightKg) || rawBagWeightKg <= 0 || rawBagWeightKg > 500) {
    return { error: 'Raw reference bag weight must be between 0.1 and 500 KG.' }
  }

  if (!Number.isFinite(processedBagWeightKg) || processedBagWeightKg <= 0 || processedBagWeightKg > 500) {
    return { error: 'Processed reference bag weight must be between 0.1 and 500 KG.' }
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

export async function updateTenantUpiSettingsAction(
  prevState: SettingsActionState | null,
  formData: FormData
): Promise<SettingsActionState> {
  const context = await requireTenantAdmin()

  const rawUpiId = ((formData.get('upiId') as string) || '').trim()
  const rawPayeeName = ((formData.get('upiPayeeName') as string) || '').trim()

  if (rawUpiId) {
    // VPA format: username@bank (e.g. sriganesh@oksbi, 9848012345@ybl)
    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/
    if (!upiRegex.test(rawUpiId)) {
      return { error: 'Please enter a valid UPI ID (e.g. yourname@bank or 9848012345@ybl).' }
    }
  }

  try {
    await db.tenant.update({
      where: { id: context.tenantId },
      data: {
        upiId: rawUpiId || null,
        upiPayeeName: rawPayeeName || null,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: 'UPDATE',
      entityType: 'SETTINGS',
      entityCode: 'UPI_SETTINGS',
      description: rawUpiId
        ? `UPI payment settings updated: ${rawUpiId} (${rawPayeeName || 'Default Name'})`
        : 'UPI payment settings cleared',
      afterData: {
        upiId: rawUpiId || null,
        upiPayeeName: rawPayeeName || null,
      },
    })

    revalidatePath('/settings')
    revalidatePath('/sales')

    return { success: true }
  } catch (error) {
    console.error('Error updating tenant UPI settings:', error)
    return { error: 'Failed to save UPI payment settings. Please try again.' }
  }
}
