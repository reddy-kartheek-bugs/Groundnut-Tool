import { requirePlatformAdmin } from '@/lib/tenant'
import { getTenants } from '@/modules/tenants/queries'
import TenantManager from '@/components/platform-admin/tenant-manager'

export const dynamic = 'force-dynamic'

export default async function PlatformAdminPage() {
  await requirePlatformAdmin()
  const tenants = await getTenants()

  return (
    <div className="max-w-7xl mx-auto py-2">
      <TenantManager initialTenants={tenants} />
    </div>
  )
}

