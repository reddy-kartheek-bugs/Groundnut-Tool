import { db } from '@/lib/db'
import { requireTenantAdmin } from '@/lib/tenant'
import { randomBytes } from 'crypto'
import { revalidatePath } from 'next/cache'
import { TenantStatus } from '@prisma/client'

/**
 * Retrieves existing valid share token or generates a new 32-char crypto token for a contact.
 * Restricted to Workspace Administrators (UBR-005).
 */
export async function getOrCreateContactShareToken(contactId: string): Promise<string> {
  const { tenantId } = await requireTenantAdmin()

  const contact = await db.contact.findFirst({
    where: { id: contactId, tenantId },
    select: { id: true, shareToken: true, shareTokenCreatedAt: true },
  })

  if (!contact) {
    throw new Error('Contact not found')
  }

  const maxAgeMs = 90 * 24 * 60 * 60 * 1000
  const isTokenValid =
    Boolean(contact.shareToken) &&
    Boolean(contact.shareTokenCreatedAt) &&
    Date.now() - new Date(contact.shareTokenCreatedAt!).getTime() <= maxAgeMs

  if (isTokenValid && contact.shareToken) {
    return contact.shareToken
  }

  const newToken = randomBytes(16).toString('hex')

  await db.contact.updateMany({
    where: { id: contact.id, tenantId },
    data: {
      shareToken: newToken,
      shareTokenCreatedAt: new Date(),
    },
  })

  return newToken
}

/**
 * Regenerates / revokes previous share token for a contact.
 * Restricted to Workspace Administrators (UBR-005).
 */
