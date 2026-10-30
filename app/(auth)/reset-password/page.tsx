import Link from 'next/link'
import { validatePasswordResetToken } from '@/modules/auth/password-reset'
import ResetPasswordForm from '@/components/auth/reset-password-form'
import { Store, AlertTriangle } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface ResetPasswordPageProps {
  searchParams: Promise<{
    token?: string
  }>
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams

  if (!token) {
    return (
      <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-md text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#283128]">Missing Reset Token</h1>
          <p className="text-xs text-[#65705F]">
            No password reset token was provided in the link. Please open the exact reset link sent by your administrator.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="text-xs font-semibold text-[#3F6B3A] hover:underline"
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const validation = await validatePasswordResetToken(token)

  if (!validation.isValid || !validation.user) {
    return (
      <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-md text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#283128]">Reset Link Unavailable</h1>
          <p className="text-xs text-[#65705F]">{validation.error || 'This password reset link is invalid or has expired.'}</p>
          <div className="pt-2">
            <Link
              href="/login"
              className="text-xs font-semibold text-[#3F6B3A] hover:underline"
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 sm:p-8 shadow-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-11 h-11 bg-[#3F6B3A] text-white rounded-xl flex items-center justify-center mx-auto shadow-xs">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#283128]">Reset Workspace Password</h1>
          <p className="text-xs text-[#65705F]">
            Set a new secure password for your Groundnut Business OS account.
          </p>
        </div>

        <ResetPasswordForm
          token={token}
          userName={validation.user.name}
          userEmail={validation.user.email}
        />
      </div>
    </div>
  )
}

