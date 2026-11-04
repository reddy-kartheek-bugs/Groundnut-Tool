import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { getTenantContext } from '@/lib/tenant'
import { randomBytes } from 'crypto'
import { revalidatePath } from 'next/cache'

/**
 * Retrieves existing share token or generates a new 24-char crypto token for a contact.
 */
export async function getOrCreateContactShareToken(contactId: string): Promise<string> {
  const { tenantId } = await getTenantContext()
  await requireAuth()

  const contact = await db.contact.findFirst({
    where: { id: contactId, tenantId },
    select: { id: true, shareToken: true },
  })

  if (!contact) {
    throw new Error('Contact not found')
  }

  if (contact.shareToken) {
    return contact.shareToken
  }

  const newToken = randomBytes(16).toString('hex')

  await db.contact.update({
    where: { id: contact.id },
    data: {
      shareToken: newToken,
      shareTokenCreatedAt: new Date(),
    },
  })

  return newToken
}

/**
 * Regenerates / revokes previous share token for a contact.
 */
export async function rotateContactShareTokenAction(contactId: string) {
  const { tenantId } = await getTenantContext()
  await requireAuth()

  const contact = await db.contact.findFirst({
    where: { id: contactId, tenantId },
  })

  if (!contact) {
    throw new Error('Contact not found')
  }

  const newToken = randomBytes(16).toString('hex')

  await db.contact.update({
    where: { id: contact.id },
    data: {
      shareToken: newToken,
      shareTokenCreatedAt: new Date(),
    },
  })

  revalidatePath(`/contacts/${contactId}`)
  return { success: true, token: newToken }
}

export interface StatementLedgerEntry {
  id: string
  date: string
  type: 'SALE' | 'SALE_RETURN' | 'PURCHASE' | 'PAYMENT'
  reference: string
  description: string
  weightKg?: number
  equivalentBags?: number
  ratePerBag?: number
  debit: number // Increases amount owed
  credit: number // Decreases amount owed
  runningBalance: number
}

export interface PublicStatementData {
  business: {
    name: string
    phone?: string | null
    upiId?: string | null
    upiPayeeName?: string | null
  }
  contact: {
    name: string
    phone?: string | null
    location?: string | null
    contactType: string
    shareToken: string
  }
  asOfDate: string
  summary: {
    totalBilledOrSupplied: number
    totalReturnsDeducted: number
    totalPaid: number
    netBalanceDue: number
    totalOrdersCount: number
    totalWeightKg: number
    totalBags: number
  }
  ledger: StatementLedgerEntry[]
  isCustomerView: boolean
}

/**
 * Fetches secure, read-only public statement data for a contact using their public share token.
 * Excludes sensitive tenant cost, profit, and internal notes.
 */
