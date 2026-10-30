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
      const tenant = await tx.tenant.create({
        data: {
          name: data.name.trim(),
          slug: normalizedSlug,
          status: TenantStatus.ACTIVE,
          rawBagWeightKg: data.rawBagWeightKg,
          processedBagWeightKg: data.processedBagWeightKg,
          lowStockThresholdBags: data.lowStockThresholdBags || null,
        },
      })

      // 2. Create Initial Owner Invitation
      const invitation = await tx.tenantInvitation.create({
        data: {
          tenantId: tenant.id,
          email: normalizedEmail,
          role: Role.ADMIN,
          token,
          expiresAt,
        },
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

      if (!user) {
        user = await tx.user.create({
          data: {
            email: normalizedEmail,
            name: name.trim(),
            passwordHash,
            role: invitation.role,
            isActive: true,
            tokenVersion: 1,
          },
        })
      } else {
        // Update password and ensure active
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            name: name.trim(),
            passwordHash,
            isActive: true,
            tokenVersion: { increment: 1 },
          },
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
