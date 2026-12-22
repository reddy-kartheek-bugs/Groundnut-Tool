import { db } from '../lib/db'
import {
  calculateKernelPercentage,
} from '../modules/procurement/rules'
import {
  getFarmerProcurementProfile,
  getVillagesProcurementSummary,
  getVillageProcurementDetail,
  getProcurementTripById,
  getFarmersProcurementDirectory,
} from '../modules/procurement/queries'
import { assertSafeTestDatabase } from './_test-db-guard'

async function runTests() {
  assertSafeTestDatabase('test-procurement-intelligence')
  console.log('--- STARTING PROCUREMENT INTELLIGENCE VERIFICATION TESTS ---')

  let passed = 0
  let failed = 0

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`)
      passed++
    } else {
      console.error(`❌ FAIL: ${testName}`)
      failed++
    }
  }

  // TEST 1: 100g Pod sample calculation function
  const sample1 = calculateKernelPercentage(100, 72)
  assert(sample1 === 72, 'calculateKernelPercentage(100, 72) === 72')

  const sample2 = calculateKernelPercentage(120, 84)
  assert(sample2 === 70, 'calculateKernelPercentage(120, 84) === 70')

  const sample3 = calculateKernelPercentage(0, 0)
  assert(sample3 === null, 'calculateKernelPercentage(0, 0) === null')

  const sampleInvalid = calculateKernelPercentage(100, 105)
  assert(sampleInvalid === null, 'calculateKernelPercentage(100, 105) > 100 returns null')

  // Setup non-destructive test entities
  const testSuffix = `_test_${Date.now()}`
  let testContactId = ''
  let testTripId = ''
  let testPurchaseId1 = ''
  let testPurchaseId2 = ''
  let testExpenseId = ''

  try {
    const tenant = await db.tenant.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!tenant) throw new Error('No tenant found in test DB')
    const tenantId = tenant.id

    // Create test farmer contact
    const testFarmer = await db.contact.create({
      data: {
        tenantId,
        name: `Farmer Sreenivasulu ${testSuffix}`,
        phone: '9848011223',
        location: 'Kadiri',
        contactType: 'FARMER',
        notes: 'Test groundnut farmer for intelligence verification',
      },
    })
    testContactId = testFarmer.id

    // Get a storage location
    const godown = await db.storageLocation.findFirst({ where: { tenantId } })
    if (!godown) throw new Error('No storage location found in DB')

    // Create a procurement trip
    const testTrip = await db.procurementTrip.create({
      data: {
        tenantId,
        tripNumber: `TRIP-TEST-${Date.now().toString().slice(-4)}`,
        tripDate: new Date(),
        village: `Kadiri Mandi ${testSuffix}`,
        vehicle: 'AP02 Z 9999',
        driver: 'Ramu Driver',
        status: 'COMPLETED',
        notes: 'Verification trip',
      },
    })
    testTripId = testTrip.id
    assert(!!testTrip.id, 'TEST 7: Procurement trip creation works')

    // Create Purchase 1: with 100g sample test (100g sample, 71.5g kernel = 71.5%), linked to trip & village
    const p1 = await db.purchase.create({
      data: {
        tenantId,
        purchaseNumber: `PUR-TEST-1-${Date.now().toString().slice(-4)}`,
        purchaseDate: new Date(),
        supplierId: testFarmer.id,
        stockState: 'RAW',
        sourceType: 'DIRECT_FARMER',
        variety: 'Kadiri-6',
        quality: 'Super',
        village: `Kadiri Mandi ${testSuffix}`,
        totalWeightKg: 4300, // 4,300 kg
        referenceBagWeightKg: 43,
        equivalentBags: 100, // 100 bags
        ratePerBag: 2500, // ₹2,500/bag
        totalAmount: 250000, // ₹2,50,000
        amountPaid: 200000,
        amountDue: 50000,
        paymentStatus: 'PARTIAL',
        sampleTested: true,
        sampleWeightGrams: 100,
        kernelWeightGrams: 71.5,
        kernelPercentage: 71.5,
        procurementTripId: testTrip.id,
      },
    })
    testPurchaseId1 = p1.id

    // Create Purchase 2: WITHOUT sample testing (explicitly sampleTested = false, null grams), unassigned village
    const p2 = await db.purchase.create({
      data: {
        tenantId,
        purchaseNumber: `PUR-TEST-2-${Date.now().toString().slice(-4)}`,
        purchaseDate: new Date(),
        supplierId: testFarmer.id,
        stockState: 'RAW',
        sourceType: 'DIRECT_FARMER',
        variety: 'TMV-2',
        quality: 'Good',
        village: null, // explicit null village
        totalWeightKg: 2150, // 2,150 kg
        referenceBagWeightKg: 43,
        equivalentBags: 50, // 50 bags
        ratePerBag: 2400, // ₹2,400/bag
        totalAmount: 120000, // ₹1,20,000
        amountPaid: 120000,
        amountDue: 0,
        paymentStatus: 'PAID',
        sampleTested: false,
        sampleWeightGrams: null,
        kernelWeightGrams: null,
        kernelPercentage: null,
        procurementTripId: testTrip.id,
      },
    })
    testPurchaseId2 = p2.id
    assert(p1.procurementTripId === testTrip.id && p2.procurementTripId === testTrip.id, 'TEST 8: Linking purchases to trip works')

    // Create a trip expense (Transport: ₹6,000)
    const exp = await db.expense.create({
      data: {
        tenantId,
        expenseDate: new Date(),
        category: 'TRANSPORT',
        description: 'Lorry transport hire from Kadiri Mandi',
        amount: 6000,
        amountPaid: 6000,
        amountDue: 0,
        paymentStatus: 'PAID',
        paymentMethod: 'CASH',
        procurementTripId: testTrip.id,
      },
    })
    testExpenseId = exp.id

    // TEST 1: Farmer procurement profile calculation
    const farmerProfile = await getFarmerProcurementProfile(testFarmer.id)
    assert(farmerProfile !== null, 'Farmer profile exists')
    if (farmerProfile) {
      assert(farmerProfile.totalPurchases === 2, `Total purchases count === 2 (got ${farmerProfile.totalPurchases})`)
      assert(farmerProfile.totalWeightKg === 6450, `Total weight KG === 6450 (got ${farmerProfile.totalWeightKg})`)
      assert(farmerProfile.totalEquivalentBags === 150, `Total bags === 150 (got ${farmerProfile.totalEquivalentBags})`)
      assert(farmerProfile.totalAmount === 370000, `Total amount === 370000 (got ${farmerProfile.totalAmount})`)
      assert(farmerProfile.amountDue === 50000, `Amount due === 50000 (got ${farmerProfile.amountDue})`)

      // TEST 2: Average sample percentage calculates correctly where sample exists
      assert(farmerProfile.sampleTestedCount === 1, 'sampleTestedCount === 1')
      assert(farmerProfile.avgKernelPercentage === 71.5, `avgKernelPercentage === 71.5 (got ${farmerProfile.avgKernelPercentage})`)
    }

    // TEST 3: Purchase without sample data shows null / false in query
    const purchaseWithoutSample = farmerProfile?.purchases.find((p) => p.id === testPurchaseId2)
    assert(
      purchaseWithoutSample?.sampleTested === false && purchaseWithoutSample?.kernelPercentage === null,
      'TEST 3: Purchase without sample data correctly identifies sampleTested === false & kernelPercentage === null'
    )

    // TEST 4: Village summary calculation
    const villageSummaries = await getVillagesProcurementSummary({ search: `Kadiri Mandi ${testSuffix}` })
    const targetVillage = villageSummaries.find((v) => v.village === `Kadiri Mandi ${testSuffix}`)
    assert(targetVillage !== undefined, 'Target village found in summaries')
    if (targetVillage) {
      assert(targetVillage.totalWeightKg === 4300, `Village totalWeightKg === 4300 (got ${targetVillage.totalWeightKg})`)
      assert(targetVillage.totalEquivalentBags === 100, `Village totalEquivalentBags === 100 (got ${targetVillage.totalEquivalentBags})`)
      assert(targetVillage.totalAmount === 250000, `Village totalAmount === 250000 (got ${targetVillage.totalAmount})`)
      assert(targetVillage.avgRatePerBag === 2500, `Village avgRatePerBag === 2500 (got ${targetVillage.avgRatePerBag})`)
      assert(targetVillage.uniqueFarmersCount === 1, `Village uniqueFarmersCount === 1 (got ${targetVillage.uniqueFarmersCount})`)
      assert(targetVillage.avgKernelPercentage === 71.5, `Village avgKernelPercentage === 71.5 (got ${targetVillage.avgKernelPercentage})`)
    }

    // TEST 5: Purchases without village aggregate under fallback/unknown
    const villageDetail = await getVillageProcurementDetail(`Kadiri Mandi ${testSuffix}`)
    assert(villageDetail?.purchases.length === 1, 'Village detail contains matching purchase')

    // TEST 6: Village search works
    const searchResults = await getVillagesProcurementSummary({ search: testSuffix })
    assert(searchResults.length >= 1, 'TEST 6: Village search works properly')

    // TEST 9 & 10 & 11: Trip total volume, groundnut procurement spend, operating expenses, and all-in trip cost
    const tripDetail = await getProcurementTripById(testTrip.id)
    assert(tripDetail !== null, 'Trip detail retrieved')
    if (tripDetail) {
      assert(tripDetail.totalWeightKg === 6450, `TEST 9a: Trip volume === 6450 kg (got ${tripDetail.totalWeightKg})`)
      assert(tripDetail.totalEquivalentBags === 150, `TEST 9b: Trip bags === 150 (got ${tripDetail.totalEquivalentBags})`)
      assert(tripDetail.totalPurchaseAmount === 370000, `TEST 9c: Trip purchase cost === 370000 (got ${tripDetail.totalPurchaseAmount})`)
      assert(tripDetail.transportExpense === 6000, `TEST 10: Trip transport expense === 6000 (got ${tripDetail.transportExpense})`)
      assert(tripDetail.totalOperatingExpenses === 6000, 'Trip totalOperatingExpenses === 6000')

      // TEST 11: Total trip cost = purchase cost + transport/operating expenses
      const expectedTotalCost = tripDetail.totalPurchaseAmount + tripDetail.totalOperatingExpenses
      assert(
        tripDetail.totalTripCost === expectedTotalCost && tripDetail.totalTripCost === 376000,
        `TEST 11: Total trip cost === purchase cost + operating expenses (376000 === ${tripDetail.totalTripCost})`
      )
    }

    // Farmers directory query test
    const directory = await getFarmersProcurementDirectory({ search: testFarmer.name })
    assert(directory.length === 1, 'Farmer found in procurement directory')
    if (directory.length === 1) {
      assert(directory[0].totalWeightKg === 6450, 'Directory farmer totalWeightKg === 6450')
      assert(directory[0].avgKernelPercentage === 71.5, 'Directory farmer avgKernelPercentage === 71.5')
    }

  } finally {
    // Non-destructive cleanup of test records only
    console.log('Cleaning up test records...')
    if (testExpenseId) await db.expense.delete({ where: { id: testExpenseId } }).catch(() => {})
    if (testPurchaseId1) await db.purchase.delete({ where: { id: testPurchaseId1 } }).catch(() => {})
    if (testPurchaseId2) await db.purchase.delete({ where: { id: testPurchaseId2 } }).catch(() => {})
    if (testTripId) await db.procurementTrip.delete({ where: { id: testTripId } }).catch(() => {})
    if (testContactId) await db.contact.delete({ where: { id: testContactId } }).catch(() => {})
    console.log('Test cleanup complete.')
  }

  console.log(`\nTEST RESULTS: ${passed} passed, ${failed} failed.`)
  if (failed > 0) {
    process.exit(1)
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err)
  process.exit(1)
})
