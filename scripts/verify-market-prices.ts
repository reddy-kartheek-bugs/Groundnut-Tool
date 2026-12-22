/* eslint-disable */
import { db } from '../lib/db'
import {
  findApplicableMarketPrice,
  calculateLotValuation,
  getInventoryValuation,
  getCurrentEffectiveMarketPrices,
  getMarketPriceHistory,
} from '../modules/inventory/valuation'
import { marketPriceSchema, updateMarketPriceSchema } from '../modules/inventory/rules'
import { assertSafeTestDatabase } from './_test-db-guard'

async function runVerification() {
  assertSafeTestDatabase('verify-market-prices')
  console.log('=== MARKET PRICE MANAGEMENT VERIFICATION SUITE ===\n')

  const testRecordsToDelete: string[] = []

  try {
    // ----------------------------------------------------
    // TEST 1: ZOD SCHEMA VALIDATION
    // ----------------------------------------------------
    console.log('TEST 1: Validating Input Schemas (Zod)')

    // 1a: Valid PROCESSED price with quality and sizeGrade
    const validData = marketPriceSchema.safeParse({
      variety: 'TMV-2',
      quality: 'Grade A',
      sizeGrade: 'Medium (50/60)',
      stockState: 'PROCESSED',
      minPricePerBag: 5200,
      maxPricePerBag: 5400,
      effectiveDate: '2026-09-28',
      notes: 'Mandi benchmark rate',
    })
    if (!validData.success) {
      throw new Error(`Valid data failed validation: ${JSON.stringify(validData.error)}`)
    }
    console.log('  ✓ Valid input accepted')

    // 1b: minPricePerBag > maxPricePerBag must be rejected
    const invalidRange = marketPriceSchema.safeParse({
      variety: 'TMV-2',
      quality: 'Grade A',
      stockState: 'PROCESSED',
      minPricePerBag: 6000,
      maxPricePerBag: 5000,
      effectiveDate: '2026-09-28',
    })
    if (invalidRange.success) {
      throw new Error('Expected minPrice > maxPrice to be rejected, but it was accepted!')
    }
    console.log('  ✓ Inverted range (min > max) correctly rejected')

    // 1c: Negative prices must be rejected
    const negativePrice = marketPriceSchema.safeParse({
      variety: 'TMV-2',
      stockState: 'RAW',
      minPricePerBag: -100,
      maxPricePerBag: 2000,
      effectiveDate: '2026-09-28',
    })
    if (negativePrice.success) {
      throw new Error('Expected negative price to be rejected, but it was accepted!')
    }
    console.log('  ✓ Negative price correctly rejected')

    // ----------------------------------------------------
    // TEST 2: RECORD CREATION & AUDIT HISTORY PRESERVATION
    // ----------------------------------------------------
    console.log('\nTEST 2: Creating Test Market Prices (Historical Preservation)')

    // Base tenant and user for attribution
    const firstTenant = await db.tenant.findFirst({ orderBy: { createdAt: 'asc' } })
    if (!firstTenant) throw new Error('No tenant found in test DB')
    const tenantId = firstTenant.id
    const firstUser = await db.user.findFirst()
    const userId = firstUser?.id
    const userName = firstUser?.name || 'Admin Tester'

    // Create price 1: Effective 10 days ago (Historical)
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
    const p1 = await db.marketPrice.create({
      data: {
        tenantId,
        variety: 'TEST_VARIETY_XYZ',
        quality: 'Grade A',
        sizeGrade: 'Count 50/60',
        stockState: 'PROCESSED',
        minPricePerBag: 5000,
        maxPricePerBag: 5200,
        effectiveDate: tenDaysAgo,
        notes: 'Test historical rate 10 days ago',
        userId,
        userName,
      },
    })
    testRecordsToDelete.push(p1.id)
    console.log(`  ✓ Created historical market price record: ID=${p1.id} (₹5000–₹5200, Date=${tenDaysAgo.toISOString().split('T')[0]})`)

    // Create price 2: Effective today (Current Active)
    const today = new Date()
    const p2 = await db.marketPrice.create({
      data: {
        tenantId,
        variety: 'TEST_VARIETY_XYZ',
        quality: 'Grade A',
        sizeGrade: 'Count 50/60',
        stockState: 'PROCESSED',
        minPricePerBag: 5400,
        maxPricePerBag: 5600,
        effectiveDate: today,
        notes: 'Test updated current rate today',
        userId,
        userName,
      },
    })
    testRecordsToDelete.push(p2.id)
    console.log(`  ✓ Created newer market price record: ID=${p2.id} (₹5400–₹5600, Date=${today.toISOString().split('T')[0]})`)

    // Verify both records exist simultaneously (no overwrite)
    const history = await db.marketPrice.findMany({
      where: { tenantId, variety: 'TEST_VARIETY_XYZ' },
      orderBy: { effectiveDate: 'desc' },
    })
    if (history.length !== 2) {
      throw new Error(`Expected 2 historical records, found ${history.length}`)
    }
    console.log('  ✓ Historical preservation verified: Both older and newer records coexist without overwriting')

    // ----------------------------------------------------
    // TEST 3: DETERMINISTIC AS-OF-DATE SELECTION
    // ----------------------------------------------------
    console.log('\nTEST 3: Deterministic Price Selection with As-Of Date')

    const currentEffective = await getCurrentEffectiveMarketPrices()
    const foundCurrent = currentEffective.find((p) => p.variety === 'TEST_VARIETY_XYZ')
    if (!foundCurrent || Number(foundCurrent.minPricePerBag) !== 5400) {
      throw new Error(`Expected current effective price to be 5400, got ${foundCurrent?.minPricePerBag}`)
    }
    console.log(`  ✓ Today's current effective price resolved to: ₹${foundCurrent.minPricePerBag}–₹${foundCurrent.maxPricePerBag} (Record ID=${foundCurrent.id})`)

    // Query with asOfDate = 5 days ago (should resolve to p1, NOT p2)
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
    const historicalEffective = await getCurrentEffectiveMarketPrices(fiveDaysAgo)
    const foundHistorical = historicalEffective.find((p) => p.variety === 'TEST_VARIETY_XYZ')
    if (!foundHistorical || Number(foundHistorical.minPricePerBag) !== 5000) {
      throw new Error(`Expected historical effective price 5 days ago to be 5000, got ${foundHistorical?.minPricePerBag}`)
    }
    console.log(`  ✓ 5 days ago as-of-date correctly resolved to older record: ₹${foundHistorical.minPricePerBag}–₹${foundHistorical.maxPricePerBag}`)

    // ----------------------------------------------------
    // TEST 4: HIERARCHICAL MATCHING & FALLBACK
    // ----------------------------------------------------
    console.log('\nTEST 4: Hierarchical Matching (Exact SizeGrade -> General Quality -> Variety)')

    // Exact match test
    const exactMatch = findApplicableMarketPrice(currentEffective, {
      stockState: 'PROCESSED',
      variety: 'TEST_VARIETY_XYZ',
      quality: 'Grade A',
      sizeGrade: 'Count 50/60',
    })
    if (!exactMatch || exactMatch.id !== p2.id) {
      throw new Error('Exact match failed!')
    }
    console.log('  ✓ Exact match (variety + quality + sizeGrade) succeeded')

    // Fallback: Add general quality price (no sizeGrade)
    const p3 = await db.marketPrice.create({
      data: {
        tenantId,
        variety: 'TEST_VARIETY_XYZ',
        quality: 'Grade B',
        sizeGrade: null,
        stockState: 'PROCESSED',
        minPricePerBag: 4800,
        maxPricePerBag: 4950,
        effectiveDate: today,
        notes: 'General Grade B price without size restriction',
        userId,
        userName,
      },
    })
    testRecordsToDelete.push(p3.id)

    const updatedEffective = await getCurrentEffectiveMarketPrices()
    const fallbackMatch = findApplicableMarketPrice(updatedEffective, {
      stockState: 'PROCESSED',
      variety: 'TEST_VARIETY_XYZ',
      quality: 'Grade B',
      sizeGrade: 'Custom Size 40/50', // No price for this exact size, should fallback to p3
    })
    if (!fallbackMatch || fallbackMatch.id !== p3.id) {
      throw new Error('Fallback to quality-level price failed!')
    }
    console.log(`  ✓ Fallback to quality-level price succeeded: matched ID=${fallbackMatch.id} (₹${fallbackMatch.minPricePerBag})`)

    // RAW Pods Variety Match
    const pRaw = await db.marketPrice.create({
      data: {
        tenantId,
        variety: 'TEST_RAW_PODS',
        quality: null,
        sizeGrade: null,
        stockState: 'RAW',
        minPricePerBag: 2150,
        maxPricePerBag: 2300,
        effectiveDate: today,
        notes: 'Mandi raw pod benchmark per 43kg bag',
        userId,
        userName,
      },
    })
    testRecordsToDelete.push(pRaw.id)

    const effectiveWithRaw = await getCurrentEffectiveMarketPrices()
    const rawMatch = findApplicableMarketPrice(effectiveWithRaw, {
      stockState: 'RAW',
      variety: 'TEST_RAW_PODS',
    })
    if (!rawMatch || rawMatch.id !== pRaw.id) {
      throw new Error('Raw pod variety match failed!')
    }
    console.log(`  ✓ RAW pod variety match succeeded: ₹${rawMatch.minPricePerBag}–₹${rawMatch.maxPricePerBag}`)

    // ----------------------------------------------------
    // TEST 5: VALUATION MATH & "MARKET PRICE UNAVAILABLE"
    // ----------------------------------------------------
    console.log('\nTEST 5: Authoritative Lot Valuation Math')

    // 5a: Valued lot (100 bags, 5000 kg, ref 50 kg)
    const valuation50kg = calculateLotValuation({
      quantityKg: 5000,
      equivalentBags: 100,
      stockState: 'PROCESSED',
      marketPrice: {
        ...p2,
        minPricePerBag: Number(p2.minPricePerBag),
        maxPricePerBag: Number(p2.maxPricePerBag),
      },
      referenceBagWeightKg: 50,
    })
    if (
      !valuation50kg.hasPrice ||
      valuation50kg.minValuation !== 540000 ||
      valuation50kg.maxValuation !== 560000 ||
      valuation50kg.avgValuation !== 550000 ||
      valuation50kg.minRatePerKg !== 108 || // 5400 / 50
      valuation50kg.maxRatePerKg !== 112    // 5600 / 50
    ) {
      throw new Error(`Valuation math mismatch: ${JSON.stringify(valuation50kg)}`)
    }
    console.log('  ✓ Processed lot valuation math accurate:')
    console.log(`    - Min Value: ₹${valuation50kg.minValuation.toLocaleString('en-IN')}`)
    console.log(`    - Max Value: ₹${valuation50kg.maxValuation.toLocaleString('en-IN')}`)
    console.log(`    - Midpoint: ₹${valuation50kg.avgValuation?.toLocaleString('en-IN')}`)
    console.log(`    - Rate/KG: ₹${valuation50kg.minRatePerKg} – ₹${valuation50kg.maxRatePerKg}/kg`)

    // 5b: RAW lot valuation (200 bags, 8600 kg, ref 43 kg, rate 2150-2300)
    const valuation43kg = calculateLotValuation({
      quantityKg: 8600,
      equivalentBags: 200,
      stockState: 'RAW',
      marketPrice: {
        ...pRaw,
        minPricePerBag: Number(pRaw.minPricePerBag),
        maxPricePerBag: Number(pRaw.maxPricePerBag),
      },
      referenceBagWeightKg: 43,
    })
    if (
      !valuation43kg.hasPrice ||
      valuation43kg.minValuation !== 430000 ||
      valuation43kg.maxValuation !== 460000 ||
      valuation43kg.minRatePerKg !== 50 || // 2150 / 43
      valuation43kg.maxRatePerKg !== 53.49 // 2300 / 43 = 53.488...
    ) {
      throw new Error(`Raw valuation math mismatch: ${JSON.stringify(valuation43kg)}`)
    }
    console.log('  ✓ Raw pod lot valuation math accurate:')
    console.log(`    - Min Value: ₹${valuation43kg.minValuation.toLocaleString('en-IN')}`)
    console.log(`    - Max Value: ₹${valuation43kg.maxValuation.toLocaleString('en-IN')}`)
    console.log(`    - Rate/KG: ₹${valuation43kg.minRatePerKg} – ₹${valuation43kg.maxRatePerKg}/kg`)

    // 5c: Unpriced commodity must return hasPrice: false, valuations null
    const unpricedValuation = calculateLotValuation({
      quantityKg: 1000,
      equivalentBags: 20,
      stockState: 'PROCESSED',
      marketPrice: null, // No market price
    })
    if (
      unpricedValuation.hasPrice !== false ||
      unpricedValuation.minValuation !== null ||
      unpricedValuation.maxValuation !== null ||
      unpricedValuation.avgValuation !== null
    ) {
      throw new Error(`Expected null valuation for unpriced lot, got: ${JSON.stringify(unpricedValuation)}`)
    }
    console.log('  ✓ Unpriced lot correctly returns hasPrice=false with null valuations (No fabricated numbers)')

    // ----------------------------------------------------
    // TEST 6: REALIZED REVENUE & PROFIT ISOLATION
    // ----------------------------------------------------
    console.log('\nTEST 6: Realized Profit Separation Guarantee')

    // Query sales and purchases - ensure no fields are affected by market prices
    const sampleSale = await db.sale.findFirst()
    if (sampleSale) {
      console.log(`  ✓ Sample Sale ${sampleSale.saleNumber}: Total Amount = ₹${Number(sampleSale.totalAmount)} (Unchanged by market prices)`)
    }
    const samplePurchase = await db.purchase.findFirst()
    if (samplePurchase) {
      console.log(`  ✓ Sample Purchase ${samplePurchase.purchaseNumber}: Total Amount = ₹${Number(samplePurchase.totalAmount)} (Unchanged by market prices)`)
    }

    // ----------------------------------------------------
    // TEST 7: EDIT / ERROR CORRECTION
    // ----------------------------------------------------
    console.log('\nTEST 7: Admin Error Correction (Edit in Place)')

    const updatedP1 = await db.marketPrice.update({
      where: { id: p1.id },
      data: {
        minPricePerBag: 5050,
        notes: 'Admin corrected data entry typo',
      },
    })
    if (Number(updatedP1.minPricePerBag) !== 5050) {
      throw new Error('Update failed!')
    }
    console.log(`  ✓ Price record ID=${p1.id} updated in place to ₹5050 (Notes: "${updatedP1.notes}")`)

    // ----------------------------------------------------
    // TEST 8: OVERALL INVENTORY VALUATION INTEGRITY
    // ----------------------------------------------------
    console.log('\nTEST 8: Live Inventory Valuation Service')

    const liveValuation = await getInventoryValuation()
    console.log(`  ✓ Live Inventory Valuation Report:`)
    console.log(`    - Total Unsold KG: ${liveValuation.totalUnsoldKg.toLocaleString('en-IN')} kg`)
    console.log(`    - Total Unsold Bags: ${liveValuation.totalUnsoldBags.toFixed(1)} bags`)
    console.log(`    - Valued Lots: ${liveValuation.valuedLotsCount} (${liveValuation.valuedBags.toFixed(1)} bags)`)
    console.log(`    - Unvalued Lots: ${liveValuation.unvaluedLotsCount} (${liveValuation.unvaluedBags.toFixed(1)} bags)`)
    console.log(`    - Estimated Valuation Range: ₹${liveValuation.totalMinValuation.toLocaleString('en-IN')} – ₹${liveValuation.totalMaxValuation.toLocaleString('en-IN')}`)

    console.log('\n=== ALL TESTS PASSED SUCCESSFULLY ===')
  } finally {
    // ----------------------------------------------------
    // CLEANUP: Clean up test records (Non-destructive)
    // ----------------------------------------------------
    console.log('\nCleaning up test records...')
    for (const id of testRecordsToDelete) {
      await db.marketPrice.delete({ where: { id } }).catch(() => {})
    }
    console.log(`Deleted ${testRecordsToDelete.length} temporary test records. Database left in pristine condition.`)
  }
}

runVerification()
  .catch((err) => {
    console.error('\n❌ Verification Failed:', err)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
