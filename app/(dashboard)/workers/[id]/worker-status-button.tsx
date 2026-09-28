'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toggleWorkerStatusAction } from '@/modules/workforce/actions'
import { useTranslation } from '@/lib/i18n/context'
import { Loader2 } from 'lucide-react'

export function WorkerStatusButton({
  workerId,
  currentActive,
}: {
  workerId: string
  currentActive: boolean
}) {
  const { t } = useTranslation()
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleToggle() {
    setLoading(true)
    await toggleWorkerStatusAction(workerId, currentActive)
    setLoading(false)
    router.refresh()
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
        currentActive
          ? 'bg-[#F7F4EA] border-[#DDD8C9] text-[#65705F] hover:bg-[#FAF4E6] hover:text-[#C8943D]'
          : 'bg-[#EBF2E8] border-[#C6DCC3] text-[#3F6B3A] hover:bg-[#DEF0DA]'
      }`}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : currentActive ? (
        t('workers.markInactive')
      ) : (
        t('workers.activateWorker')
      )}
    </button>
  )
}

