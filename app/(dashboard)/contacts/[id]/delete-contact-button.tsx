'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2, Loader2 } from 'lucide-react'
import { deleteContactAction } from '@/modules/contacts/actions'

interface DeleteContactButtonProps {
  contactId: string
  contactName: string
}

export default function DeleteContactButton({
  contactId,
  contactName,
}: DeleteContactButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleDelete = () => {
    if (
      !confirm(
        `Are you sure you want to delete "${contactName}"? This action cannot be undone.`
      )
    ) {
      return
    }

    setErrorMessage(null)
    startTransition(async () => {
      const res = await deleteContactAction(contactId)
      if (res?.error) {
        setErrorMessage(res.error)
        alert(res.error)
      } else if (res?.success) {
        router.push('/contacts')
        router.refresh()
      }
    })
  }

  return (
    <div className="flex items-center gap-2">
      {errorMessage && (
        <span className="text-xs text-rose-600 font-medium hidden sm:inline">
          {errorMessage}
        </span>
      )}
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        title="Delete Contact"
      >
        {isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Trash2 className="w-4 h-4" />
        )}
        <span className="hidden sm:inline">
          {isPending ? 'Deleting...' : 'Delete'}
        </span>
      </button>
    </div>
  )
}
