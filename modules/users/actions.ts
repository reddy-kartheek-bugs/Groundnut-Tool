'use server'

import { revalidatePath } from 'next/cache'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { requireTenantAdmin } from '@/lib/tenant'
import {
  createUserSchema,
  updateUserSchema,
  resetPasswordSchema,
} from './rules'
import { getActiveAdminCount } from './queries'
import { recordAuditLog } from '@/modules/audit/service'

function safeRevalidate(path: string) {
  try {
    revalidatePath(path)
  } catch {
    // Graceful fallback when invoked outside Next.js request lifecycle (e.g. test scripts)
  }
}

export type UserActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
  user?: {
    id: string
    name: string
    email: string
    role: string
    isActive: boolean
  }
}

interface DbUserRecord {
  id: string
  email: string
  name: string
  role: 'ADMIN' | 'DATA_ENTRY'
  isActive: boolean
  tokenVersion: number
  passwordHash: string
  createdAt: Date
  updatedAt: Date
}

/**
 * Create a new user (Admin-only).
 */
export async function createUserAction(
  prevState: UserActionState | null,
  formData: FormData
): Promise<UserActionState> {
  let context
  try {
    context = await requireTenantAdmin()
  } catch {
    return { error: 'Unauthorized: Administrator privileges required.' }
  }

  const rawData = {
    name: (formData.get('name') as string) || '',
    email: (formData.get('email') as string) || '',
    password: (formData.get('password') as string) || '',
    role: (formData.get('role') as string) || 'DATA_ENTRY',
    isActive: formData.get('isActive') !== 'false',
  }

  const validated = createUserSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const { name, email, password, role, isActive } = validated.data

  try {
    // Check for duplicate email
    const existing = await db.user.findUnique({
      where: { email },
    })

    if (existing) {
      return {
        error: `A user with the login email "${email}" already exists.`,
      }
    }

    // Hash password with bcrypt
    const passwordHash = await bcrypt.hash(password, 10)

    const newUser = await db.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role,
          tokenVersion: 1,
          isActive,
        },
      })

      await tx.tenantMember.create({
        data: {
          tenantId: context.tenantId,
          userId: u.id,
          role,
          status: 'ACTIVE',
        },
      })

      return u
    })

    // Structured auditable log (never logs passwords or hashes)
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: 'USER_CREATED',
      entityType: 'USER',
      entityId: newUser.id,
      entityCode: newUser.email,
      description: `User ${newUser.name} (${newUser.email}) created with role ${newUser.role}`,
      afterData: {
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isActive: newUser.isActive,
      },
    })

    safeRevalidate('/settings/users')
    return {
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isActive: newUser.isActive,
      },
    }
  } catch (error) {
    console.error('Failed to create user:', error)
    return { error: 'An unexpected error occurred while creating the user.' }
  }
}

/**
 * Update an existing user's details and role (Admin-only).
 */
