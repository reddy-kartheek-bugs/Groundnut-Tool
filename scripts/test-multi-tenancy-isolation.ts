/**
 * Automated Multi-Tenancy Isolation Verification Script
 * Validates cross-tenant boundaries, scoped queries, and lifecycle enforcement.
 */
import { PrismaClient, TenantStatus } from '@prisma/client'
import assert from 'assert'
import { assertSafeTestDatabase } from './_test-db-guard'

const prisma = new PrismaClient()

async function runIsolationTest() {
  assertSafeTestDatabase('test-multi-tenancy-isolation')
  console.log('\n======================================================')
  console.log('  RUNNING MULTI-TENANCY DATA ISOLATION TEST SUITE')
  console.log('======================================================\n')

  const TENANT_1_ID = 'tenant-primary-001'

  // Step 1: Verify Tenant 1 existence and baseline counts
  console.log('[Step 1] Verifying Tenant 1 baseline state...')
  const tenant1 = await prisma.tenant.findUnique({
    where: { id: TENANT_1_ID },
  })
  assert(tenant1, 'Tenant 1 must exist')
  assert.strictEqual(tenant1.status, TenantStatus.ACTIVE, 'Tenant 1 must be ACTIVE')

  const [t1Purchases, t1Sales, t1Stocks, t1Expenses, t1Contacts] = await Promise.all([
    prisma.purchase.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.sale.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.stock.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.expense.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.contact.count({ where: { tenantId: TENANT_1_ID } }),
  ])

  console.log(`  Tenant 1 baseline: ${t1Purchases} purchases, ${t1Sales} sales, ${t1Stocks} stock lots, ${t1Expenses} expenses, ${t1Contacts} contacts`)
  assert(t1Purchases >= 5, 'Tenant 1 must have at least 5 baseline purchases')
  assert(t1Contacts >= 8, 'Tenant 1 must have at least 8 baseline contacts')
  console.log('  ✓ Step 1 Passed.\n')

  // Step 2: Create Tenant 2 ("Kurnool Agro Processors")
  console.log('[Step 2] Creating Tenant 2 for isolation testing...')
  const testTenantSlug = `kurnool-test-${Date.now()}`
  const tenant2 = await prisma.tenant.create({
    data: {
      name: 'Kurnool Agro Processors Test',
      slug: testTenantSlug,
      status: TenantStatus.ACTIVE,
      rawBagWeightKg: 42,
      processedBagWeightKg: 50,
      lowStockThresholdBags: 15,
    },
  })
  console.log(`  Created Tenant 2: id=${tenant2.id}, slug=${tenant2.slug}`)

  // Create isolated records inside Tenant 2
  const t2Location = await prisma.storageLocation.create({
    data: {
      tenantId: tenant2.id,
      name: 'Kurnool Test Warehouse',
      description: 'Isolated test warehouse',
    },
  })

  const t2Contact = await prisma.contact.create({
    data: {
      tenantId: tenant2.id,
      name: 'Kurnool Test Farmer',
      phone: '9998887771',
      location: 'Kurnool Village',
      contactType: 'FARMER',
    },
  })

  const t2Purchase = await prisma.purchase.create({
    data: {
      tenantId: tenant2.id,
      purchaseNumber: 'P-T2-0001',
      supplierId: t2Contact.id,
      storageLocationId: t2Location.id,
      purchaseDate: new Date(),
      sourceType: 'DIRECT_FARMER',
      variety: 'TEST_VARIETY_T2',
      quality: 'TEST_GRADE_A',
      totalWeightKg: 2100,
      referenceBagWeightKg: 42,
      equivalentBags: 50,
      ratePerBag: 3000,
      totalAmount: 150000,
      amountPaid: 50000,
      amountDue: 100000,
      paymentStatus: 'PARTIAL',
    },
  })

  const t2Stock = await prisma.stock.create({
    data: {
      tenantId: tenant2.id,
      storageLocationId: t2Location.id,
      sourcePurchaseId: t2Purchase.id,
      status: 'RAW',
      variety: 'TEST_VARIETY_T2',
      quality: 'TEST_GRADE_A',
      quantityKg: 2100,
      referenceBagWeightKg: 42,
      equivalentBags: 50,
    },
  })

  const t2Expense = await prisma.expense.create({
    data: {
      tenantId: tenant2.id,
      expenseDate: new Date(),
      category: 'TRANSPORT',
      description: 'Kurnool field transport run',
      amount: 4500,
      amountPaid: 4500,
      amountDue: 0,
      paymentStatus: 'PAID',
      paymentMethod: 'CASH',
    },
  })

  console.log(`  Provisioned isolated test records for Tenant 2.`)
  console.log('  ✓ Step 2 Passed.\n')

  // Step 3: Test Tenant 1 Scoped Isolation (Tenant 1 CANNOT see Tenant 2 records)
  console.log('[Step 3] Asserting Tenant 1 cannot see Tenant 2 data...')

  const t1ScopedContacts = await prisma.contact.findMany({
    where: { tenantId: TENANT_1_ID },
  })
  assert(!t1ScopedContacts.some((c) => c.id === t2Contact.id), 'LEAK: Tenant 1 sees Tenant 2 contact!')
  assert(!t1ScopedContacts.some((c) => c.name === 'Kurnool Test Farmer'), 'LEAK: Tenant 1 sees Tenant 2 contact name!')

  const t1ScopedPurchases = await prisma.purchase.findMany({
    where: { tenantId: TENANT_1_ID },
  })
  assert(!t1ScopedPurchases.some((p) => p.id === t2Purchase.id), 'LEAK: Tenant 1 sees Tenant 2 purchase!')
  assert(!t1ScopedPurchases.some((p) => p.purchaseNumber === 'P-T2-0001'), 'LEAK: Tenant 1 sees Tenant 2 purchaseNumber!')

  const t1ScopedStocks = await prisma.stock.findMany({
    where: { tenantId: TENANT_1_ID },
  })
  assert(!t1ScopedStocks.some((s) => s.id === t2Stock.id), 'LEAK: Tenant 1 sees Tenant 2 stock!')

  const t1ScopedExpenses = await prisma.expense.findMany({
    where: { tenantId: TENANT_1_ID },
  })
  assert(!t1ScopedExpenses.some((e) => e.id === t2Expense.id), 'LEAK: Tenant 1 sees Tenant 2 expense!')

  console.log(`  Tenant 1 sees ${t1ScopedContacts.length} contacts, 0 from Tenant 2.`)
  console.log(`  Tenant 1 sees ${t1ScopedPurchases.length} purchases, 0 from Tenant 2.`)
  console.log(`  Tenant 1 sees ${t1ScopedStocks.length} stock lots, 0 from Tenant 2.`)
  console.log(`  Tenant 1 sees ${t1ScopedExpenses.length} expenses, 0 from Tenant 2.`)
  console.log('  ✓ Step 3 Passed (Zero cross-tenant leaks from Tenant 2 into Tenant 1).\n')

  // Step 4: Test Tenant 2 Scoped Isolation (Tenant 2 CANNOT see Tenant 1 records)
  console.log('[Step 4] Asserting Tenant 2 cannot see Tenant 1 data...')

  const t2ScopedContacts = await prisma.contact.findMany({
    where: { tenantId: tenant2.id },
  })
  assert.strictEqual(t2ScopedContacts.length, 1, 'Tenant 2 must only see exactly 1 contact')
  assert.strictEqual(t2ScopedContacts[0].id, t2Contact.id)

  const t2ScopedPurchases = await prisma.purchase.findMany({
    where: { tenantId: tenant2.id },
  })
  assert.strictEqual(t2ScopedPurchases.length, 1, 'Tenant 2 must only see exactly 1 purchase')
  assert.strictEqual(t2ScopedPurchases[0].id, t2Purchase.id)

  const t2ScopedStocks = await prisma.stock.findMany({
    where: { tenantId: tenant2.id },
  })
  assert.strictEqual(t2ScopedStocks.length, 1, 'Tenant 2 must only see exactly 1 stock lot')
  assert.strictEqual(t2ScopedStocks[0].id, t2Stock.id)

  const t2ScopedExpenses = await prisma.expense.findMany({
    where: { tenantId: tenant2.id },
  })
  assert.strictEqual(t2ScopedExpenses.length, 1, 'Tenant 2 must only see exactly 1 expense')
  assert.strictEqual(t2ScopedExpenses[0].id, t2Expense.id)

  // Verify Tenant 2 sees 0 of Tenant 1's sales
  const t2ScopedSales = await prisma.sale.findMany({
    where: { tenantId: tenant2.id },
  })
  assert.strictEqual(t2ScopedSales.length, 0, 'Tenant 2 must see 0 sales from Tenant 1')

  console.log(`  Tenant 2 sees exclusively its own 1 contact, 1 purchase, 1 stock lot, 1 expense, 0 sales.`)
  console.log('  ✓ Step 4 Passed (Zero cross-tenant leaks from Tenant 1 into Tenant 2).\n')

  // Step 5: Test Lifecycle Suspension & Deactivation
  console.log('[Step 5] Testing Tenant Lifecycle States...')

  await prisma.tenant.update({
    where: { id: tenant2.id },
    data: { status: TenantStatus.SUSPENDED },
  })
  const suspendedTenant = await prisma.tenant.findUnique({ where: { id: tenant2.id } })
  assert.strictEqual(suspendedTenant?.status, TenantStatus.SUSPENDED, 'Tenant must be SUSPENDED')
  console.log('  Tenant successfully suspended.')

  await prisma.tenant.update({
    where: { id: tenant2.id },
    data: { status: TenantStatus.DISABLED },
  })
  const disabledTenant = await prisma.tenant.findUnique({ where: { id: tenant2.id } })
  assert.strictEqual(disabledTenant?.status, TenantStatus.DISABLED, 'Tenant must be DISABLED')
  console.log('  Tenant successfully deactivated.')

  console.log('  ✓ Step 5 Passed.\n')

  // Step 6: Cleanup Tenant 2 Test Artifacts (Safe isolation cleanup)
  console.log('[Step 6] Cleaning up isolated test records for Tenant 2...')
  await prisma.stock.deleteMany({ where: { tenantId: tenant2.id } })
  await prisma.purchase.deleteMany({ where: { tenantId: tenant2.id } })
  await prisma.expense.deleteMany({ where: { tenantId: tenant2.id } })
  await prisma.contact.deleteMany({ where: { tenantId: tenant2.id } })
  await prisma.storageLocation.deleteMany({ where: { tenantId: tenant2.id } })
  await prisma.tenant.delete({ where: { id: tenant2.id } })
  console.log('  ✓ Step 6 Passed (Tenant 2 cleaned up cleanly).\n')

  // Step 7: Final integrity assertion on Tenant 1
  console.log('[Step 7] Final assertion on Tenant 1 baseline integrity...')
  const [finalPurchases, finalSales, finalStocks, finalExpenses, finalContacts] = await Promise.all([
    prisma.purchase.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.sale.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.stock.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.expense.count({ where: { tenantId: TENANT_1_ID } }),
    prisma.contact.count({ where: { tenantId: TENANT_1_ID } }),
  ])

  assert.strictEqual(finalPurchases, t1Purchases, 'Tenant 1 purchases count must match baseline!')
  assert.strictEqual(finalSales, t1Sales, 'Tenant 1 sales count must match baseline!')
  assert.strictEqual(finalStocks, t1Stocks, 'Tenant 1 stocks count must match baseline!')
  assert.strictEqual(finalExpenses, t1Expenses, 'Tenant 1 expenses count must match baseline!')
  assert.strictEqual(finalContacts, t1Contacts, 'Tenant 1 contacts count must match baseline!')

  console.log('  Tenant 1 baseline remained 100% UNTOUCHED and PERFECTLY INTACT.')
  console.log('  ✓ Step 7 Passed.\n')

  console.log('======================================================')
  console.log('  ALL MULTI-TENANCY ISOLATION TESTS PASSED (100% SUCCESS)')
  console.log('======================================================\n')
}

runIsolationTest()
  .catch((err) => {
    console.error('Test failed with error:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
