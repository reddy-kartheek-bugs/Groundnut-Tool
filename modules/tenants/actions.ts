'use server'

import { revalidatePath } from 'next/cache'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { db } from '@/lib/db'
import { requirePlatformAdmin } from '@/lib/tenant'
import { recordAuditLog } from '@/modules/audit/service'
import { TenantStatus, Role } from '@prisma/client'

const createTenantSchema = z.object({
  name: z.string().min(2, 'Business name must be at least 2 characters').max(100),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug must only contain lowercase letters, numbers, and hyphens'),
  ownerName: z.string().min(2, 'Owner name must be at least 2 characters').max(100),
  ownerEmail: z.string().email('Please provide a valid email address'),
  ownerPhone: z.string().optional(),
  rawBagWeightKg: z.coerce.number().positive().default(43),
  processedBagWeightKg: z.coerce.number().positive().default(50),
  lowStockThresholdBags: z.coerce.number().int().positive().nullable().optional(),
})

export type CreateTenantState = {
  success?: boolean
  error?: string
  fieldErrors?: Record<string, string[]>
  tenantId?: string
  invitationToken?: string
  invitationUrl?: string
}

export async function createTenantAction(
  prevState: CreateTenantState | null,
  formData: FormData
): Promise<CreateTenantState> {
  const admin = await requirePlatformAdmin()

  const rawData = {
    name: (formData.get('name') as string) || '',
    slug: (formData.get('slug') as string) || '',
    ownerName: (formData.get('ownerName') as string) || '',
    ownerEmail: (formData.get('ownerEmail') as string) || '',
    ownerPhone: (formData.get('ownerPhone') as string) || '',
    rawBagWeightKg: formData.get('rawBagWeightKg') || 43,
    processedBagWeightKg: formData.get('processedBagWeightKg') || 50,
    lowStockThresholdBags: formData.get('lowStockThresholdBags') || null,
  }

  const parsed = createTenantSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      error: 'Please fix the errors in the tenant form.',
    }
  }

  const data = parsed.data
  const normalizedSlug = data.slug.toLowerCase().trim()
  const normalizedEmail = data.ownerEmail.toLowerCase().trim()
  const phone = data.ownerPhone?.trim() || null

  try {
    // Check slug collision
    const existingSlug = await db.tenant.findUnique({
      where: { slug: normalizedSlug },
    })

    if (existingSlug) {
      return {
        fieldErrors: { slug: ['This business slug is already taken. Please choose another.'] },
        error: 'Slug already taken.',
      }
    }

    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days expiration

    const result = await db.$transaction(async (tx) => {
      // 1. Create Tenant
      const tenantData: Record<string, unknown> = {
        name: data.name.trim(),
        slug: normalizedSlug,
        phone,
        status: TenantStatus.ACTIVE,
        rawBagWeightKg: data.rawBagWeightKg,
        processedBagWeightKg: data.processedBagWeightKg,
        lowStockThresholdBags: data.lowStockThresholdBags || null,
      }
      const tenant = await tx.tenant.create({
        data: tenantData as unknown as Parameters<typeof tx.tenant.create>[0]['data'],
      })

      // 2. Create Initial Owner Invitation
      const inviteData: Record<string, unknown> = {
        tenantId: tenant.id,
        email: normalizedEmail,
        name: data.ownerName.trim(),
        phone,
        role: Role.ADMIN,
        token,
        expiresAt,
      }
      const invitation = await tx.tenantInvitation.create({
        data: inviteData as unknown as Parameters<typeof tx.tenantInvitation.create>[0]['data'],
      })

      // 3. Create Default Storage Locations for the new tenant
      await tx.storageLocation.createMany({
        data: [
          { tenantId: tenant.id, name: 'Main Godown', description: 'Primary business warehouse' },
          { tenantId: tenant.id, name: 'Mill Shed', description: 'Processing mill area' },
        ],
      })

      // 4. Audit Log
      await recordAuditLog({
        tenantId: tenant.id,
        actor: { id: admin.userId, name: admin.name, email: admin.email, role: 'ADMIN' },
        action: 'CREATE',
        entityType: 'TENANT',
        entityId: tenant.id,
        entityCode: tenant.slug,
        description: `New tenant workspace "${tenant.name}" created by Platform Admin. Initial owner invitation dispatched to ${normalizedEmail}`,
        afterData: {
          name: tenant.name,
          slug: tenant.slug,
          ownerEmail: normalizedEmail,
          rawBagWeightKg: data.rawBagWeightKg,
          processedBagWeightKg: data.processedBagWeightKg,
        },
      }, tx)

      return { tenant, invitation }
    })

    revalidatePath('/platform-admin')

    const invitationUrl = `/accept-invitation?token=${token}`

    return {
      success: true,
      tenantId: result.tenant.id,
      invitationToken: token,
      invitationUrl,
    }
  } catch (error) {
    console.error('Failed to create tenant:', error)
    return {
      error: 'Failed to create business workspace. Please try again.',
    }
  }
}

