'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { updateProcurementTripStatusAction } from '@/modules/procurement/actions'
import CustomSelect from '@/components/ui/custom-select'

interface TripStatusUpdaterProps {
  tripId: string
  currentStatus: string
}

export function TripStatusUpdater({ tripId, currentStatus }: TripStatusUpdaterProps) {
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleStatusChange(newStatus: string) {
    setLoading(true)
    const res = await updateProcurementTripStatusAction(
      tripId,
      newStatus as 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED'
    )
    setLoading(false)
    if (res.success) {
      setStatus(newStatus)
      router.refresh()
    }
  }

  return (
    <div className="flex items-center gap-2 min-w-[170px]">
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#65705F]" />}
      <CustomSelect
        value={status}
        disabled={loading}
        onChange={(val) => handleStatusChange(val)}
        size="sm"
        options={[
          { value: 'PLANNED', label: 'Planned', badge: 'PLAN', badgeColor: 'stone' as const },
          { value: 'IN_PROGRESS', label: 'In Progress', badge: 'RUNNING', badgeColor: 'green' as const },
          { value: 'COMPLETED', label: 'Completed', badge: 'DONE', badgeColor: 'gold' as const },
        ]}
      />
    </div>
  )
}