export async function updateUserAction(
  prevState: UserActionState | null,
  formData: FormData
): Promise<UserActionState> {
  let context
  try {
    context = await requireTenantAdmin()
  } catch {
    return { error: 'Unauthorized: Administrator privileges required.' }
  }

  const rawData = {
    id: (formData.get('id') as string) || '',
    name: (formData.get('name') as string) || '',
    role: (formData.get('role') as string) || 'DATA_ENTRY',
    isActive: formData.get('isActive') === 'true' || formData.get('isActive') === 'on',
  }

  const validated = updateUserSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const { id, name, role, isActive } = validated.data

  try {
    const membership = await db.tenantMember.findFirst({
      where: { userId: id, tenantId: context.tenantId },
    })

    if (!membership) {
      return { error: 'User not found in your organization.' }
    }

    const targetUser = (await db.user.findUnique({
      where: { id },
    })) as DbUserRecord | null

    if (!targetUser) {
      return { error: 'User not found.' }
    }

    // Self-Protection Guard: Prevent disabling or demoting the last active Administrator
    if (membership.role === 'ADMIN' && targetUser.isActive) {
      const willLoseAdmin = role !== 'ADMIN' || !isActive
      if (willLoseAdmin) {
        const activeAdminCount = await getActiveAdminCount()
        if (activeAdminCount <= 1) {
          return {
            error:
              'Self-Protection Guard: Cannot demote or disable the last active Administrator account.',
          }
        }
      }
    }

    // If role changed or status changed to disabled, increment tokenVersion to revoke/refresh active sessions
    const roleChanged = membership.role !== role
    const shouldRevokeSessions =
      roleChanged || (targetUser.isActive && !isActive)

    const updatedUser = await db.$transaction(async (tx) => {
      const u = (await tx.user.update({
        where: { id },
        data: {
          name,
          role,
          isActive,
          tokenVersion: shouldRevokeSessions
            ? { increment: 1 }
            : undefined,
        },
      })) as DbUserRecord

      if (roleChanged) {
        await tx.tenantMember.updateMany({
          where: { userId: id, tenantId: context.tenantId },
          data: { role },
        })
      }

      return u
    })

    // Structured auditable log
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: roleChanged ? 'ROLE_CHANGED' : 'USER_UPDATED',
      entityType: 'USER',
      entityId: updatedUser.id,
      entityCode: updatedUser.email,
      description: roleChanged
        ? `Role changed for user ${updatedUser.name} (${updatedUser.email}) from ${targetUser.role} to ${updatedUser.role}`
        : `User ${updatedUser.name} (${updatedUser.email}) updated`,
      beforeData: {
        name: targetUser.name,
        role: targetUser.role,
        isActive: targetUser.isActive,
      },
      afterData: {
        name: updatedUser.name,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
      },
    })

    safeRevalidate('/settings/users')
    return {
      success: true,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
      },
    }
  } catch (error) {
    console.error('Failed to update user:', error)
    return { error: 'An unexpected error occurred while updating the user.' }
  }
}

/**
 * Toggle user active/disabled status (Admin-only).
 */
export async function toggleUserStatusAction(userId: string): Promise<{
  success: boolean
  error?: string
  isActive?: boolean
}> {
  let context
  try {
    context = await requireTenantAdmin()
  } catch {
    return { success: false, error: 'Unauthorized: Administrator privileges required.' }
  }

  try {
    const membership = await db.tenantMember.findFirst({
      where: { userId, tenantId: context.tenantId },
    })

    if (!membership) {
      return { success: false, error: 'User not found in your organization.' }
    }

    const targetUser = (await db.user.findUnique({
      where: { id: userId },
    })) as DbUserRecord | null

    if (!targetUser) {
      return { success: false, error: 'User not found.' }
    }

    const nextStatus = !targetUser.isActive

    // Self-Protection Guard: Cannot disable the last active Administrator
    if (membership.role === 'ADMIN' && targetUser.isActive && !nextStatus) {
      const activeAdminCount = await getActiveAdminCount()
      if (activeAdminCount <= 1) {
        return {
          success: false,
          error:
            'Self-Protection Guard: Cannot disable the last active Administrator account.',
        }
      }
    }

    // Increment tokenVersion when disabling so existing sessions are revoked immediately
    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        isActive: nextStatus,
        tokenVersion: !nextStatus ? { increment: 1 } : undefined,
      },
    })

    // Structured auditable log
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: nextStatus ? 'USER_ENABLED' : 'USER_DISABLED',
      entityType: 'USER',
      entityId: updatedUser.id,
      entityCode: updatedUser.email,
      description: `User ${updatedUser.name} (${updatedUser.email}) ${nextStatus ? 'enabled' : 'disabled'}`,
      beforeData: {
        isActive: targetUser.isActive,
      },
      afterData: {
        isActive: updatedUser.isActive,
      },
    })

    safeRevalidate('/settings/users')
    return { success: true, isActive: updatedUser.isActive }
  } catch (error) {
    console.error('Failed to toggle user status:', error)
    return { success: false, error: 'Failed to update user status.' }
  }
}