export async function rotateContactShareTokenAction(contactId: string) {
  const { tenantId } = await requireTenantAdmin()

  const contact = await db.contact.findFirst({
    where: { id: contactId, tenantId },
  })

  if (!contact) {
    throw new Error('Contact not found')
  }

  const newToken = randomBytes(16).toString('hex')

  await db.contact.updateMany({
    where: { id: contact.id, tenantId },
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
  isCombinedView?: boolean
  netBalanceDirection?: 'RECEIVABLE' | 'PAYABLE'
}

/**
 * Fetches secure, read-only public statement data for a contact using their public share token.
 * Enforces active tenant status, mandatory 90-day token expiry, and excludes internal payment notes.
 */
export async function getPublicStatementData(token: string): Promise<PublicStatementData | null> {
  const normalizedToken = (token || '').trim()
  if (!normalizedToken || normalizedToken.length < 16) return null

  const contact = await db.contact.findUnique({
    where: { shareToken: normalizedToken },
    include: {
      tenant: {
        select: {
          id: true,
          status: true,
          name: true,
          phone: true,
          upiId: true,
          upiPayeeName: true,
        },
      },
    },
  })

  if (!contact || !contact.tenant || !contact.tenantId) {
    return null
  }

  // Only serve public passbooks for active business tenants
  if (contact.tenant.status !== TenantStatus.ACTIVE) {
    return null
  }

  // Require an explicit token creation timestamp and enforce 90-day expiration
  if (!contact.shareTokenCreatedAt) {
    return null
  }
  const maxAgeMs = 90 * 24 * 60 * 60 * 1000
  const tokenAgeMs = Date.now() - new Date(contact.shareTokenCreatedAt).getTime()
  if (tokenAgeMs > maxAgeMs) {
    return null
  }

  const tenantId = contact.tenantId
  const supportsCustomer = ['CUSTOMER', 'BOTH', 'TRADER'].includes(contact.contactType)
  const supportsSupplier = ['FARMER', 'BROKER', 'BOTH', 'TRADER'].includes(contact.contactType)

  // Fetch tenant-scoped transactions
  const [sales, purchases, purchasePayments, salePayments] = await Promise.all([
    supportsCustomer
      ? db.sale.findMany({
          where: { customerId: contact.id, tenantId },
          include: {
            items: true,
            returns: true,
            payments: { orderBy: { paymentDate: 'asc' } },
          },
          orderBy: { saleDate: 'asc' },
        })
      : Promise.resolve([]),
    supportsSupplier
      ? db.purchase.findMany({
          where: { supplierId: contact.id, tenantId },
          include: {
            payments: { orderBy: { paymentDate: 'asc' } },
          },
          orderBy: { purchaseDate: 'asc' },
        })
      : Promise.resolve([]),
    supportsSupplier
      ? db.purchasePayment.findMany({
          where: { tenantId, purchase: { supplierId: contact.id, tenantId } },
          orderBy: { paymentDate: 'asc' },
        })
      : Promise.resolve([]),
    supportsCustomer
      ? db.salePayment.findMany({
          where: { tenantId, sale: { customerId: contact.id, tenantId } },
          orderBy: { paymentDate: 'asc' },
        })
      : Promise.resolve([]),
  ])

  const hasSales = sales.length > 0
  const hasPurchases = purchases.length > 0
  const isCombinedView = supportsCustomer && supportsSupplier && (hasSales && hasPurchases)
  const isCustomerView = supportsCustomer && (!supportsSupplier || hasSales)

  const ledger: StatementLedgerEntry[] = []
  let totalBilledOrSupplied = 0
  let totalReturnsDeducted = 0
  let totalPaid = 0
  let totalWeightKg = 0
  let totalBags = 0

  if (isCombinedView) {
    // Combined trading ledger (Sales increase counterparty balance; Purchases decrease/offset it)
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

    for (const pay of salePayments) {
      const payAmount = Number(pay.amount)
      totalPaid += payAmount
      ledger.push({
        id: `spay-${pay.id}`,
        date: pay.paymentDate.toISOString(),
        type: 'PAYMENT',
        reference: `Receipt (${pay.paymentMethod})`,
        description: `Payment received (${pay.paymentMethod})`,
        debit: 0,
        credit: payAmount,
        runningBalance: 0,
      })
    }

    for (const purchase of purchases) {
      const purAmount = Number(purchase.totalAmount)
      const purKg = Number(purchase.totalWeightKg)
      const purBags = Number(purchase.equivalentBags)
      totalWeightKg += purKg
      totalBags += purBags

      ledger.push({
        id: `pur-${purchase.id}`,
        date: purchase.purchaseDate.toISOString(),
        type: 'PURCHASE',
        reference: purchase.purchaseNumber,
        description: `Supplied ${purchase.variety}${purchase.quality ? ` (${purchase.quality})` : ''} Groundnuts`,
        weightKg: purKg,
        equivalentBags: purBags,
        ratePerBag: Number(purchase.ratePerBag),
        debit: 0,
        credit: purAmount,
        runningBalance: 0,
      })
    }

    for (const pay of purchasePayments) {
      const payAmount = Number(pay.amount)
      ledger.push({
        id: `ppay-${pay.id}`,
        date: pay.paymentDate.toISOString(),
        type: 'PAYMENT',
        reference: `Payout (${pay.paymentMethod})`,
        description: `Payment made to party (${pay.paymentMethod})`,
        debit: payAmount,
        credit: 0,
        runningBalance: 0,
      })
    }
  } else if (isCustomerView) {
    // Customer-side view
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

    // 2. Add customer payments (strictly omit internal staff notes)
    for (const pay of salePayments) {
      const payAmount = Number(pay.amount)
      totalPaid += payAmount
      ledger.push({
        id: `pay-${pay.id}`,
        date: pay.paymentDate.toISOString(),
        type: 'PAYMENT',
        reference: pay.paymentMethod || 'PAYMENT',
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

    // Strictly omit internal staff notes on public passbooks
    for (const pay of purchasePayments) {
      const payAmount = Number(pay.amount)
      totalPaid += payAmount
      ledger.push({
        id: `pay-${pay.id}`,
        date: pay.paymentDate.toISOString(),
        type: 'PAYMENT',
        reference: pay.paymentMethod || 'PAYMENT',
        description: `Payment made to supplier (${pay.paymentMethod})`,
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

  const roundedBal = Math.round(currentBal * 100) / 100
  const netBalanceDirection: 'RECEIVABLE' | 'PAYABLE' = isCombinedView
    ? roundedBal >= 0
      ? 'RECEIVABLE'
      : 'PAYABLE'
    : isCustomerView
    ? 'RECEIVABLE'
    : 'PAYABLE'
  const netBalanceDue = isCombinedView
    ? Math.abs(roundedBal)
    : Math.max(0, roundedBal)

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
      totalOrdersCount: sales.length + purchases.length,
      totalWeightKg: Math.round(totalWeightKg * 10) / 10,
      totalBags: Math.round(totalBags * 100) / 100,
    },
    ledger,
    isCustomerView,
    isCombinedView,
    netBalanceDirection,
  }
}
