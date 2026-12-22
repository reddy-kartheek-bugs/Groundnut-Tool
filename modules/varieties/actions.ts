'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { getTenantContext, requireTenantAdmin } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'

export type VarietyActionState = {
  error?: string
  success?: boolean
  variety?: {
    id: string
    name: string
    code: string | null
    isDefault: boolean
  }
}

export async function createVarietyAction(
  prevState: VarietyActionState | null,
  formData: FormData
): Promise<VarietyActionState> {
  try {
    const context = await getTenantContext()

    const name = (formData.get('name') as string)?.trim()
    const code = (formData.get('code') as string)?.trim() || null
    const description = (formData.get('description') as string)?.trim() || null
    const isDefault = formData.get('isDefault') === 'true' || formData.get('isDefault') === 'on'

    if (!name || name.length < 2) {
      return { error: 'Variety name must be at least 2 characters.' }
    }

    // Check duplicate name for tenant
    const existing = await db.variety.findFirst({
      where: {
        tenantId: context.tenantId,
        name: { equals: name, mode: 'insensitive' },
      },
    })

    if (existing) {
      if (!existing.isActive) {
        // Re-activate if was archived
        const updated = await db.variety.update({
          where: { id: existing.id },
          data: {
            isActive: true,
            code: code || existing.code,
            description: description || existing.description,
            isDefault: isDefault ? true : existing.isDefault,
          },
        })
        revalidatePath('/settings/varieties')
        revalidatePath('/purchases/new')
        revalidatePath('/stock')
        return {
          success: true,
          variety: {
            id: updated.id,
            name: updated.name,
            code: updated.code,
            isDefault: updated.isDefault,
          },
        }
      }
      return { error: `Variety "${name}" already exists.` }
    }

    // If setting as default, clear any existing default
    if (isDefault) {
      await db.variety.updateMany({
        where: { tenantId: context.tenantId, isDefault: true },
        data: { isDefault: false },
      })
    }

    const created = await db.variety.create({
      data: {
        tenantId: context.tenantId,
        name,
        code,
        description,
        isDefault,
        isActive: true,
        sortOrder: 50,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: 'CREATE',
      entityType: 'VARIETY',
      entityId: created.id,
      entityCode: created.code || created.name,
      description: `Created groundnut variety: ${created.name}${created.code ? ` (${created.code})` : ''}`,
      afterData: {
        name: created.name,
        code: created.code,
        isDefault: created.isDefault,
      },
    })

    revalidatePath('/settings/varieties')
    revalidatePath('/purchases/new')
    revalidatePath('/stock')
    revalidatePath('/')

    return {
      success: true,
      variety: {
        id: created.id,
        name: created.name,
        code: created.code,
        isDefault: created.isDefault,
      },
    }
  } catch (err) {
    console.error('Error creating variety:', err)
    return {
      error:
        err instanceof Error && err.message.startsWith('Unauthorized:')
          ? err.message
          : 'Failed to create variety.',
    }
  }
}

export async function updateVarietyAction(
  prevState: VarietyActionState | null,
  formData: FormData
): Promise<VarietyActionState> {
  try {
    const context = await requireTenantAdmin()

    const id = formData.get('id') as string
    const name = (formData.get('name') as string)?.trim()
    const code = (formData.get('code') as string)?.trim() || null
    const description = (formData.get('description') as string)?.trim() || null
    const isDefault = formData.get('isDefault') === 'true' || formData.get('isDefault') === 'on'
    const isActive = formData.get('isActive') !== 'false'

    if (!id) {
      return { error: 'Variety ID is required.' }
    }

    if (!name || name.length < 2) {
      return { error: 'Variety name must be at least 2 characters.' }
    }

    const existing = await db.variety.findFirst({
      where: { id, tenantId: context.tenantId },
    })

    if (!existing) {
      return { error: 'Variety not found in your business.' }
    }

    // Check duplicate name on another record
    const duplicate = await db.variety.findFirst({
      where: {
        tenantId: context.tenantId,
        name: { equals: name, mode: 'insensitive' },
        NOT: { id },
      },
    })

    if (duplicate) {
      return { error: `Another variety with name "${name}" already exists.` }
    }

    if (isDefault && !existing.isDefault) {
      await db.variety.updateMany({
        where: { tenantId: context.tenantId, isDefault: true },
        data: { isDefault: false },
      })
    }

    const updated = await db.variety.update({
      where: { id: existing.id, tenantId: context.tenantId },
      data: {
        name,
        code,
        description,
        isDefault,
        isActive,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: 'UPDATE',
      entityType: 'VARIETY',
      entityId: updated.id,
      entityCode: updated.code || updated.name,
      description: `Updated groundnut variety: ${updated.name}`,
      beforeData: {
        name: existing.name,
        code: existing.code,
        isDefault: existing.isDefault,
        isActive: existing.isActive,
      },
      afterData: {
        name: updated.name,
        code: updated.code,
        isDefault: updated.isDefault,
        isActive: updated.isActive,
      },
    })

    revalidatePath('/settings/varieties')
    revalidatePath('/purchases/new')
    revalidatePath('/stock')
    revalidatePath('/')

    return {
      success: true,
      variety: {
        id: updated.id,
        name: updated.name,
        code: updated.code,
        isDefault: updated.isDefault,
      },
    }
  } catch (err) {
    console.error('Error updating variety:', err)
    return {
      error:
        err instanceof Error && err.message.startsWith('Unauthorized:')
          ? err.message
          : 'Failed to update variety.',
    }
  }
}

export async function setDefaultVarietyAction(varietyId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    const context = await requireTenantAdmin()

    const existing = await db.variety.findFirst({
      where: { id: varietyId, tenantId: context.tenantId },
      select: { id: true },
    })
    if (!existing) {
      return { error: 'Variety not found in your business.' }
    }

    await db.$transaction([
      db.variety.updateMany({
        where: { tenantId: context.tenantId, isDefault: true },
        data: { isDefault: false },
      }),
      db.variety.updateMany({
        where: { id: varietyId, tenantId: context.tenantId },
        data: { isDefault: true, isActive: true },
      }),
    ])

    revalidatePath('/settings/varieties')
    revalidatePath('/purchases/new')
    return { success: true }
  } catch (err) {
    console.error('Error setting default variety:', err)
    return {
      error:
        err instanceof Error && err.message.startsWith('Unauthorized:')
          ? err.message
          : 'Failed to set default variety.',
    }
  }
}

export async function toggleVarietyStatusAction(
  varietyId: string,
  isActive: boolean
): Promise<{ success?: boolean; error?: string }> {
  try {
    const context = await requireTenantAdmin()

    const result = await db.variety.updateMany({
      where: { id: varietyId, tenantId: context.tenantId },
      data: { isActive },
    })
    if (result.count === 0) {
      return { error: 'Variety not found in your business.' }
    }

    revalidatePath('/settings/varieties')
    revalidatePath('/purchases/new')
    revalidatePath('/stock')
    return { success: true }
  } catch (err) {
    console.error('Error toggling variety status:', err)
    return {
      error:
        err instanceof Error && err.message.startsWith('Unauthorized:')
          ? err.message
          : 'Failed to toggle variety status.',
    }
  }
}

