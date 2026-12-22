import { db } from '../lib/db'
import {
  calculateDueDateStatus,
} from '../modules/finance/follow-up-rules'
import {
  getCustomerFollowUps,
  getSupplierFollowUps,
  getExpenseFollowUps,
  getPaymentFollowUpSummary,
} from '../modules/finance/follow-up-queries'
import { assertSafeTestDatabase } from './_test-db-guard'

async function runTests() {
  assertSafeTestDatabase('test-payment-followups')
  console.log('=================================================================')
  console.log('--- STARTING PAYMENT FOLLOW-UPS & DUE DATES VERIFICATION TESTS ---')
  console.log('=================================================================\n')

  let passed = 0
  let failed = 0

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`)
      passed++
    } else {
      console.error(`❌ FAIL: ${testName}${detail ? ` (${detail})` : ''}`)
      failed++
    }
  }

  // Pure logic tests first: Due Date calculations
  const now = new Date()
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
  const inTenDays = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000)

  // Status calculation verification
  assert(calculateDueDateStatus(null) === 'NO_DUE_DATE', 'Null due date is NO_DUE_DATE')
  assert(calculateDueDateStatus(undefined) === 'NO_DUE_DATE', 'Undefined due date is NO_DUE_DATE')
  assert(calculateDueDateStatus(yesterday) === 'OVERDUE', 'Yesterday due date is OVERDUE')
  assert(calculateDueDateStatus(now) === 'DUE_TODAY', 'Today due date is DUE_TODAY')
  assert(calculateDueDateStatus(tomorrow) === 'DUE_SOON', 'Tomorrow due date is DUE_SOON')
  assert(calculateDueDateStatus(inTwoDays) === 'DUE_SOON', 'In 2 days due date is DUE_SOON')
  assert(calculateDueDateStatus(inTenDays) === 'UPCOMING', 'In 10 days due date is UPCOMING')

  // Setup isolated test entities with unique suffix
  const testSuffix = `_tf_${Date.now()}`

  // Clean-up tracker IDs
  let testCustomerId = ''
  let testSaleId1 = ''
  let testSupplierId = ''
  let testPurchaseId1 = ''
  let testExpenseId1 = ''
  let testTaskId1 = ''
  let testLocationId = ''

  try {
    const tenant = await db.tenant.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!tenant) throw new Error('No tenant found in test database')
    const tenantId = tenant.id

    // 1. Get or create a StorageLocation
    let loc = await db.storageLocation.findFirst({ where: { tenantId } })
    if (!loc) {
      loc = await db.storageLocation.create({
        data: { tenantId, name: `Test Warehouse ${testSuffix}` },
      })
      testLocationId = loc.id
    }

    console.log('\n--- TEST 1: CUSTOMER FOLLOW-UP & DUE DATE CATEGORIZATION ---')
    // Create customer with an outstanding sale
    const customer = await db.contact.create({
      data: {
        tenantId,
        name: `Test Customer Trader ${testSuffix}`,
        phone: '9988776655',
        location: 'Hyderabad Mandi',
        contactType: 'CUSTOMER',
      },
    })
    testCustomerId = customer.id

    const sale1 = await db.sale.create({
      data: {
        tenantId,
        saleNumber: `S-TEST-${Date.now()}`,
        customerId: testCustomerId,
        saleDate: new Date(),
        totalAmount: 100000,
        amountPaid: 0,
        amountDue: 100000,
        paymentStatus: 'UNPAID',
        items: {
          create: {
            tenantId,
            storageLocationId: loc.id,
            variety: 'TMV-2',
            quality: 'Bold',
            sizeGrade: 'Medium',
            quantityKg: 1000,
            equivalentBags: 20,
            ratePerBag: 5000,
            amount: 100000,
          },
        },
      },
    })
    testSaleId1 = sale1.id

    // Verify appears in To Receive with correct balance and No due date
    let custFollowUps = await getCustomerFollowUps({ search: testSuffix })
    assert(custFollowUps.length === 1, 'Customer appears in To Receive follow-ups')
    assert(custFollowUps[0].totalOutstanding === 100000, 'Correct customer outstanding ₹100,000 shown')
    assert(custFollowUps[0].dueDateStatus === 'NO_DUE_DATE', 'No due date is shown if none recorded')

    // TEST 6: Verify it does NOT appear as overdue when no promised date exists
    assert(custFollowUps[0].dueDateStatus !== 'OVERDUE', 'TEST 6: Without promised date, does NOT appear as overdue')

    // Set promised payment date to tomorrow (Due Soon)
    await db.contact.update({
      where: { id: testCustomerId },
      data: { promisedPaymentDate: tomorrow },
    })

    custFollowUps = await getCustomerFollowUps({ search: testSuffix })
    assert(custFollowUps[0].dueDateStatus === 'DUE_SOON', 'Customer categorized as DUE_SOON after promised date set')

    // Create a follow-up task
    const task1 = await db.task.create({
      data: {
        tenantId,
        title: `Call ${customer.name} regarding ₹100,000 payment`,
        dueDate: tomorrow,
        taskType: 'COLLECT_PAYMENT',
        priority: 'HIGH',
        status: 'PENDING',
        relatedContactId: testCustomerId,
        relatedSaleId: testSaleId1,
      },
    })
    testTaskId1 = task1.id

    custFollowUps = await getCustomerFollowUps({ search: testSuffix })
    assert(custFollowUps[0].activeTaskId === task1.id, 'Follow-up task correctly linked to customer follow-up')
    assert(Boolean(custFollowUps[0].activeTaskTitle?.includes('Call')), 'Customer follow-up displays linked active task title')

    console.log('\n--- TEST 2: CUSTOMER PARTIAL PAYMENT FLOW ---')
    // Record Payment 1: ₹40,000
    await db.salePayment.create({
      data: {
        tenantId,
        saleId: testSaleId1,
        amount: 40000,
        paymentDate: new Date(),
        paymentMethod: 'UPI',
        notes: 'First installment received',
      },
    })
    await db.sale.update({
      where: { id: testSaleId1 },
      data: {
        amountPaid: 40000,
        amountDue: 60000,
        paymentStatus: 'PARTIAL',
      },
    })

    custFollowUps = await getCustomerFollowUps({ search: testSuffix })
    assert(custFollowUps.length === 1, 'Customer follow-up remains active after partial payment')
    assert(custFollowUps[0].totalOutstanding === 60000, 'Remaining outstanding is correctly ₹60,000')
    assert(custFollowUps[0].lastPaymentAmount === 40000, 'Last payment amount correctly shows ₹40,000')
    assert(custFollowUps[0].lastPaymentMethod === 'UPI', 'Last payment method correctly shows UPI')

    // Record Payment 2: ₹60,000 (clearing full balance)
    await db.salePayment.create({
      data: {
        tenantId,
        saleId: testSaleId1,
        amount: 60000,
        paymentDate: new Date(),
        paymentMethod: 'BANK_TRANSFER',
        notes: 'Final installment cleared',
      },
    })
    await db.sale.update({
      where: { id: testSaleId1 },
      data: {
        amountPaid: 100000,
        amountDue: 0,
        paymentStatus: 'PAID',
      },
    })

    custFollowUps = await getCustomerFollowUps({ search: testSuffix })
    assert(custFollowUps.length === 0, 'Customer no longer appears in outstanding follow-ups after balance ₹0')

    console.log('\n--- TEST 3 & 4: SUPPLIER FOLLOW-UP & PARTIAL PAYMENT ---')
    // Create supplier with purchase
    const supplier = await db.contact.create({
      data: {
        tenantId,
        name: `Test Supplier Farmer ${testSuffix}`,
        phone: '9848099887',
        location: 'Kadiri Market',
        contactType: 'FARMER',
      },
    })
    testSupplierId = supplier.id

    const purchase1 = await db.purchase.create({
      data: {
        tenantId,
        purchaseNumber: `P-TEST-${Date.now()}`,
        supplierId: testSupplierId,
        purchaseDate: new Date(),
        totalWeightKg: 1000,
        equivalentBags: 23.25,
        ratePerBag: 4301.07,
        totalAmount: 100000,
        amountPaid: 0,
        amountDue: 100000,
        paymentStatus: 'UNPAID',
        storageLocationId: loc.id,
      },
    })
    testPurchaseId1 = purchase1.id

    // Initially no promised date
    let suppFollowUps = await getSupplierFollowUps({ search: testSuffix })
    assert(suppFollowUps.length === 1, 'TEST 3: Supplier appears in To Pay follow-ups')
    assert(suppFollowUps[0].totalOutstanding === 100000, 'Correct supplier outstanding ₹100,000 shown')
    assert(suppFollowUps[0].dueDateStatus === 'NO_DUE_DATE', 'TEST 6: Without promised date, supplier shows NO_DUE_DATE')

    // Set promised date to today (TEST 7: DUE TODAY)
    await db.contact.update({
      where: { id: testSupplierId },
      data: { promisedPaymentDate: now },
    })

    suppFollowUps = await getSupplierFollowUps({ search: testSuffix })
    assert(suppFollowUps[0].dueDateStatus === 'DUE_TODAY', 'TEST 7: Payment due today has status DUE_TODAY')

    // Set promised date to past (TEST 8: OVERDUE)
    await db.contact.update({
      where: { id: testSupplierId },
      data: { promisedPaymentDate: yesterday },
    })

    suppFollowUps = await getSupplierFollowUps({ search: testSuffix })
    assert(suppFollowUps[0].dueDateStatus === 'OVERDUE', 'TEST 8: Payment due in the past has status OVERDUE')

    // TEST 4: Partial Payment of ₹40,000
    await db.purchasePayment.create({
      data: {
        tenantId,
        purchaseId: testPurchaseId1,
        amount: 40000,
        paymentDate: new Date(),
        paymentMethod: 'CASH',
        notes: 'Advance cash payment',
      },
    })
    await db.purchase.update({
      where: { id: testPurchaseId1 },
      data: {
        amountPaid: 40000,
        amountDue: 60000,
        paymentStatus: 'PARTIAL',
      },
    })

    suppFollowUps = await getSupplierFollowUps({ search: testSuffix })
    assert(suppFollowUps.length === 1, 'TEST 4: Supplier follow-up remains active after partial payment')
    assert(suppFollowUps[0].totalOutstanding === 60000, 'Supplier remaining outstanding is ₹60,000')
    assert(suppFollowUps[0].lastPaymentAmount === 40000, 'Supplier last payment amount is ₹40,000')

    console.log('\n--- TEST 5: OUTSTANDING OPERATING EXPENSE FOLLOW-UP FLOW ---')
    // Create an unpaid expense of ₹50,000
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const expense1 = await (db as any).expense.create({
      data: {
        tenantId,
        description: `Transport Freight ${testSuffix}`,
        category: 'TRANSPORT',
        amount: 50000,
        amountPaid: 0,
        amountDue: 50000,
        paymentStatus: 'UNPAID',
        expenseDate: new Date(),
        dueDate: tomorrow,
      },
    })
    testExpenseId1 = expense1.id

    let expFollowUps = await getExpenseFollowUps({ search: testSuffix })
    assert(expFollowUps.length === 1, 'Expense appears in follow-ups')
    assert(expFollowUps[0].paymentStatus === 'UNPAID', 'Expense is UNPAID')
    assert(expFollowUps[0].amountOutstanding === 50000, 'Expense outstanding is ₹50,000')
    assert(expFollowUps[0].dueDateStatus === 'DUE_SOON', 'Expense with tomorrow due date is DUE_SOON')

    // Record ₹20,000 payment
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).expensePayment.create({
      data: {
        tenantId,
        expenseId: testExpenseId1,
        amount: 20000,
        paymentDate: new Date(),
        paymentMethod: 'BANK_TRANSFER',
        notes: 'Partial freight payment',
      },
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).expense.update({
      where: { id: testExpenseId1 },
      data: {
        amountPaid: 20000,
        amountDue: 30000,
        paymentStatus: 'PARTIAL',
      },
    })

    expFollowUps = await getExpenseFollowUps({ search: testSuffix })
    assert(expFollowUps.length === 1, 'Expense remains in follow-ups after partial payment')
    assert(expFollowUps[0].amountOutstanding === 30000, 'Expense outstanding is now ₹30,000')
    assert(expFollowUps[0].paymentStatus === 'PARTIAL', 'Expense status is PARTIAL')

    // Record remaining ₹30,000 payment
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).expensePayment.create({
      data: {
        tenantId,
        expenseId: testExpenseId1,
        amount: 30000,
        paymentDate: new Date(),
        paymentMethod: 'UPI',
        notes: 'Settled remaining freight',
      },
    })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).expense.update({
      where: { id: testExpenseId1 },
      data: {
        amountPaid: 50000,
        amountDue: 0,
        paymentStatus: 'PAID',
      },
    })

    expFollowUps = await getExpenseFollowUps({ search: testSuffix })
    assert(expFollowUps.length === 0, 'Expense cleared from outstanding follow-ups once PAID (₹0 due)')

    console.log('\n--- TEST 9: AGGREGATE SUMMARY CALCULATIONS ---')
    const summary = await getPaymentFollowUpSummary()
    assert(typeof summary.toReceive.totalOutstanding === 'number', 'Summary toReceive totalOutstanding is a valid number')
    assert(typeof summary.toPay.totalSupplierOutstanding === 'number', 'Summary toPay totalSupplierOutstanding is a valid number')
    assert(typeof summary.expenses.totalOutstanding === 'number', 'Summary expenses totalOutstanding is a valid number')
    assert(typeof summary.followUpTasks.totalPending === 'number', 'Summary followUpTasks totalPending is a valid number')
    console.log('Factual Summary Snapshot:', {
      toReceiveOutstanding: summary.toReceive.totalOutstanding,
      toReceiveOverdue: summary.toReceive.overdueCount,
      toPaySupplierOutstanding: summary.toPay.totalSupplierOutstanding,
      toPayOverdue: summary.toPay.overdueCount,
      expensesDue: summary.expenses.totalOutstanding,
      pendingTasks: summary.followUpTasks.totalPending,
    })

  } finally {
    // Clean up test records
    console.log('\n--- CLEANING UP TEST ARTIFACTS ---')
    if (testTaskId1) {
      await db.task.deleteMany({ where: { id: testTaskId1 } })
    }
    if (testSaleId1) {
      await db.salePayment.deleteMany({ where: { saleId: testSaleId1 } })
      await db.saleItem.deleteMany({ where: { saleId: testSaleId1 } })
      await db.sale.deleteMany({ where: { id: testSaleId1 } })
    }
    if (testCustomerId) {
      await db.contact.deleteMany({ where: { id: testCustomerId } })
    }
    if (testPurchaseId1) {
      await db.purchasePayment.deleteMany({ where: { purchaseId: testPurchaseId1 } })
      await db.purchase.deleteMany({ where: { id: testPurchaseId1 } })
    }
    if (testSupplierId) {
      await db.contact.deleteMany({ where: { id: testSupplierId } })
    }
    if (testExpenseId1) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db as any).expensePayment.deleteMany({ where: { expenseId: testExpenseId1 } })
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db as any).expense.deleteMany({ where: { id: testExpenseId1 } })
    }
    if (testLocationId) {
      await db.storageLocation.deleteMany({ where: { id: testLocationId } })
    }
    console.log('Cleanup completed safely.')
  }

  console.log('\n=================================================================')
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`)
  console.log('=================================================================')

  if (failed > 0) {
    process.exit(1)
  }
}

runTests()
  .catch((err) => {
    console.error('Test execution failed with error:', err)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
