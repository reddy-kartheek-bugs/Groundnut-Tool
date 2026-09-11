'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'

export async function completeTaskAction(taskId: string) {
  await requireAuth()

  try {
    await db.task.update({
      where: { id: taskId },
      data: { status: 'DONE' },
    })

    revalidatePath('/')
    revalidatePath('/tasks')
    return { success: true }
  } catch (err) {
    console.error('Failed to complete task:', err)
    return { error: 'Failed to complete task.' }
  }
}
