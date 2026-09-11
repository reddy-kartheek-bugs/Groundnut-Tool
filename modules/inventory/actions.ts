'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { createStorageLocationSchema } from './rules'

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
}

export async function createStorageLocationAction(
  prevState: ActionState | null,
  formData: FormData
): Promise<ActionState> {
  await requireAuth()

  const rawData = {
    name: (formData.get('name') as string) || '',
    description: (formData.get('description') as string) || '',
  }

  const validated = createStorageLocationSchema.safeParse(rawData)
  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  const data = validated.data

  const existing = await db.storageLocation.findUnique({
    where: { name: data.name },
  })

  if (existing) {
    return {
      error: `Storage location "${data.name}" already exists.`,
    }
  }

  try {
    await db.storageLocation.create({
      data: {
        name: data.name,
        description: data.description || null,
      },
    })
  } catch (err: any) {
    console.error('Failed to create storage location:', err)
    return {
      error: 'Failed to create storage location. Please try again.',
    }
  }

  revalidatePath('/stock')
  revalidatePath('/purchases/new')
  return { success: true }
}