export async function updateTenantStatusAction(
  tenantId: string,
  status: TenantStatus
): Promise<{ success: boolean; error?: string }> {
  const admin = await requirePlatformAdmin()

  try {
    const existing = await db.tenant.findUnique({
      where: { id: tenantId },
      include: {
        members: {
          select: { userId: true },
        },
      },
    })

    if (!existing) {
      return { success: false, error: 'Tenant not found.' }
    }

    await db.$transaction(async (tx) => {
      await tx.tenant.update({
        where: { id: tenantId },
        data: { status },
      })

      // If suspended or disabled, revoke all active sessions of members immediately by bumping tokenVersion
      if (status === TenantStatus.SUSPENDED || status === TenantStatus.DISABLED) {
        const userIds = existing.members.map((m) => m.userId)
        if (userIds.length > 0) {
          await tx.user.updateMany({
            where: { id: { in: userIds } },
            data: { tokenVersion: { increment: 1 } },
          })
        }
      }

      await recordAuditLog({
        tenantId,
        actor: { id: admin.userId, name: admin.name, email: admin.email, role: 'ADMIN' },
        action: 'STATUS_CHANGED',
        entityType: 'TENANT',
        entityId: tenantId,
        entityCode: existing.slug,
        description: `Tenant workspace "${existing.name}" status changed from ${existing.status} to ${status}`,
        beforeData: { status: existing.status },
        afterData: { status },
      }, tx)
    })

    revalidatePath('/platform-admin')
    return { success: true }
  } catch (error) {
    console.error('Failed to update tenant status:', error)
    return { success: false, error: 'Failed to update tenant status.' }
  }
}

export async function updateTenantProfileAction(
  tenantId: string,
  data: {
    name: string
    rawBagWeightKg: number
    processedBagWeightKg: number
    lowStockThresholdBags?: number | null
  }
): Promise<{ success: boolean; error?: string }> {
  const admin = await requirePlatformAdmin()

  try {
    const existing = await db.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!existing) {
      return { success: false, error: 'Tenant not found.' }
    }

    await db.tenant.update({
      where: { id: tenantId },
      data: {
        name: data.name.trim(),
        rawBagWeightKg: data.rawBagWeightKg,
        processedBagWeightKg: data.processedBagWeightKg,
        lowStockThresholdBags: data.lowStockThresholdBags ?? null,
      },
    })

    await recordAuditLog({
      tenantId,
      actor: { id: admin.userId, name: admin.name, email: admin.email, role: 'ADMIN' },
      action: 'UPDATE',
      entityType: 'TENANT',
      entityId: tenantId,
      entityCode: existing.slug,
      description: `Tenant workspace "${data.name}" profile settings updated by Platform Admin`,
      afterData: data,
    })

    revalidatePath('/platform-admin')
    return { success: true }
  } catch (error) {
    console.error('Failed to update tenant profile:', error)
    return { success: false, error: 'Failed to update tenant settings.' }
  }
}

export async function createTenantInvitationAction(
  tenantId: string,
  email: string,
  role: Role = Role.ADMIN
): Promise<{ success: boolean; error?: string; token?: string; invitationUrl?: string }> {
  const admin = await requirePlatformAdmin()

  const normalizedEmail = email.toLowerCase().trim()
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  try {
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      return { success: false, error: 'Tenant not found.' }
    }

    await db.tenantInvitation.create({
      data: {
        tenantId,
        email: normalizedEmail,
        role,
        token,
        expiresAt,
      },
    })

    await recordAuditLog({
      tenantId,
      actor: { id: admin.userId, name: admin.name, email: admin.email, role: 'ADMIN' },
      action: 'CREATE',
      entityType: 'INVITATION',
      entityCode: normalizedEmail,
      description: `Invitation token created for ${normalizedEmail} (${role}) in tenant "${tenant.name}"`,
    })

    revalidatePath('/platform-admin')
    return {
      success: true,
      token,
      invitationUrl: `/accept-invitation?token=${token}`,
    }
  } catch (error) {
    console.error('Failed to create tenant invitation:', error)
    return { success: false, error: 'Failed to create invitation.' }
  }
}

