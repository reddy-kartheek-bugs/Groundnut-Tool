'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { recordAuditLog } from '@/modules/audit/service'
import { contactSchema, CreateContactInput, ContactType } from './rules'

export type ContactFormState = {
  error?: string
  fieldErrors?: Record<string, string[]>
  success?: boolean
}

export async function createContactAction(
  prevState: ContactFormState | null,
  formData: FormData
): Promise<ContactFormState> {
  await requireAuth()

  const rawData: CreateContactInput = {
    name: (formData.get('name') as string) || '',
    phone: (formData.get('phone') as string) || '',
    location: (formData.get('location') as string) || '',
    contactType: (formData.get('contactType') as ContactType) || 'FARMER',
    notes: (formData.get('notes') as string) || '',
  }

  const validated = contactSchema.safeParse(rawData)

  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  if (validated.data.phone) {
    const existing = await db.contact.findFirst({
      where: { phone: validated.data.phone },
      select: { name: true, contactType: true },
    })
    if (existing) {
      return {
        fieldErrors: {
          phone: [`A contact with phone ${validated.data.phone} already exists (${existing.name} - ${existing.contactType}).`],
        },
      }
    }
  }

  try {
    const contact = await db.contact.create({
      data: {
        name: validated.data.name,
        phone: validated.data.phone || null,
        location: validated.data.location || null,
        contactType: validated.data.contactType,
        notes: validated.data.notes || null,
      },
    })

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'CONTACT',
      entityId: contact.id,
      entityCode: contact.name,
      description: `Contact created: ${contact.name} (${contact.contactType})`,
      afterData: {
        name: contact.name,
        phone: contact.phone,
        location: contact.location,
        contactType: contact.contactType,
      },
    })
  } catch (error) {
    console.error('Error creating contact:', error)
    return {
      error: 'Failed to create contact. Please try again.',
    }
  }

  revalidatePath('/contacts')
  redirect('/contacts')
}

export async function updateContactAction(
  contactId: string,
  prevState: ContactFormState | null,
  formData: FormData
): Promise<ContactFormState> {
  await requireAuth()

  const rawData: CreateContactInput = {
    name: (formData.get('name') as string) || '',
    phone: (formData.get('phone') as string) || '',
    location: (formData.get('location') as string) || '',
    contactType: (formData.get('contactType') as ContactType) || 'FARMER',
    notes: (formData.get('notes') as string) || '',
  }

  const validated = contactSchema.safeParse(rawData)

  if (!validated.success) {
    return {
      fieldErrors: validated.error.flatten().fieldErrors,
    }
  }

  try {
    const existing = await db.contact.findUnique({
      where: { id: contactId },
    })

    await db.contact.update({
      where: { id: contactId },
      data: {
        name: validated.data.name,
        phone: validated.data.phone || null,
        location: validated.data.location || null,
        contactType: validated.data.contactType,
        notes: validated.data.notes || null,
      },
    })

    await recordAuditLog({
      action: 'UPDATE',
      entityType: 'CONTACT',
      entityId: contactId,
      entityCode: validated.data.name,
      description: `Contact updated: ${validated.data.name} (${validated.data.contactType})`,
      beforeData: existing
        ? {
            name: existing.name,
            phone: existing.phone,
            location: existing.location,
            contactType: existing.contactType,
          }
        : undefined,
      afterData: {
        name: validated.data.name,
        phone: validated.data.phone,
        location: validated.data.location,
        contactType: validated.data.contactType,
      },
    })
  } catch (error) {
    console.error('Error updating contact:', error)
    return {
      error: 'Failed to update contact details.',
    }
  }

  revalidatePath('/contacts')
  revalidatePath(`/contacts/${contactId}`)
  redirect('/contacts')
}

export async function quickCreateContactAction(data: {
  name: string
  phone?: string
  location?: string
  contactType: ContactType
}): Promise<{
  success: boolean
  contact?: {
    id: string
    name: string
    phone: string | null
    location: string | null
    contactType: string
  }
  error?: string
}> {
  await requireAuth()

  const validated = contactSchema.safeParse({
    name: data.name,
    phone: data.phone || '',
    location: data.location || '',
    contactType: data.contactType,
  })

  if (!validated.success) {
    const first = Object.values(validated.error.flatten().fieldErrors)[0]?.[0]
    return { success: false, error: first || 'Validation failed' }
  }

  try {
    if (validated.data.phone) {
      const existing = await db.contact.findFirst({
        where: { phone: validated.data.phone },
        select: {
          id: true,
          name: true,
          phone: true,
          location: true,
          contactType: true,
        },
      })
      if (existing) {
        return {
          success: true,
          contact: existing,
        }
      }
    }
    const contact = await db.contact.create({
      data: {
        name: validated.data.name,
        phone: validated.data.phone || null,
        location: validated.data.location || null,
        contactType: validated.data.contactType,
      },
    })

    await recordAuditLog({
      action: 'CREATE',
      entityType: 'CONTACT',
      entityId: contact.id,
      entityCode: contact.name,
      description: `Contact created: ${contact.name} (${contact.contactType})`,
      afterData: {
        name: contact.name,
        phone: contact.phone,
        location: contact.location,
        contactType: contact.contactType,
      },
    })

    revalidatePath('/contacts')
    return {
      success: true,
      contact: {
        id: contact.id,
        name: contact.name,
        phone: contact.phone,
        location: contact.location,
        contactType: contact.contactType,
      },
    }
  } catch (error) {
    console.error('Error quick creating contact:', error)
    return {
      success: false,
      error: 'Failed to create contact. Please try again.',
    }
  }
}

export async function deleteContactAction(contactId: string): Promise<ContactFormState> {
  await requireAuth()

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contactDelegate = (db as any).contact
    const countInclude: Record<string, unknown> = {
      _count: {
        select: {
          suppliedPurchases: true,
          brokeredPurchases: true,
          sales: true,
          tasks: true,
        },
      },
    }

    const contact = await contactDelegate.findUnique({
      where: { id: contactId },
      include: countInclude,
    })

    if (!contact) {
      return { error: 'Contact record not found.' }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const counts = (contact as any)._count || {}
    const suppliedCount = Number(counts.suppliedPurchases || 0)
    const brokeredCount = Number(counts.brokeredPurchases || 0)
    const salesCount = Number(counts.sales || 0)
    const tasksCount = Number(counts.tasks || 0)

    if (
      suppliedCount > 0 ||
      brokeredCount > 0 ||
      salesCount > 0 ||
      tasksCount > 0
    ) {
      return {
        error:
          'Cannot delete this contact because they have linked purchase, sale, or task records. Archiving or retaining contact is required for audit history.',
      }
    }

    await db.contact.delete({
      where: { id: contactId },
    })

    revalidatePath('/contacts')
    return { success: true }
  } catch (error) {
    console.error('Error deleting contact:', error)
    return {
      error: 'Could not delete contact. Please try again.',
    }
  }
}