/**
 * Set / Reset a user's password (Admin-only).
 */
export async function resetPasswordAction(
  prevState: UserActionState | null,
  formData: FormData
): Promise<UserActionState> {
  let context
  try {
    context = await requireTenantAdmin()
  } catch {
    return { error: 'Unauthorized: Administrator privileges required.' }
  }

  const rawData = {
    id: (formData.get('id') as string) || '',
    newPassword: (formData.get('newPassword') as string) || '',
  }

  const validated = resetPasswordSchema.safeParse(rawData)
  if (!validated.success) {
    return { fieldErrors: validated.error.flatten().fieldErrors }
  }

  const { id, newPassword } = validated.data

  try {
    const membership = await db.tenantMember.findFirst({
      where: { userId: id, tenantId: context.tenantId },
    })

    if (!membership) {
      return { error: 'User not found in your organization.' }
    }

    const targetUser = await db.user.findUnique({
      where: { id },
    })

    if (!targetUser) {
      return { error: 'User not found.' }
    }

    // Hash the new password with bcrypt
    const passwordHash = await bcrypt.hash(newPassword, 10)

    // Update password and increment tokenVersion to revoke active sessions
    await db.user.update({
      where: { id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
      },
    })

    // Structured auditable log (never logs password or hash)
    await recordAuditLog({
      tenantId: context.tenantId,
      actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
      action: 'PASSWORD_RESET',
      entityType: 'USER',
      entityId: targetUser.id,
      entityCode: targetUser.email,
      description: `Password reset completed for user ${targetUser.name} (${targetUser.email})`,
    })

    safeRevalidate('/settings/users')
    return { success: true }
  } catch (error) {
    console.error('Failed to reset password:', error)
    return { error: 'An unexpected error occurred while resetting the password.' }
  }
}

/**
 * Delete a user from this organization (Admin-only).
 * Prevents deleting your own account or the last active admin.
 */
export async function deleteUserAction(userId: string): Promise<{ success: boolean; error?: string }> {
  let context
  try {
    context = await requireTenantAdmin()
  } catch {
    return { success: false, error: 'Unauthorized: Administrator privileges required.' }
  }

  if (context.userId === userId) {
    return { success: false, error: 'Self-Protection Guard: You cannot delete your own account.' }
  }

  try {
    const membership = await db.tenantMember.findFirst({
      where: { userId, tenantId: context.tenantId },
    })

    if (!membership) {
      return { success: false, error: 'User is not a member of your business workspace.' }
    }

    if (membership.role === 'ADMIN') {
      const activeAdminCount = await getActiveAdminCount()
      if (activeAdminCount <= 1) {
        return {
          success: false,
          error: 'Self-Protection Guard: Cannot delete the last active Administrator account.',
        }
      }
    }

    const targetUser = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, isPlatformAdmin: true },
    })

    if (!targetUser) {
      return { success: false, error: 'User not found.' }
    }

    await db.$transaction(async (tx) => {
      // Remove tenant membership
      await tx.tenantMember.deleteMany({
        where: { userId, tenantId: context.tenantId },
      })

      // If user has no other tenant memberships and is not a platform admin, delete user record
      const remainingCount = await tx.tenantMember.count({
        where: { userId },
      })

      if (remainingCount === 0 && !targetUser.isPlatformAdmin) {
        await tx.user.delete({ where: { id: userId } }).catch(() => {})
      }

      await recordAuditLog({
        tenantId: context.tenantId,
        actor: { id: context.userId, name: context.userName, email: context.userEmail, role: context.userRole },
        action: 'DELETE',
        entityType: 'USER',
        entityId: userId,
        entityCode: targetUser.email,
        description: `User "${targetUser.name}" (${targetUser.email}) removed from business workspace by ${context.userName}.`,
      }, tx)
    })

    safeRevalidate('/settings/users')

    return { success: true }
  } catch (error) {
    console.error('Failed to delete user:', error)
    return { success: false, error: 'Failed to delete user. Please try again.' }
  }
}
