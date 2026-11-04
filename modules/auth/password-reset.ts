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

/**
 * Authoritatively generates a secure 24-hour password reset link for a target user.
 * Authorized callers: Platform Admin (any user) or Tenant Admin (members of their active tenant).
 */
export async function generatePasswordResetLinkAction(targetUserId: string): Promise<{
  success: boolean
  resetUrl?: string
  token?: string
  error?: string
}> {
  try {
    const session = await getSession()
    if (!session) {
      return { success: false, error: 'Unauthorized: You must be signed in.' }
    }

    const targetUser = await db.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        memberships: {
          select: { tenantId: true },
        },
      },
    })

    if (!targetUser) {
      return { success: false, error: 'Target user not found.' }
    }

    // Authorization check
    if (!session.isPlatformAdmin) {
      if (session.role !== 'ADMIN') {
        return { success: false, error: 'Unauthorized: Only administrators can generate password reset links.' }
      }
      const isMemberOfTenant = targetUser.memberships.some((m) => m.tenantId === session.tenantId)
      if (!isMemberOfTenant) {
        return { success: false, error: 'Unauthorized: User is not a member of your workspace.' }
      }
    }

    // Invalidate existing unused reset tokens for this user
    await db.passwordResetToken.deleteMany({
      where: {
        userId: targetUserId,
        usedAt: null,
      },
    })

    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    await db.passwordResetToken.create({
      data: {
        userId: targetUserId,
        token,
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
      resetUrl: `/reset-password?token=${token}`,
      token,
    }
  } catch (err) {
    console.error('[PasswordReset] Failed to generate reset link:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to generate reset link.',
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
    const record = await db.passwordResetToken.findUnique({
      where: { token: token.trim() },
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
 * Completes the password reset process with cryptographic verification.
 */
export async function completePasswordResetAction(
  token: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const validation = await validatePasswordResetToken(token)
    if (!validation.isValid || !validation.user) {
      return { success: false, error: validation.error || 'Invalid reset token.' }
    }

    if (!newPassword || newPassword.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d)/.test(newPassword)) {
      return { success: false, error: 'Password must be at least 8 characters long and contain both letters and numbers.' }
    }

    const passwordHash = await bcrypt.hash(newPassword, 10)

    await db.$transaction(async (tx) => {
      // 1. Update user password and increment tokenVersion to revoke old sessions
      await tx.user.update({
        where: { id: validation.user!.id },
        data: {
          passwordHash,
          tokenVersion: { increment: 1 },
        },
      })

      // 2. Mark this token as used
      await tx.passwordResetToken.update({
        where: { token: token.trim() },
        data: { usedAt: new Date() },
      })
    })

    await recordAuditLog({
      action: AuditAction.PASSWORD_RESET,
      entityType: 'User',
      entityId: validation.user.id,
      entityCode: validation.user.email,
      description: `Password reset successfully completed for ${validation.user.name} (${validation.user.email})`,
      metadata: {
        userId: validation.user.id,
        email: validation.user.email,
      },
    })

    return { success: true }
  } catch (err) {
    console.error('[PasswordReset] Failed to complete password reset:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to update password.',
    }
  }
}