export async function getPublicStatementData(token: string): Promise<PublicStatementData | null> {
  if (!token || token.trim().length === 0) return null

  const contact = await db.contact.findUnique({
    where: { shareToken: token },
    include: {
      tenant: {
        select: {
          name: true,
          phone: true,
          upiId: true,
          upiPayeeName: true,
        },
      },
    },
  })

  if (!contact || !contact.tenant) {
    return null
  }

  // Token Expiration Guard: Enforce 90-day validity window for public statements (SEC-10)
  if (contact.shareTokenCreatedAt) {
    const maxAgeMs = 90 * 24 * 60 * 60 * 1000
    const tokenAgeMs = Date.now() - new Date(contact.shareTokenCreatedAt).getTime()
    if (tokenAgeMs > maxAgeMs) {
      return null
    }
  }

  const isCustomer = contact.contactType === 'CUSTOMER' || contact.contactType === 'BOTH'
  const isFarmer = contact.contactType === 'FARMER' || contact.contactType === 'BROKER'

  // Fetch relevant transactions based on whether party is a customer or supplier/farmer
  const [sales, purchases, purchasePayments, salePayments] = await Promise.all([
    isCustomer
      ? db.sale.findMany({
          where: { customerId: contact.id },
          include: {
            items: true,
            returns: true,
            payments: { orderBy: { paymentDate: 'asc' } },
          },
          orderBy: { saleDate: 'asc' },
        })
      : Promise.resolve([]),
    isFarmer
      ? db.purchase.findMany({
          where: { supplierId: contact.id },
          include: {
            payments: { orderBy: { paymentDate: 'asc' } },
          },
          orderBy: { purchaseDate: 'asc' },
        })
      : Promise.resolve([]),
    isFarmer
      ? db.purchasePayment.findMany({
          where: { purchase: { supplierId: contact.id } },
          orderBy: { paymentDate: 'asc' },
        })
      : Promise.resolve([]),
    isCustomer
      ? db.salePayment.findMany({
          where: { sale: { customerId: contact.id } },
          orderBy: { paymentDate: 'asc' },
        })
      : Promise.resolve([]),
  ])

  const ledger: StatementLedgerEntry[] = []
  let totalBilledOrSupplied = 0
  let totalReturnsDeducted = 0
  let totalPaid = 0
  let totalWeightKg = 0
  let totalBags = 0

  if (isCustomer) {
    // 1. Add all sales
    for (const sale of sales) {
      const grossAmount = sale.items.reduce((s, it) => s + Number(it.amount), 0)
      const saleKg = sale.items.reduce((s, it) => s + Number(it.quantityKg), 0)
      const saleBags = sale.items.reduce((s, it) => s + Number(it.equivalentBags), 0)

      totalBilledOrSupplied += grossAmount
      totalWeightKg += saleKg
      totalBags += saleBags

      ledger.push({
        id: `sale-${sale.id}`,
        date: sale.saleDate.toISOString(),
        type: 'SALE',
        reference: sale.saleNumber,
        description: `Sale of ${sale.items.map((i) => `${i.quality} (${i.sizeGrade})`).join(', ')}`,
        weightKg: saleKg,
        equivalentBags: saleBags,
        ratePerBag: sale.items[0]?.ratePerBag ? Number(sale.items[0].ratePerBag) : undefined,
        debit: grossAmount,
        credit: 0,
        runningBalance: 0,
      })

      // Returns deductions
      for (const ret of sale.returns) {
        const retAmount = Number(ret.deductedAmount)
        totalReturnsDeducted += retAmount
        ledger.push({
          id: `ret-${ret.id}`,
          date: ret.createdAt.toISOString(),
          type: 'SALE_RETURN',
          reference: ret.returnNumber,
          description: `Return deduction: ${ret.quality} (${ret.sizeGrade})`,
          weightKg: Number(ret.quantityKg),
          equivalentBags: Number(ret.equivalentBags),
          ratePerBag: Number(ret.ratePerBag),
          debit: 0,
          credit: retAmount,
          runningBalance: 0,
        })
      }
    }

    // 2. Add customer payments
    for (const pay of salePayments) {
      const payAmount = Number(pay.amount)
      totalPaid += payAmount
      ledger.push({
        id: `pay-${pay.id}`,
        date: pay.paymentDate.toISOString(),
        type: 'PAYMENT',
        reference: pay.notes || 'PAYMENT',
        description: `Payment received (${pay.paymentMethod})`,
        debit: 0,
        credit: payAmount,
        runningBalance: 0,
      })
    }
  } else {
    // Farmer / Supplier view
    for (const purchase of purchases) {
      const purAmount = Number(purchase.totalAmount)
      const purKg = Number(purchase.totalWeightKg)
      const purBags = Number(purchase.equivalentBags)

      totalBilledOrSupplied += purAmount
      totalWeightKg += purKg
      totalBags += purBags

      ledger.push({
        id: `pur-${purchase.id}`,
        date: purchase.purchaseDate.toISOString(),
        type: 'PURCHASE',
        reference: purchase.purchaseNumber,
        description: `${purchase.variety}${purchase.quality ? ` (${purchase.quality})` : ''} Groundnuts`,
        weightKg: purKg,
        equivalentBags: purBags,
        ratePerBag: Number(purchase.ratePerBag),
        debit: purAmount, // amount owed to farmer
        credit: 0,
        runningBalance: 0,
      })
    }

    for (const pay of purchasePayments) {
      const payAmount = Number(pay.amount)
      totalPaid += payAmount
      ledger.push({
        id: `pay-${pay.id}`,
        date: pay.paymentDate.toISOString(),
        type: 'PAYMENT',
        reference: pay.notes || 'PAYMENT',
        description: `Payment made to farmer (${pay.paymentMethod})`,
        debit: 0,
        credit: payAmount,
        runningBalance: 0,
      })
    }
  }

  // Sort chronological by date
  ledger.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  // Compute running balance
  let currentBal = 0
  for (const entry of ledger) {
    currentBal = currentBal + entry.debit - entry.credit
    entry.runningBalance = Math.round(currentBal * 100) / 100
  }

  const netBalanceDue = Math.max(0, Math.round(currentBal * 100) / 100)

  return {
    business: {
      name: contact.tenant.name,
      phone: contact.tenant.phone,
      upiId: contact.tenant.upiId,
      upiPayeeName: contact.tenant.upiPayeeName,
    },
    contact: {
      name: contact.name,
      phone: contact.phone,
      location: contact.location,
      contactType: contact.contactType,
      shareToken: contact.shareToken!,
    },
    asOfDate: new Date().toISOString(),
    summary: {
      totalBilledOrSupplied: Math.round(totalBilledOrSupplied * 100) / 100,
      totalReturnsDeducted: Math.round(totalReturnsDeducted * 100) / 100,
      totalPaid: Math.round(totalPaid * 100) / 100,
      netBalanceDue,
      totalOrdersCount: isCustomer ? sales.length : purchases.length,
      totalWeightKg: Math.round(totalWeightKg * 10) / 10,
      totalBags: Math.round(totalBags * 100) / 100,
    },
    ledger,
    isCustomerView: isCustomer,
  }
}
