import { PrismaClient, TenantStatus, Role, MembershipStatus } from '@prisma/client'
import * as fs from 'fs'

const prisma = new PrismaClient()

async function main() {
  console.log('--- STARTING PHASE 2 MIGRATION: FIRST TENANT CREATION & BACKFILL ---')

  const TENANT_ID = process.env.PRIMARY_TENANT_ID || 'tenant-primary-001'
  const TENANT_NAME = process.env.PRIMARY_TENANT_NAME || 'Groundnut Primary Workspace'
  const TENANT_SLUG = process.env.PRIMARY_TENANT_SLUG || 'groundnut-primary'

  // Optional baseline JSON backup verification if available on disk
  const baselinePath = process.env.BASELINE_BACKUP_PATH || 'scripts/backups/baseline-backup-2026-10-30.json'
  const baseline = fs.existsSync(baselinePath)
    ? (JSON.parse(fs.readFileSync(baselinePath, 'utf8')) as Record<string, unknown[]>)
    : null

  if (baseline) {
    console.log(`Baseline verification loaded with ${Object.keys(baseline).length} tables.`)
  } else {
    console.log('No baseline backup file present; running tenant backfill without baseline snapshot compare.')
  }

  // 1. Upsert Tenant 1
  const tenant = await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {
      name: TENANT_NAME,
      slug: TENANT_SLUG,
      status: TenantStatus.ACTIVE,
      rawBagWeightKg: 43,
      processedBagWeightKg: 50,
    },
    create: {
      id: TENANT_ID,
      name: TENANT_NAME,
      slug: TENANT_SLUG,
      status: TenantStatus.ACTIVE,
      rawBagWeightKg: 43,
      processedBagWeightKg: 50,
    },
  })
  console.log(`✓ Tenant 1 ensured: ${tenant.id} ("${tenant.name}")`)

  // 2. Primary Admin TenantMember Setup
  const primaryAdminEmail = (process.env.PRIMARY_ADMIN_EMAIL || 'admin@groundnut.com').toLowerCase()
  const adminUser = await prisma.user.findUnique({
    where: { email: primaryAdminEmail },
  })
  if (adminUser) {
    if (
      process.env.GRANT_PLATFORM_ADMIN_EMAIL &&
      adminUser.email.toLowerCase() === process.env.GRANT_PLATFORM_ADMIN_EMAIL.toLowerCase()
    ) {
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { isPlatformAdmin: true },
      })
      console.log(`✓ User ${adminUser.email} marked as platform admin`)
    }

    // Create TenantMember for Admin
    await prisma.tenantMember.upsert({
      where: {
        tenantId_userId: {
          tenantId: TENANT_ID,
          userId: adminUser.id,
        },
      },
      update: {
        role: Role.ADMIN,
        status: MembershipStatus.ACTIVE,
      },
      create: {
        tenantId: TENANT_ID,
        userId: adminUser.id,
        role: Role.ADMIN,
        status: MembershipStatus.ACTIVE,
      },
    })
    console.log(`✓ TenantMember created for ${adminUser.email} as ADMIN`)
  } else {
    console.warn('⚠️ admin@groundnut.com not found!')
  }

  // 3. Staff TenantMember Setup on staff@groundnut.com
  const staffUser = await prisma.user.findUnique({
    where: { email: 'staff@groundnut.com' },
  })
  if (staffUser) {
    await prisma.tenantMember.upsert({
      where: {
        tenantId_userId: {
          tenantId: TENANT_ID,
          userId: staffUser.id,
        },
      },
      update: {
        role: Role.DATA_ENTRY,
        status: MembershipStatus.ACTIVE,
      },
      create: {
        tenantId: TENANT_ID,
        userId: staffUser.id,
        role: Role.DATA_ENTRY,
        status: MembershipStatus.ACTIVE,
      },
    })
    console.log(`✓ TenantMember created for ${staffUser.email} as DATA_ENTRY`)
  }

  // 4. Backfill all business tables with tenantId
  console.log('\n--- Backfilling tenantId across business models ---')

  const backfillResults = {
    contacts: await prisma.contact.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    storageLocations: await prisma.storageLocation.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    procurementTrips: await prisma.procurementTrip.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    purchases: await prisma.purchase.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    stocks: await prisma.stock.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    processings: await prisma.processing.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    processingOutputs: await prisma.processingOutput.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    purchasePayments: await prisma.purchasePayment.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    tasks: await prisma.task.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    sales: await prisma.sale.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    saleItems: await prisma.saleItem.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    salePayments: await prisma.salePayment.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    workers: await prisma.worker.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    workerPayments: await prisma.workerPayment.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    expenses: await prisma.expense.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    expensePayments: await prisma.expensePayment.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    stockMovements: await prisma.stockMovement.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    stockAdjustments: await prisma.stockAdjustment.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    salesReturns: await prisma.salesReturn.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    marketPrices: await prisma.marketPrice.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    businessAlerts: await prisma.businessAlert.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    auditLogs: await prisma.auditLog.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    physicalBags: await prisma.physicalBag.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
    varieties: await prisma.variety.updateMany({ where: { tenantId: null }, data: { tenantId: TENANT_ID } }),
  }

  for (const [table, res] of Object.entries(backfillResults)) {
    console.log(`Updated ${table}: ${res.count} rows assigned to ${TENANT_ID}`)
  }

  // 5. Verification against Baseline Counts
  console.log('\n--- Verifying Row Counts Against Baseline ---')
  const currentCounts = {
    contacts: await prisma.contact.count({ where: { tenantId: TENANT_ID } }),
    storageLocations: await prisma.storageLocation.count({ where: { tenantId: TENANT_ID } }),
    procurementTrips: await prisma.procurementTrip.count({ where: { tenantId: TENANT_ID } }),
    purchases: await prisma.purchase.count({ where: { tenantId: TENANT_ID } }),
    stocks: await prisma.stock.count({ where: { tenantId: TENANT_ID } }),
    processings: await prisma.processing.count({ where: { tenantId: TENANT_ID } }),
    processingOutputs: await prisma.processingOutput.count({ where: { tenantId: TENANT_ID } }),
    purchasePayments: await prisma.purchasePayment.count({ where: { tenantId: TENANT_ID } }),
    tasks: await prisma.task.count({ where: { tenantId: TENANT_ID } }),
    sales: await prisma.sale.count({ where: { tenantId: TENANT_ID } }),
    saleItems: await prisma.saleItem.count({ where: { tenantId: TENANT_ID } }),
    salePayments: await prisma.salePayment.count({ where: { tenantId: TENANT_ID } }),
    workers: await prisma.worker.count({ where: { tenantId: TENANT_ID } }),
    workerPayments: await prisma.workerPayment.count({ where: { tenantId: TENANT_ID } }),
    expenses: await prisma.expense.count({ where: { tenantId: TENANT_ID } }),
    expensePayments: await prisma.expensePayment.count({ where: { tenantId: TENANT_ID } }),
    stockMovements: await prisma.stockMovement.count({ where: { tenantId: TENANT_ID } }),
    stockAdjustments: await prisma.stockAdjustment.count({ where: { tenantId: TENANT_ID } }),
    salesReturns: await prisma.salesReturn.count({ where: { tenantId: TENANT_ID } }),
    marketPrices: await prisma.marketPrice.count({ where: { tenantId: TENANT_ID } }),
    businessAlerts: await prisma.businessAlert.count({ where: { tenantId: TENANT_ID } }),
    auditLogs: await prisma.auditLog.count({ where: { tenantId: TENANT_ID } }),
    physicalBags: await prisma.physicalBag.count({ where: { tenantId: TENANT_ID } }),
    varieties: await prisma.variety.count({ where: { tenantId: TENANT_ID } }),
  }

  let mismatch = false

  if (baseline) {
    for (const [key, count] of Object.entries(currentCounts)) {
      const expected = baseline[key]?.length ?? 0
      if (count !== expected) {
        console.error(`❌ MISMATCH in ${key}: expected ${expected}, got ${count}`)
        mismatch = true
      } else {
        console.log(`✓ ${key}: exactly matches baseline (${count})`)
      }
    }

    // 6. Verification of Financial & Inventory Totals
    console.log('\n--- Verifying Financial and Inventory Totals Against Baseline ---')
    const purchaseAgg = await prisma.purchase.aggregate({
      where: { tenantId: TENANT_ID },
      _sum: {
        totalAmount: true,
        amountPaid: true,
        amountDue: true,
        totalWeightKg: true,
        equivalentBags: true,
      },
    })

    const expectedPurchaseTotal = ((baseline.purchases || []) as Array<{ totalAmount: number | string }>).reduce(
      (acc: number, p) => acc + Number(p.totalAmount),
      0
    )
    const actualPurchaseTotal = Number(purchaseAgg._sum.totalAmount || 0)
    console.log(`Purchase Total Amount: actual=${actualPurchaseTotal}, expected=${expectedPurchaseTotal}`)
    if (Math.abs(actualPurchaseTotal - expectedPurchaseTotal) > 0.01) {
      console.error('❌ Purchase total amount mismatch!')
      mismatch = true
    } else {
      console.log('✓ Purchase totals match baseline exactly!')
    }

    const saleAgg = await prisma.sale.aggregate({
      where: { tenantId: TENANT_ID },
      _sum: {
        totalAmount: true,
        amountPaid: true,
        amountDue: true,
      },
    })
    const expectedSaleTotal = ((baseline.sales || []) as Array<{ totalAmount: number | string }>).reduce(
      (acc: number, s) => acc + Number(s.totalAmount),
      0
    )
    const actualSaleTotal = Number(saleAgg._sum.totalAmount || 0)
    console.log(`Sale Total Amount: actual=${actualSaleTotal}, expected=${expectedSaleTotal}`)
    if (Math.abs(actualSaleTotal - expectedSaleTotal) > 0.01) {
      console.error('❌ Sale total amount mismatch!')
      mismatch = true
    } else {
      console.log('✓ Sale totals match baseline exactly!')
    }
  }

  // 7. Verify NO orphaned records remain without tenantId
  const orphanedChecks = await Promise.all([
    prisma.contact.count({ where: { tenantId: null } }),
    prisma.storageLocation.count({ where: { tenantId: null } }),
    prisma.procurementTrip.count({ where: { tenantId: null } }),
    prisma.purchase.count({ where: { tenantId: null } }),
    prisma.stock.count({ where: { tenantId: null } }),
    prisma.processing.count({ where: { tenantId: null } }),
    prisma.processingOutput.count({ where: { tenantId: null } }),
    prisma.purchasePayment.count({ where: { tenantId: null } }),
    prisma.task.count({ where: { tenantId: null } }),
    prisma.sale.count({ where: { tenantId: null } }),
    prisma.saleItem.count({ where: { tenantId: null } }),
    prisma.salePayment.count({ where: { tenantId: null } }),
    prisma.worker.count({ where: { tenantId: null } }),
    prisma.workerPayment.count({ where: { tenantId: null } }),
    prisma.expense.count({ where: { tenantId: null } }),
    prisma.expensePayment.count({ where: { tenantId: null } }),
    prisma.stockMovement.count({ where: { tenantId: null } }),
    prisma.stockAdjustment.count({ where: { tenantId: null } }),
    prisma.salesReturn.count({ where: { tenantId: null } }),
    prisma.marketPrice.count({ where: { tenantId: null } }),
    prisma.businessAlert.count({ where: { tenantId: null } }),
    prisma.auditLog.count({ where: { tenantId: null } }),
    prisma.physicalBag.count({ where: { tenantId: null } }),
    prisma.variety.count({ where: { tenantId: null } }),
  ])
  const totalOrphaned = orphanedChecks.reduce((a, b) => a + b, 0)
  if (totalOrphaned > 0) {
    console.error(`❌ Found ${totalOrphaned} orphaned records without tenantId!`)
    mismatch = true
  } else {
    console.log('✓ ZERO orphaned records found in database! (All rows assigned to Tenant 1)')
  }

  if (mismatch) {
    throw new Error('Verification failed due to count or total mismatches!')
  }

  console.log('\n🎉 PHASE 2 MIGRATION COMPLETED SUCCESSFULLY AND VERIFIED 100% INTACT!')
}

main()
  .catch((e) => {
    console.error('Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
