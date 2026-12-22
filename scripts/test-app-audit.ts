/* eslint-disable */
import { db } from '../lib/db'
import { getSales, getCustomerReceivablesSummary } from '../modules/sales/queries'
import { getPurchases, getSupplierBalances } from '../modules/procurement/queries'
import { getPurchaseProfitabilityReport } from '../modules/procurement/profitability'
import {
  getStockSummary,
  getAvailableRawStock,
  getStockMovements,
  getStockAdjustments,
  getInventoryValuation,
} from '../modules/inventory/queries'
import { getExpenses, getPayablesSummary, getExpenseSummary } from '../modules/finance/queries'
import {
  getProfitReport,
  getSalesReport,
  getPurchasesReport,
  getStockReport,
  getProcessingReport,
  getExpensesReport,
} from '../modules/reporting/queries'
import {
  getTasks,
  getTaskCounts,
  getDashboardOperations,
  getRecentActivity,
} from '../modules/tasks/queries'
import { getWorkers, getWorkforceSummary } from '../modules/workforce/queries'
import { getContacts } from '../modules/contacts/queries'
import { getReferenceBagWeights } from '../modules/settings/queries'
import { assertSafeTestDatabase } from './_test-db-guard'

async function runSystemAudit() {
  assertSafeTestDatabase('test-app-audit')
  console.log('========================================')
  console.log('COMPREHENSIVE GROUNDNUT SAAS AUDIT')
  console.log('========================================\n')

  let errorsFound: string[] = []
  let warningsFound: string[] = []

  // 1. QUERY SUITE AUDIT
  console.log('--- 1. Testing Core Module Queries ---')
  try {
    const bagWeights = await getReferenceBagWeights()
    console.log(`✓ Reference Bag Weights: Raw = ${bagWeights.rawBagWeightKg} kg, Processed = ${bagWeights.processedBagWeightKg} kg`)
    if (bagWeights.rawBagWeightKg <= 0 || bagWeights.processedBagWeightKg <= 0) {
      errorsFound.push('Reference bag weights must be positive numbers.')
    }
  } catch (err: any) {
    errorsFound.push(`getReferenceBagWeights failed: ${err.message}`)
  }

  try {
    const contacts = await getContacts()
    console.log(`✓ Contacts query returned ${contacts.length} records.`)
  } catch (err: any) {
    errorsFound.push(`getContacts failed: ${err.message}`)
  }

  try {
    const purchases = await getPurchases({ limit: 5 })
    console.log(`✓ Purchases query returned ${purchases.length} records.`)
  } catch (err: any) {
    errorsFound.push(`getPurchases failed: ${err.message}`)
  }

  try {
    const supplierBalances = await getSupplierBalances()
    console.log(`✓ Supplier Balances query returned ${supplierBalances.length} suppliers.`)
  } catch (err: any) {
    errorsFound.push(`getSupplierBalances failed: ${err.message}`)
  }

  try {
    const sales = await getSales()
    console.log(`✓ Sales query returned ${sales.length} records.`)
    for (const s of sales) {
      if (isNaN(s.totalAmount) || isNaN(s.amountPaid) || isNaN(s.amountDue)) {
        errorsFound.push(`Sale ${s.saleNumber} has NaN financial values!`)
      }
    }
  } catch (err: any) {
    errorsFound.push(`getSales failed: ${err.message}`)
  }

  try {
    const receivables = await getCustomerReceivablesSummary()
    console.log(`✓ Customer Receivables: Total Receivable = ₹${receivables.totalReceivable}, Active Debtors = ${receivables.activeDebtorsCount}`)
    if (isNaN(receivables.totalReceivable)) {
      errorsFound.push('Customer receivables summary returned NaN for totalReceivable!')
    }
  } catch (err: any) {
    errorsFound.push(`getCustomerReceivablesSummary failed: ${err.message}`)
  }

  try {
    const stockSummary = await getStockSummary()
    console.log(`✓ Stock Summary: Raw = ${stockSummary.totalRawKg} kg (${stockSummary.totalRawBags} b), Processed = ${stockSummary.totalProcessedKg} kg (${stockSummary.totalProcessedBags} b)`)
    if (stockSummary.totalRawKg < 0 || stockSummary.totalProcessedKg < 0) {
      errorsFound.push('Negative stock detected in database!')
    }
  } catch (err: any) {
    errorsFound.push(`getStockSummary failed: ${err.message}`)
  }

  try {
    const valuation = await getInventoryValuation()
    console.log(`✓ Inventory Valuation: Range = ₹${valuation.totalMinValuation} – ₹${valuation.totalMaxValuation}, Valued Bags = ${valuation.valuedBags}, Unvalued Lots = ${valuation.unvaluedLotsCount}`)
    if (isNaN(valuation.totalMinValuation) || isNaN(valuation.totalMaxValuation)) {
      errorsFound.push('Inventory valuation returned NaN values!')
    }
  } catch (err: any) {
    errorsFound.push(`getInventoryValuation failed: ${err.message}`)
  }

  try {
    const payables = await getPayablesSummary()
    console.log(`✓ Payables Summary: Total = ₹${payables.totalPayablesDue} (Suppliers: ₹${payables.totalSupplierDue}, Mills: ₹${payables.totalMillDue}, Expenses: ₹${payables.totalExpensesDue})`)
    if (isNaN(payables.totalPayablesDue)) {
      errorsFound.push('Payables summary returned NaN for totalPayablesDue!')
    }
  } catch (err: any) {
    errorsFound.push(`getPayablesSummary failed: ${err.message}`)
  }

  try {
    const profitReport = await getProfitReport({ period: 'ALL_TIME' })
    console.log(`✓ Profit Report: Revenue = ₹${profitReport.sales.totalRevenue}, COGS = ₹${profitReport.procurement.totalCost}, Net Operational Profit = ₹${profitReport.margins.netOperationalMargin}`)
  } catch (err: any) {
    errorsFound.push(`getProfitReport failed: ${err.message}`)
  }

  try {
    const purchaseProfitReport = await getPurchaseProfitabilityReport()
    console.log(`✓ Purchase Profitability Report returned ${purchaseProfitReport.results.length} evaluated lots.`)
  } catch (err: any) {
    errorsFound.push(`getPurchaseProfitabilityReport failed: ${err.message}`)
  }

  try {
    const stockReport = await getStockReport()
    console.log(`✓ Stock Report: Combined = ${stockReport.totals.totalCombinedKg} kg, Active Lots = ${stockReport.totals.totalActiveLots}, Est. Min Val = ₹${stockReport.totals.totalMinValuation}`)
  } catch (err: any) {
    errorsFound.push(`getStockReport failed: ${err.message}`)
  }

  try {
    const tasks = await getTasks({ limit: 10 })
    const taskCounts = await getTaskCounts()
    const ops = await getDashboardOperations()
    console.log(`✓ Tasks & Operations: Total Tasks = ${taskCounts.total}, Overdue = ${taskCounts.overdue}, Processing Today = ${ops.processingToday.length}`)
  } catch (err: any) {
    errorsFound.push(`Tasks/Operations queries failed: ${err.message}`)
  }

  try {
    const workers = await getWorkers()
    const workforceSummary = await getWorkforceSummary()
    console.log(`✓ Workforce: Total Workers = ${workers.length}, Paid This Month = ₹${workforceSummary.totalPaidThisMonth}`)
  } catch (err: any) {
    errorsFound.push(`Workforce queries failed: ${err.message}`)
  }

  // 2. CHECK SPECIFIC BUSINESS INTEGRITY CONDITIONS
  console.log('\n--- 2. Checking Business Data Integrity ---')

  // Check 2.1: Any negative stock rows?
  const negativeStocks = await db.stock.findMany({
    where: { quantityKg: { lt: 0 } },
  })
  if (negativeStocks.length > 0) {
    errorsFound.push(`Found ${negativeStocks.length} negative stock rows in DB!`)
  } else {
    console.log('✓ Zero negative stock lots verified.')
  }

  // Check 2.2: Rented or External mills with husk stock?
  const invalidHuskStocks = await db.stock.findMany({
    where: {
      status: 'HUSK',
      sourceProcessingOutput: {
        processing: {
          millType: { in: ['MONTHLY_RENTED_MILL', 'EXTERNAL_MILL'] },
        },
      },
    },
    include: {
      sourceProcessingOutput: {
        include: { processing: true },
      },
    },
  })
  if (invalidHuskStocks.length > 0) {
    errorsFound.push(`Violation of Confirmed Business Rule: Found ${invalidHuskStocks.length} husk stock records originating from rented or external mills!`)
  } else {
    console.log('✓ Strict mill husk ownership rule verified: No husk stock exists from rented or external mills.')
  }

  // Check 2.3: Inactive users with tokenVersion
  const users = await db.user.findMany()
  console.log(`✓ Found ${users.length} user account(s). Admin count: ${users.filter(u => u.role === 'ADMIN').length}, Data Entry count: ${users.filter(u => u.role === 'DATA_ENTRY').length}.`)
  for (const u of users) {
    if (u.tokenVersion === undefined || u.tokenVersion === null) {
      warningsFound.push(`User ${u.email} missing tokenVersion for secure session revocation.`)
    }
  }

  // Check 2.4: Referential integrity check
  const purchasePayments = await db.purchasePayment.findMany({ select: { id: true, purchaseId: true } })
  const purchaseIds = new Set((await db.purchase.findMany({ select: { id: true } })).map(p => p.id))
  const invalidPurchasePayments = purchasePayments.filter(p => !purchaseIds.has(p.purchaseId))
  if (invalidPurchasePayments.length > 0) {
    errorsFound.push(`Found ${invalidPurchasePayments.length} purchase payments with non-existent purchase IDs!`)
  } else {
    console.log('✓ Purchase payments referential integrity verified.')
  }

  const salePayments = await db.salePayment.findMany({ select: { id: true, saleId: true } })
  const saleIds = new Set((await db.sale.findMany({ select: { id: true } })).map(s => s.id))
  const invalidSalePayments = salePayments.filter(p => !saleIds.has(p.saleId))
  if (invalidSalePayments.length > 0) {
    errorsFound.push(`Found ${invalidSalePayments.length} sale payments with non-existent sale IDs!`)
  } else {
    console.log('✓ Sale payments referential integrity verified.')
  }

  console.log('\n========================================')
  console.log('AUDIT SUMMARY')
  console.log('========================================')
  console.log(`Errors Found: ${errorsFound.length}`)
  console.log(`Warnings / Observations Found: ${warningsFound.length}`)

  if (errorsFound.length > 0) {
    console.log('\nErrors List:')
    errorsFound.forEach((e, idx) => console.log(`  ${idx + 1}. ${e}`))
  }
  if (warningsFound.length > 0) {
    console.log('\nWarnings List:')
    warningsFound.forEach((w, idx) => console.log(`  ${idx + 1}. ${w}`))
  }
}

runSystemAudit()
  .catch((err) => {
    console.error('Fatal audit failure:', err)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
