import Link from 'next/link'
import { getInvitationByToken } from '@/modules/tenants/queries'
import AcceptInvitationForm from '@/components/auth/accept-invitation-form'
import { Store, AlertTriangle } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface AcceptInvitationPageProps {
  searchParams: Promise<{
    token?: string
  }>
}

export default async function AcceptInvitationPage({
  searchParams,
}: AcceptInvitationPageProps) {
  const { token } = await searchParams

  if (!token) {
    return (
      <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-md text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#283128]">Missing Invitation Token</h1>
          <p className="text-xs text-[#65705F]">
            No invitation token was provided in the link. Please open the exact link sent by your administrator.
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

  const invitation = await getInvitationByToken(token)

  if (!invitation || !invitation.isValid) {
    let reason = 'This invitation link is invalid or does not exist.'
    if (invitation?.isUsed) {
      reason = 'This invitation has already been accepted.'
    } else if (invitation?.isExpired) {
      reason = 'This invitation link has expired. Please contact your administrator for a new invite.'
    } else if (invitation && invitation.tenant.status !== 'ACTIVE') {
      reason = 'This business workspace is currently suspended or inactive.'
    }

    return (
      <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-6 shadow-md text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[#283128]">Invitation Unavailable</h1>
          <p className="text-xs text-[#65705F]">{reason}</p>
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
          <h1 className="text-xl font-bold text-[#283128]">FarmSaaS Workspace Setup</h1>
          <p className="text-xs text-[#65705F]">
            Set up your credentials to access your business workspace.
          </p>
        </div>

        <AcceptInvitationForm
          token={token}
          email={invitation.email}
          tenantName={invitation.tenant.name}
          role={invitation.role}
        />
      </div>
    </div>
  )
}

