'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Unlink, Loader2 } from 'lucide-react'
import { linkPurchaseToTripAction, linkExpenseToTripAction } from '@/modules/procurement/actions'

interface UnlinkItemButtonProps {
  itemId: string
  itemType: 'PURCHASE' | 'EXPENSE'
  itemLabel: string
}

export function UnlinkItemButton({ itemId, itemType, itemLabel }: UnlinkItemButtonProps) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleUnlink() {
    if (!confirm(`Are you sure you want to detach ${itemLabel} from this procurement trip?`)) {
      return
    }

    setLoading(true)
    const res =
      itemType === 'PURCHASE'
        ? await linkPurchaseToTripAction(itemId, null)
        : await linkExpenseToTripAction(itemId, null)

    setLoading(false)
    if (res.success) {
      router.refresh()
    } else {
      alert(res.error || 'Failed to detach item from trip.')
    }
  }

  return (
    <button
      type="button"
      onClick={handleUnlink}
      disabled={loading}
      title={`Detach ${itemLabel} from trip`}
      className="p-1 text-[#65705F] hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Unlink className="w-3.5 h-3.5" />
      )}
    </button>
  )
}
