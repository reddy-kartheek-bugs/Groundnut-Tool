import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'
import { Contact, ContactType } from './rules'
import { getTenantContext } from '@/lib/tenant'

export type { Contact, ContactType }

export interface GetContactsOptions {
  search?: string
  contactType?: ContactType | 'ALL'
  tenantId?: string
}

export async function getContacts(options: GetContactsOptions = {}): Promise<Contact[]> {
  const { search, contactType, tenantId: explicitTenantId } = options
  const tenantId = explicitTenantId || (await getTenantContext()).tenantId

  const where: Prisma.ContactWhereInput = {
    tenantId,
  }

  if (contactType && contactType !== 'ALL') {
    where.contactType = contactType as unknown as Prisma.ContactWhereInput['contactType']
  }

  if (search && search.trim().length > 0) {
    const term = search.trim()
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { phone: { contains: term, mode: 'insensitive' } },
      { location: { contains: term, mode: 'insensitive' } },
    ]
  }

  const contacts = await db.contact.findMany({
    where,
    orderBy: { name: 'asc' },
  })

  return contacts.map((c) => ({
    ...c,
    contactType: c.contactType as ContactType,
  }))
}

export async function getContactById(id: string, overrideTenantId?: string): Promise<Contact | null> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId

  const contact = await db.contact.findFirst({
    where: { id, tenantId },
  })

  if (!contact) return null

  return {
    ...contact,
    contactType: contact.contactType as ContactType,
  }
}

export async function getContactCounts(overrideTenantId?: string) {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId

  const counts = await db.contact.groupBy({
    by: ['contactType'],
    where: { tenantId },
    _count: {
      _all: true,
    },
  })

  const result = {
    ALL: 0,
    FARMER: 0,
    BROKER: 0,
    TRADER: 0,
    CUSTOMER: 0,
    BOTH: 0,
    EXTERNAL_MILL: 0,
  }

  let total = 0
  for (const item of counts) {
    if (item.contactType in result) {
      result[item.contactType as keyof typeof result] = item._count._all
    }
    total += item._count._all
  }
  result.ALL = total

  return result
}