/**
 * Resend/Regenerate an active invitation for a tenant owner.
 * Creates a fresh 7-day token for the specified tenant's owner email.
 */
export async function resendInvitationAction(tenantId: string): Promise<{
  success?: boolean
  error?: string
  invitationUrl?: string
}> {
  await requirePlatformAdmin()

  try {
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      include: {
        invitations: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!tenant) {
      return { error: 'Business workspace not found.' }
    }

    const latestInvite = tenant.invitations[0]
    if (!latestInvite) {
      return { error: 'No invitation record found for this workspace.' }
    }

    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    const latestInvitePhone = (latestInvite as unknown as { phone?: string | null })?.phone || null
    const resendInviteData: Record<string, unknown> = {
      tenantId: tenant.id,
      email: latestInvite.email,
      name: latestInvite.name,
      phone: latestInvitePhone,
      role: Role.ADMIN,
      token,
      expiresAt,
    }

    await db.tenantInvitation.create({
      data: resendInviteData as unknown as Parameters<typeof db.tenantInvitation.create>[0]['data'],
    })

    revalidatePath('/platform-admin')

    return {
      success: true,
      invitationUrl: `/accept-invitation?token=${token}`,
    }
  } catch (error) {
    console.error('Failed to regenerate invitation:', error)
    return { error: 'Failed to generate invitation link.' }
  }
}

const acceptInvitationSchema = z.object({
  token: z.string().min(10, 'Invalid invitation token'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export type AcceptInvitationState = {
  success?: boolean
  error?: string
  fieldErrors?: Record<string, string[]>
}

export async function acceptTenantInvitationAction(
  prevState: AcceptInvitationState | null,
  formData: FormData
): Promise<AcceptInvitationState> {
  const rawData = {
    token: (formData.get('token') as string) || '',
    name: (formData.get('name') as string) || '',
    password: (formData.get('password') as string) || '',
  }

  const parsed = acceptInvitationSchema.safeParse(rawData)
  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      error: 'Please fix the errors in the form.',
    }
  }

  const { token, name, password } = parsed.data

  try {
    const invitation = await db.tenantInvitation.findUnique({
      where: { token },
      include: { tenant: true },
    })

    if (!invitation) {
      return { error: 'Invalid or expired invitation link.' }
    }

    if (invitation.acceptedAt) {
      return { error: 'This invitation has already been accepted.' }
    }

    if (new Date() > invitation.expiresAt) {
      return { error: 'This invitation has expired. Please contact your platform administrator.' }
    }

    if (invitation.tenant.status !== TenantStatus.ACTIVE) {
      return { error: 'This business workspace is currently not active.' }
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const normalizedEmail = invitation.email.toLowerCase().trim()

    await db.$transaction(async (tx) => {
      // Find or create User
      let user = await tx.user.findUnique({
        where: { email: normalizedEmail },
      })

      const invitePhone = (invitation as unknown as { phone?: string | null })?.phone || null

      if (!user) {
        const userData: Record<string, unknown> = {
          email: normalizedEmail,
          name: name.trim(),
          phone: invitePhone,
          passwordHash,
          role: invitation.role,
          isActive: true,
          tokenVersion: 1,
        }
        user = await tx.user.create({
          data: userData as unknown as Parameters<typeof tx.user.create>[0]['data'],
        })
      } else {
        // Update password and ensure active
        const userUpdateData: Record<string, unknown> = {
          name: name.trim(),
          passwordHash,
          ...(invitePhone ? { phone: invitePhone } : {}),
          isActive: true,
          tokenVersion: { increment: 1 },
        }
        user = await tx.user.update({
          where: { id: user.id },
          data: userUpdateData as unknown as Parameters<typeof tx.user.update>[0]['data'],
        })
      }

      // Check existing membership
      const existingMember = await tx.tenantMember.findUnique({
        where: {
          tenantId_userId: {
            tenantId: invitation.tenantId,
            userId: user.id,
          },
        },
      })

      if (!existingMember) {
        await tx.tenantMember.create({
          data: {
            tenantId: invitation.tenantId,
            userId: user.id,
            role: invitation.role,
            status: 'ACTIVE',
          },
        })
      }

      // Mark invitation as accepted
      await tx.tenantInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      })

      await recordAuditLog({
        tenantId: invitation.tenantId,
        actor: { id: user.id, name: user.name, email: user.email, role: invitation.role },
        action: 'USER_CREATED',
        entityType: 'TENANT_MEMBER',
        entityId: user.id,
        entityCode: user.email,
        description: `User "${user.name}" accepted invitation and joined business workspace "${invitation.tenant.name}" as ${invitation.role}`,
      }, tx)
    })

    return { success: true }
  } catch (error) {
    console.error('Failed to accept invitation:', error)
    return { error: 'Failed to activate your account. Please try again.' }
  }
}

