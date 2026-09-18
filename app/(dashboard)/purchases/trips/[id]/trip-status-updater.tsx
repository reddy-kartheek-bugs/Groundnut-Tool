'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { updateProcurementTripStatusAction } from '@/modules/procurement/actions'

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
    <div className="flex items-center gap-2">
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#65705F]" />}
      <select
        value={status}
        disabled={loading}
        onChange={(e) => handleStatusChange(e.target.value)}
        className="px-2.5 py-1 bg-[#FFFDF7] border border-[#DDD8C9] rounded-xl text-xs font-bold text-[#283128] focus:outline-none focus:border-[#3F6B3A] cursor-pointer"
      >
        <option value="PLANNED">Status: Planned</option>
        <option value="IN_PROGRESS">Status: In Progress</option>
        <option value="COMPLETED">Status: Completed</option>
      </select>
    </div>
  )
}
