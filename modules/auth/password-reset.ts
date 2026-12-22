'use server'

import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { recordAuditLog } from '@/modules/audit/service'
import { AuditAction } from '@prisma/client'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'

export interface PasswordResetValidationResult {
  isValid: boolean
  error?: string
  user?: {
    id: string
    name: string
    email: string
    phone: string | null
  }
}

function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex')
}

/**
 * Authoritatively generates a secure 24-hour password reset link for a single-tenant workspace member.
 * Strictly isolated per UBR-001 & UBR-004: Platform Admins cannot reset workspace users across tenants,
 * and Tenant Admins cannot reset Platform Admins or multi-tenant users.
 */
export async function generatePasswordResetLinkAction(targetUserId: string): Promise<{
  success: boolean
  resetUrl?: string
  error?: string
}> {
  try {
    const session = await getSession()
    if (!session || !session.tenantId || session.tenantRole !== 'ADMIN') {
      return { success: false, error: 'Unauthorized: Only workspace administrators can generate password reset links.' }
    }

    const targetUser = await db.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        isPlatformAdmin: true,
        memberships: {
          select: { tenantId: true, status: true },
        },
      },
    })

    if (!targetUser) {
      return { success: false, error: 'Target user not found.' }
    }

    if (targetUser.isPlatformAdmin) {
      return {
        success: false,
        error: 'Unauthorized: Platform Admin accounts cannot be reset from a workspace.',
      }
    }

    const memberOfCurrentTenant = targetUser.memberships.some(
      (m) => m.tenantId === session.tenantId && m.status === 'ACTIVE'
    )
    if (!memberOfCurrentTenant) {
      return { success: false, error: 'Unauthorized: User is not an active member of your workspace.' }
    }

    const belongsToOtherTenant = targetUser.memberships.some(
      (m) => m.tenantId !== session.tenantId
    )
    if (belongsToOtherTenant) {
      return {
        success: false,
        error: 'Password reset is restricted because this account belongs to multiple business workspaces.',
      }
    }

    // Invalidate existing unused reset tokens for this user
    await db.passwordResetToken.deleteMany({
      where: {
        userId: targetUserId,
        usedAt: null,
      },
    })

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashResetToken(rawToken)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    await db.passwordResetToken.create({
      data: {
        userId: targetUserId,
        token: tokenHash,
        expiresAt,
      },
    })

    await recordAuditLog({
      action: AuditAction.PASSWORD_RESET,
      entityType: 'User',
      entityId: targetUserId,
      entityCode: targetUser.email,
      description: `Password reset link generated for ${targetUser.name} (${targetUser.email})`,
      tenantId: session.tenantId,
      metadata: {
        targetUserId,
        targetEmail: targetUser.email,
        expiresAt,
      },
    })

    return {
      success: true,
      resetUrl: `/reset-password?token=${rawToken}`,
    }
  } catch (err) {
    console.error('[PasswordReset] Failed to generate reset link:', err)
    return {
      success: false,
      error: 'Failed to generate reset link.',
    }
  }
}

/**
 * Validates a password reset token for the public reset password page.
 */
export async function validatePasswordResetToken(
  token: string
): Promise<PasswordResetValidationResult> {
  if (!token || token.trim() === '') {
    return { isValid: false, error: 'No password reset token provided.' }
  }

  try {
    const tokenHash = hashResetToken(token)
    const record = await db.passwordResetToken.findUnique({
      where: { token: tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            isActive: true,
          },
        },
      },
    })

    if (!record) {
      return { isValid: false, error: 'This password reset link is invalid or has expired.' }
    }

    if (record.usedAt) {
      return {
        isValid: false,
        error: 'This password reset link has already been used. Please request a new link from your administrator.',
      }
    }

    if (new Date() > record.expiresAt) {
      return {
        isValid: false,
        error: 'This password reset link has expired (links are valid for 24 hours). Please contact your administrator for a new link.',
      }
    }

    if (!record.user.isActive) {
      return {
        isValid: false,
        error: 'This account is currently disabled. Please contact your administrator.',
      }
    }

    return {
      isValid: true,
      user: record.user,
    }
  } catch (err) {
    console.error('[PasswordReset] Token validation error:', err)
    return { isValid: false, error: 'Unable to validate reset token.' }
  }
}

/**
 * Completes the password reset process with atomic single-use token claiming.
 */
export async function completePasswordResetAction(
  token: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!token || token.trim() === '') {
      return { success: false, error: 'No password reset token provided.' }
    }

    if (
      !newPassword ||
      newPassword.length < 8 ||
      newPassword.length > 100 ||
      !/^(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)
    ) {
      return {
        success: false,
        error:
          'Password must be 8-100 characters long and contain both letters and numbers.',
      }
    }

    const tokenHash = hashResetToken(token)
    const passwordHash = await bcrypt.hash(newPassword, 12)

    const completedUser = await db.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          token: tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date() },
      })

      if (claimed.count !== 1) {
        throw new Error('TOKEN_INVALID_OR_USED')
      }

      const tokenRecord = await tx.passwordResetToken.findUnique({
        where: { token: tokenHash },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
              memberships: {
                where: { status: 'ACTIVE' },
                select: { tenantId: true },
              },
            },
          },
        },
      })

      if (!tokenRecord || !tokenRecord.user.isActive) {
        throw new Error('ACCOUNT_DISABLED_OR_INVALID')
      }

      await tx.user.update({
        where: { id: tokenRecord.user.id },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      })

      return tokenRecord.user
    })

    const singleTenantId =
      completedUser.memberships.length === 1
        ? completedUser.memberships[0].tenantId
        : null

    await recordAuditLog({
      action: AuditAction.PASSWORD_RESET,
      entityType: 'User',
      entityId: completedUser.id,
      entityCode: completedUser.email,
      tenantId: singleTenantId,
      description: `Password reset successfully completed for ${completedUser.name} (${completedUser.email})`,
      metadata: {
        userId: completedUser.id,
        email: completedUser.email,
      },
    })

    return { success: true }
  } catch (err) {
    console.error('[PasswordReset] Failed to complete password reset:', err)
    const code = err instanceof Error ? err.message : ''
    if (code === 'TOKEN_INVALID_OR_USED') {
      return {
        success: false,
        error: 'This password reset link is invalid, expired, or has already been used.',
      }
    }
    if (code === 'ACCOUNT_DISABLED_OR_INVALID') {
      return {
        success: false,
        error: 'This account is currently disabled. Please contact your administrator.',
      }
    }
    return {
      success: false,
      error: 'Failed to update password.',
    }
  }
}

