'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { getTenantContext } from '@/lib/tenant'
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
  const context = await getTenantContext()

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
      where: { phone: validated.data.phone, tenantId: context.tenantId },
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
        tenantId: context.tenantId,
        name: validated.data.name,
        phone: validated.data.phone || null,
        location: validated.data.location || null,
        contactType: validated.data.contactType,
        notes: validated.data.notes || null,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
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
  const context = await getTenantContext()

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
    const existing = await db.contact.findFirst({
      where: { id: contactId, tenantId: context.tenantId },
    })

    if (!existing) {
      return { error: 'Contact record not found in your business.' }
    }

    if (validated.data.phone) {
      const duplicatePhone = await db.contact.findFirst({
        where: {
          phone: validated.data.phone,
          tenantId: context.tenantId,
          NOT: { id: existing.id },
        },
        select: { name: true, contactType: true },
      })
      if (duplicatePhone) {
        return {
          fieldErrors: {
            phone: [
              `A contact with phone ${validated.data.phone} already exists (${duplicatePhone.name} - ${duplicatePhone.contactType}).`,
            ],
          },
        }
      }
    }

    await db.contact.update({
      where: { id: existing.id },
      data: {
        name: validated.data.name,
        phone: validated.data.phone || null,
        location: validated.data.location || null,
        contactType: validated.data.contactType,
        notes: validated.data.notes || null,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'UPDATE',
      entityType: 'CONTACT',
      entityId: contactId,
      entityCode: validated.data.name,
      description: `Contact updated: ${validated.data.name} (${validated.data.contactType})`,
      beforeData: {
        name: existing.name,
        phone: existing.phone,
        location: existing.location,
        contactType: existing.contactType,
      },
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
  const context = await getTenantContext()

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
        where: { phone: validated.data.phone, tenantId: context.tenantId },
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
        tenantId: context.tenantId,
        name: validated.data.name,
        phone: validated.data.phone || null,
        location: validated.data.location || null,
        contactType: validated.data.contactType,
      },
    })

    await recordAuditLog({
      tenantId: context.tenantId,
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
  const context = await getTenantContext()

  try {
    const contact = await db.contact.findFirst({
      where: { id: contactId, tenantId: context.tenantId },
      include: {
        _count: {
          select: {
            suppliedPurchases: true,
            brokeredPurchases: true,
            sales: true,
            tasks: true,
            externalMillProcessings: true,
            salesReturns: true,
          },
        },
      },
    })

    if (!contact) {
      return { error: 'Contact record not found.' }
    }

    const counts = contact._count || {}
    const suppliedCount = Number(counts.suppliedPurchases || 0)
    const brokeredCount = Number(counts.brokeredPurchases || 0)
    const salesCount = Number(counts.sales || 0)
    const tasksCount = Number(counts.tasks || 0)
    const millCount = Number(counts.externalMillProcessings || 0)
    const returnsCount = Number(counts.salesReturns || 0)

    if (
      suppliedCount > 0 ||
      brokeredCount > 0 ||
      salesCount > 0 ||
      tasksCount > 0 ||
      millCount > 0 ||
      returnsCount > 0
    ) {
      return {
        error:
          'Cannot delete this contact because they have linked purchase, sale, processing, return, or task records. Retaining contact history is required for auditability.',
      }
    }

    const deleted = await db.contact.deleteMany({
      where: { id: contact.id, tenantId: context.tenantId },
    })

    if (deleted.count === 0) {
      return { error: 'Contact record not found.' }
    }

    await recordAuditLog({
      tenantId: context.tenantId,
      action: 'DELETE',
      entityType: 'CONTACT',
      entityId: contactId,
      entityCode: contact.name,
      description: `Contact deleted: ${contact.name}`,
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
