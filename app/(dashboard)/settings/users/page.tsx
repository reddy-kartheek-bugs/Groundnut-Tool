import { requireAdmin } from '@/lib/auth'
import { getAllUsers } from '@/modules/users/queries'
import { UsersClientView } from './users-client-view'

export const dynamic = 'force-dynamic'

export default async function SettingsUsersPage() {
  const session = await requireAdmin()
  const users = await getAllUsers()

  return (
    <UsersClientView
      users={users}
      currentUserId={session.userId}
      currentUserEmail={session.email}
    />
  )
}