/**
 * Permanently deletes a business tenant and cascades all associated isolated records.
 * Strictly restricted to Platform Administrators.
 * Guarded against deleting the primary business tenant ('tenant-primary-001').
 */
export async function deleteTenantAction(tenantId: string): Promise<{ success?: boolean; error?: string }> {
  let admin
  try {
    admin = await requirePlatformAdmin()
  } catch {
    return { error: 'Unauthorized: Platform Administrator privileges required.' }
  }

  if (tenantId === 'tenant-primary-001') {
    return { error: 'The primary business workspace (Sri Venkateswara Groundnut Traders) is permanently protected and cannot be deleted.' }
  }

  try {
    const tenant = await db.tenant.findUnique({
      where: { id: tenantId },
      include: {
        members: {
          select: { userId: true },
        },
      },
    })

    if (!tenant) {
      return { error: 'Business workspace not found.' }
    }

    const tenantMemberUserIds = tenant.members.map((m) => m.userId)

    await db.$transaction(async (tx) => {
      // 1. Audit logs & alerts
      await tx.auditLog.deleteMany({ where: { tenantId } })
      await tx.businessAlert.deleteMany({ where: { tenantId } })

      // 2. Market prices & stock ledger
      await tx.marketPrice.deleteMany({ where: { tenantId } })
      await tx.salesReturn.deleteMany({ where: { tenantId } })
      await tx.stockAdjustment.deleteMany({ where: { tenantId } })
      await tx.stockMovement.deleteMany({ where: { tenantId } })

      // 3. Operating expenses
      await tx.expensePayment.deleteMany({ where: { tenantId } })
      await tx.expense.deleteMany({ where: { tenantId } })

      // 4. Workforce
      await tx.workerPayment.deleteMany({ where: { tenantId } })
      await tx.worker.deleteMany({ where: { tenantId } })

      // 5. Sales
      await tx.salePayment.deleteMany({ where: { tenantId } })
      await tx.saleItem.deleteMany({ where: { tenantId } })
      await tx.sale.deleteMany({ where: { tenantId } })

      // 6. Tasks
      await tx.task.deleteMany({ where: { tenantId } })

      // 7. Purchases & Processing
      await tx.purchasePayment.deleteMany({ where: { tenantId } })
      await tx.processingOutput.deleteMany({ where: { tenantId } })
      await tx.processing.deleteMany({ where: { tenantId } })
      await tx.stock.deleteMany({ where: { tenantId } })
      await tx.purchase.deleteMany({ where: { tenantId } })
      await tx.procurementTrip.deleteMany({ where: { tenantId } })

      // 8. Storage Locations & Contacts
      await tx.storageLocation.deleteMany({ where: { tenantId } })
      await tx.contact.deleteMany({ where: { tenantId } })

      // 9. Invitations & Members
      await tx.tenantInvitation.deleteMany({ where: { tenantId } })
      await tx.tenantMember.deleteMany({ where: { tenantId } })

      // 10. Clean up orphaned users that don't belong to any other tenant and are not platform admin
      for (const uid of tenantMemberUserIds) {
        const remainingMemberships = await tx.tenantMember.count({
          where: { userId: uid },
        })
        if (remainingMemberships === 0) {
          const userRec = await tx.user.findUnique({ where: { id: uid }, select: { isPlatformAdmin: true } })
          if (userRec && !userRec.isPlatformAdmin) {
            await tx.user.delete({ where: { id: uid } }).catch(() => {})
          }
        }
      }

      // 11. Delete Tenant
      await tx.tenant.delete({ where: { id: tenantId } })

      // 12. Record platform-level audit log under primary tenant
      await recordAuditLog({
        tenantId: 'tenant-primary-001',
        actor: { id: admin.userId, name: admin.name, email: admin.email, role: 'ADMIN' },
        action: 'DELETE',
        entityType: 'TENANT',
        entityId: tenant.id,
        entityCode: tenant.slug,
        description: `Business workspace "${tenant.name}" (${tenant.slug}) permanently deleted by Platform Admin ${admin.name}.`,
      }, tx)
    })

    revalidatePath('/platform-admin')

    return { success: true }
  } catch (error) {
    console.error('Failed to delete tenant workspace:', error)
    return { error: 'Failed to delete business workspace. Please check foreign relations and try again.' }
  }
}
