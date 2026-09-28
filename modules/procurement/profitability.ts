import { db } from '@/lib/db'
import {
  MillType,
  PaymentStatus,
  ProcessingStatus,
  SourceType,
  StockState,
} from '@prisma/client'

export type PurchaseProfitStatus =
  | 'FULLY_SOLD'
  | 'PARTIALLY_SOLD'
  | 'UNSOLD'
  | 'PROCESSING_INCOMPLETE'
  | 'RAW_SOLD'
  | 'ALREADY_PROCESSED_SOLD'
  | 'NOT_PROCESSED'

export interface TraceableSaleItem {
  saleId: string
  saleNumber: string
  saleDate: Date
  customerId: string
  customerName: string
  customerPhone: string | null
  variety: string
  quality: string
  sizeGrade: string
  stockState: StockState
  soldKg: number
  soldBags: number
  ratePerBag: number
  grossAmount: number
  returnedAmount: number
  netAmount: number
  salePaymentStatus: PaymentStatus
  saleTotalAmount: number
  saleAmountPaid: number
  saleAmountDue: number
}

export interface ProcessingOutputTrace {
  id: string
  processingId: string
  processingNumber: string
  millType: MillType
  outputType: 'KERNEL' | 'HUSK'
  quality: string
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  storageLocationName: string
  remainingStockKg: number
  remainingStockBags: number
  soldKg: number
  soldBags: number
  revenueGenerated: number
  isHuskBelongingToUs: boolean
  sales: TraceableSaleItem[]
}

export interface ProcessingRunTrace {
  id: string
  processingNumber: string
  processingDate: Date
  millType: MillType
  externalMillName: string | null
  status: ProcessingStatus
  inputQuantityKg: number
  inputEquivalentBags: number
  processingRatePerBag: number | null
  processingCost: number | null
  isSoleSource: boolean
  allocatedCost: number
  costNote: string
  outputs: ProcessingOutputTrace[]
}

export interface RemainingStockItem {
  stockId: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: StockState
  quantityKg: number
  equivalentBags: number
  storageLocationName: string
  hasMarketPrice: boolean
  minRatePerBag: number | null
  maxRatePerBag: number | null
  minEstimatedValue: number
  maxEstimatedValue: number
  avgEstimatedValue: number
  effectiveDate: Date | null
}

export interface PurchaseProfitabilityData {
  purchase: {
    id: string
    purchaseNumber: string
    purchaseDate: Date
    supplierId: string
    supplierName: string
    supplierPhone: string | null
    supplierLocation: string | null
    village: string
    sourceType: SourceType
    brokerId: string | null
    brokerName: string | null
    variety: string
    quality: string | null
    sizeGrade: string | null
    stockState: StockState
    totalWeightKg: number
    referenceBagWeightKg: number
    equivalentBags: number
    ratePerBag: number
    totalAmount: number
    amountPaid: number
    amountDue: number
    paymentStatus: PaymentStatus
    sampleTested: boolean
    kernelPercentage: number | null
  }
  procurementCosts: {
    tripId: string | null
    tripNumber: string | null
    tripDate: Date | null
    village: string | null
    purchasesCount: number
    totalTripExpenses: number
    isSolePurchase: boolean
    allocatedCost: number
    allocationNote: string
    expenses: Array<{
      id: string
      category: string
      description: string
      amount: number
    }>
  }
  processingCosts: {
    runs: ProcessingRunTrace[]
    totalProcessingCosts: number
    hasCombinedRuns: boolean
  }
  investmentSummary: {
    purchaseCost: number
    procurementCosts: number
    processingCosts: number
    totalApplicableInvestment: number
    // Supplier Payment cashflow status (separate from profit)
    supplierAmountPaid: number
    supplierAmountDue: number
    supplierPaymentStatus: PaymentStatus
  }
  directSales: TraceableSaleItem[]
  allLinkedSales: TraceableSaleItem[]
  salesSummary: {
    totalRealizedRevenue: number
    totalGrossRevenue: number
    totalReturnsDeducted: number
    totalKgSold: number
    totalBagsSold: number
    // Customer Collection cashflow status (separate from profit)
    totalCustomerAmountPaid: number
    totalCustomerAmountDue: number
  }
  remainingStock: {
    items: RemainingStockItem[]
    totalRemainingKg: number
    totalRemainingBags: number
    totalMinEstimatedValue: number
    totalMaxEstimatedValue: number
    totalAvgEstimatedValue: number
  }
  profitability: {
    status: PurchaseProfitStatus
    statusLabel: string
    statusDescription: string
    isFullySold: boolean
    isPartiallySold: boolean
    isProcessingIncomplete: boolean
    totalApplicableInvestment: number
    realizedSalesRevenue: number
    costOfSoldStock: number
    realizedProfit: number
    profitMarginPercent: number | null
    estimatedRemainingStockValue: number
    projectedTotalValue: number
    projectedNetReturn: number
    traceabilityCompleteness: 'FULLY_TRACEABLE' | 'PARTIALLY_TRACEABLE' | 'NOT_TRACEABLE'
    traceabilityNotes: string[]
  }
}

/**
 * Authoritative Domain-Level Function for Purchase Profitability & Traceability.
 * Single source of truth consumed by Purchase Detail Page, Profitability Tab, and Reports.
 */
export async function getPurchaseProfitability(
  purchaseId: string
): Promise<PurchaseProfitabilityData | null> {
  const purchase = await db.purchase.findUnique({
    where: { id: purchaseId },
    include: {
      supplier: true,
      broker: true,
      procurementTrip: {
        include: {
          purchases: {
            select: { id: true, equivalentBags: true, totalAmount: true },
          },
          expenses: true,
        },
      },
      stocks: {
        include: {
          storageLocation: { select: { id: true, name: true } },
          processings: {
            include: {
              externalMillContact: { select: { id: true, name: true } },
              outputs: {
                include: {
                  storageLocation: { select: { id: true, name: true } },
                  stocks: {
                    include: {
                      storageLocation: { select: { id: true, name: true } },
                      saleItems: {
                        include: {
                          sale: {
                            include: {
                              customer: { select: { id: true, name: true, phone: true } },
                              returns: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            orderBy: { processingDate: 'desc' },
          },
          saleItems: {
            include: {
              sale: {
                include: {
                  customer: { select: { id: true, name: true, phone: true } },
                  returns: true,
                },
              },
            },
          },
        },
      },
    },
  })

  if (!purchase) {
    return null
  }

  // Fetch current market prices for unsold inventory valuation
  const now = new Date()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const marketPriceDelegate = (db as any).marketPrice
  const marketPrices = await marketPriceDelegate.findMany({
    where: { effectiveDate: { lte: now } },
    orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
  })

  // 1. Purchase Summary
  const purchaseCost = Number(purchase.totalAmount)
  const purchaseBags = Number(purchase.equivalentBags)
  const purchaseWeightKg = Number(purchase.totalWeightKg)

  // 2. Applicable Procurement Costs
  let tripId: string | null = null
  let tripNumber: string | null = null
  let tripDate: Date | null = null
  let tripVillage: string | null = null
  let purchasesCount = 0
  let totalTripExpenses = 0
  let isSolePurchase = false
  let allocatedProcurementCost = 0
  let allocationNote = 'No procurement trip linked to this purchase.'
  const tripExpensesList: Array<{ id: string; category: string; description: string; amount: number }> = []

  if (purchase.procurementTrip) {
    const trip = purchase.procurementTrip
    tripId = trip.id
    tripNumber = trip.tripNumber
    tripDate = trip.tripDate
    tripVillage = trip.village
    purchasesCount = trip.purchases.length

    for (const exp of trip.expenses) {
      const amt = Number(exp.amount)
      totalTripExpenses += amt
      tripExpensesList.push({
        id: exp.id,
        category: exp.category,
        description: exp.description,
        amount: amt,
      })
    }

    if (purchasesCount === 1) {
      isSolePurchase = true
      allocatedProcurementCost = totalTripExpenses
      allocationNote = `Direct procurement trip operating expenses (sole purchase in Trip ${trip.tripNumber}).`
    } else if (purchasesCount > 1) {
      isSolePurchase = false
      const totalTripBags = trip.purchases.reduce((acc, p) => acc + Number(p.equivalentBags), 0)
      if (totalTripBags > 0) {
        // Proportional allocation based on equivalent bags as defined in confirmed landed trip cost rule
        const share = (purchaseBags / totalTripBags) * totalTripExpenses
        allocatedProcurementCost = Math.round(share * 100) / 100
        allocationNote = `Proportional share of Trip ${trip.tripNumber} operating expenses (${purchaseBags.toFixed(1)} / ${totalTripBags.toFixed(1)} bags). Total trip expenses: ₹${totalTripExpenses.toLocaleString('en-IN')}.`
      } else {
        allocatedProcurementCost = 0
        allocationNote = `Trip ${trip.tripNumber} contains ${purchasesCount} purchases with 0 recorded bag weight.`
      }
    }
  }

  // 3. Processing Lifecycle & Costs
  const processingRuns: ProcessingRunTrace[] = []
  let totalProcessingCosts = 0
  let hasCombinedRuns = false
  const directSalesList: TraceableSaleItem[] = []
  const allLinkedSalesMap = new Map<string, TraceableSaleItem>()
  const remainingStockItems: RemainingStockItem[] = []

  // Check direct stock lots created for this purchase
  for (const rawStock of purchase.stocks) {
    // A. Direct sales from this stock lot (e.g. Raw Pods sold raw, or Already-Processed Kernels sold directly)
    if (rawStock.saleItems && rawStock.saleItems.length > 0) {
      for (const si of rawStock.saleItems) {
        const grossAmount = Number(si.amount)
        // Check returns
        const returns = si.sale.returns || []
        const retDeduction = returns
          .filter((r) => r.saleItemId === si.id || (!r.saleItemId && r.saleId === si.sale.id))
          .reduce((sum, r) => sum + Number(r.deductedAmount || 0), 0)
        const netAmount = Math.max(0, grossAmount - retDeduction)

        const saleItemTrace: TraceableSaleItem = {
          saleId: si.sale.id,
          saleNumber: si.sale.saleNumber,
          saleDate: si.sale.saleDate,
          customerId: si.sale.customerId,
          customerName: si.sale.customer.name,
          customerPhone: si.sale.customer.phone,
          variety: si.variety,
          quality: si.quality,
          sizeGrade: si.sizeGrade,
          stockState: si.stockState,
          soldKg: Number(si.quantityKg),
          soldBags: Number(si.equivalentBags),
          ratePerBag: Number(si.ratePerBag),
          grossAmount,
          returnedAmount: retDeduction,
          netAmount,
          salePaymentStatus: si.sale.paymentStatus,
          saleTotalAmount: Number(si.sale.totalAmount),
          saleAmountPaid: Number(si.sale.amountPaid),
          saleAmountDue: Number(si.sale.amountDue),
        }
        directSalesList.push(saleItemTrace)
        allLinkedSalesMap.set(si.id, saleItemTrace)
      }
    }

    // Remaining in this raw/direct stock lot
    const remainingKg = Number(rawStock.quantityKg)
    const remainingBags = Number(rawStock.equivalentBags)
    if (remainingKg > 0.05) {
      // Find market price
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const match = (marketPrices as any[]).find(
        (p) =>
          p.variety.toLowerCase() === rawStock.variety.toLowerCase() &&
          p.stockState === rawStock.status
      )
      const minRate = match ? Number(match.minPricePerBag) : null
      const maxRate = match ? Number(match.maxPricePerBag) : null
      const minEst = minRate !== null ? remainingBags * minRate : 0
      const maxEst = maxRate !== null ? remainingBags * maxRate : 0
      const avgEst = (minEst + maxEst) / 2

      remainingStockItems.push({
        stockId: rawStock.id,
        variety: rawStock.variety,
        quality: rawStock.quality,
        sizeGrade: rawStock.sizeGrade,
        status: rawStock.status,
        quantityKg: remainingKg,
        equivalentBags: remainingBags,
        storageLocationName: rawStock.storageLocation.name,
        hasMarketPrice: !!match,
        minRatePerBag: minRate,
        maxRatePerBag: maxRate,
        minEstimatedValue: Math.round(minEst * 100) / 100,
        maxEstimatedValue: Math.round(maxEst * 100) / 100,
        avgEstimatedValue: Math.round(avgEst * 100) / 100,
        effectiveDate: match ? match.effectiveDate : null,
      })
    }

    // B. Downstream processing runs from this raw stock
    for (const pr of rawStock.processings) {
      const isSoleSource = rawStock.sourcePurchaseId === purchase.id
      let allocatedCost = 0
      let costNote = ''

      if (pr.millType === 'EXTERNAL_MILL') {
        const rawCost = Number(pr.processingCost || 0)
        if (isSoleSource) {
          allocatedCost = rawCost
          costNote = `External mill processing charges (${pr.externalMillContact?.name || pr.externalMillName || 'External Mill'}).`
        } else {
          hasCombinedRuns = true
          allocatedCost = 0
          costNote = 'Processing cost allocation unavailable for this combined processing run.'
        }
      } else if (pr.millType === 'MONTHLY_RENTED_MILL') {
        // Confirmed business rule: Monthly mill rent is a fixed separate operating expense and is NOT prorated per bag.
        allocatedCost = 0
        costNote = 'Rented mill: Monthly rent is a separate fixed operating expense and is not prorated per bag.'
      } else {
        // OWN_MILL
        const rawCost = Number(pr.processingCost || 0)
        allocatedCost = isSoleSource ? rawCost : 0
        costNote = isSoleSource
          ? (rawCost > 0 ? 'Recorded own mill operational milling charges.' : 'Own mill internal processing (no external fee).')
          : 'Processing cost allocation unavailable for this combined processing run.'
      }

      totalProcessingCosts += allocatedCost

      // Trace outputs of this processing run
      const outputTraces: ProcessingOutputTrace[] = []
      for (const out of pr.outputs) {
        const isHuskBelongingToUs = out.outputType === 'HUSK' && pr.millType === 'OWN_MILL'
        let outputRemainingKg = 0
        let outputRemainingBags = 0
        let outputSoldKg = 0
        let outputSoldBags = 0
        let outputRevenue = 0
        const outputSales: TraceableSaleItem[] = []

        // Output stocks
        for (const outStock of out.stocks) {
          const outRemKg = Number(outStock.quantityKg)
          const outRemBags = Number(outStock.equivalentBags)
          outputRemainingKg += outRemKg
          outputRemainingBags += outRemBags

          if (outRemKg > 0.05) {
            // Find market price for processed kernel or husk
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const match = (marketPrices as any[]).find(
              (p) =>
                p.variety.toLowerCase() === outStock.variety.toLowerCase() &&
                p.stockState === outStock.status &&
                (outStock.status === 'HUSK' ||
                  !outStock.quality ||
                  p.quality.toLowerCase() === outStock.quality.toLowerCase())
            )

            const minRate = match ? Number(match.minPricePerBag) : null
            const maxRate = match ? Number(match.maxPricePerBag) : null
            const minEst = minRate !== null ? outRemBags * minRate : 0
            const maxEst = maxRate !== null ? outRemBags * maxRate : 0
            const avgEst = (minEst + maxEst) / 2

            remainingStockItems.push({
              stockId: outStock.id,
              variety: outStock.variety,
              quality: outStock.quality,
              sizeGrade: outStock.sizeGrade,
              status: outStock.status,
              quantityKg: outRemKg,
              equivalentBags: outRemBags,
              storageLocationName: outStock.storageLocation?.name || out.storageLocation.name,
              hasMarketPrice: !!match,
              minRatePerBag: minRate,
              maxRatePerBag: maxRate,
              minEstimatedValue: Math.round(minEst * 100) / 100,
              maxEstimatedValue: Math.round(maxEst * 100) / 100,
              avgEstimatedValue: Math.round(avgEst * 100) / 100,
              effectiveDate: match ? match.effectiveDate : null,
            })
          }

          // Sales from this processed output stock
          for (const si of outStock.saleItems) {
            const grossAmount = Number(si.amount)
            const returns = si.sale.returns || []
            const retDeduction = returns
              .filter((r) => r.saleItemId === si.id || (!r.saleItemId && r.saleId === si.sale.id))
              .reduce((sum, r) => sum + Number(r.deductedAmount || 0), 0)
            const netAmount = Math.max(0, grossAmount - retDeduction)
            const soldKg = Number(si.quantityKg)
            const soldBags = Number(si.equivalentBags)

            outputSoldKg += soldKg
            outputSoldBags += soldBags
            outputRevenue += netAmount

            const saleItemTrace: TraceableSaleItem = {
              saleId: si.sale.id,
              saleNumber: si.sale.saleNumber,
              saleDate: si.sale.saleDate,
              customerId: si.sale.customerId,
              customerName: si.sale.customer.name,
              customerPhone: si.sale.customer.phone,
              variety: si.variety,
              quality: si.quality,
              sizeGrade: si.sizeGrade,
              stockState: si.stockState,
              soldKg,
              soldBags,
              ratePerBag: Number(si.ratePerBag),
              grossAmount,
              returnedAmount: retDeduction,
              netAmount,
              salePaymentStatus: si.sale.paymentStatus,
              saleTotalAmount: Number(si.sale.totalAmount),
              saleAmountPaid: Number(si.sale.amountPaid),
              saleAmountDue: Number(si.sale.amountDue),
            }

            outputSales.push(saleItemTrace)
            allLinkedSalesMap.set(si.id, saleItemTrace)
          }
        }

        outputTraces.push({
          id: out.id,
          processingId: pr.id,
          processingNumber: pr.processingNumber,
          millType: pr.millType,
          outputType: out.outputType as 'KERNEL' | 'HUSK',
          quality: out.quality,
          sizeGrade: out.sizeGrade,
          quantityKg: Number(out.quantityKg),
          equivalentBags: Number(out.equivalentBags),
          storageLocationName: out.storageLocation.name,
          remainingStockKg: outputRemainingKg,
          remainingStockBags: outputRemainingBags,
          soldKg: outputSoldKg,
          soldBags: outputSoldBags,
          revenueGenerated: Math.round(outputRevenue * 100) / 100,
          isHuskBelongingToUs,
          sales: outputSales,
        })
      }

      processingRuns.push({
        id: pr.id,
        processingNumber: pr.processingNumber,
        processingDate: pr.processingDate,
        millType: pr.millType,
        externalMillName: pr.externalMillContact?.name || pr.externalMillName,
        status: pr.status,
        inputQuantityKg: Number(pr.inputQuantityKg),
        inputEquivalentBags: Number(pr.inputEquivalentBags),
        processingRatePerBag: pr.processingRatePerBag ? Number(pr.processingRatePerBag) : null,
        processingCost: pr.processingCost ? Number(pr.processingCost) : null,
        isSoleSource,
        allocatedCost,
        costNote,
        outputs: outputTraces,
      })
    }
  }

  // 4. Sales Aggregates
  const allLinkedSales = Array.from(allLinkedSalesMap.values())
  let totalRealizedRevenue = 0
  let totalGrossRevenue = 0
  let totalReturnsDeducted = 0
  let totalKgSold = 0
  let totalBagsSold = 0
  let totalCustomerAmountPaid = 0
  let totalCustomerAmountDue = 0

  for (const s of allLinkedSales) {
    totalRealizedRevenue += s.netAmount
    totalGrossRevenue += s.grossAmount
    totalReturnsDeducted += s.returnedAmount
    totalKgSold += s.soldKg
    totalBagsSold += s.soldBags
    totalCustomerAmountPaid += s.saleAmountPaid
    totalCustomerAmountDue += s.saleAmountDue
  }

  // 5. Total Investment / Cost
  const totalApplicableInvestment = Math.round(
    (purchaseCost + allocatedProcurementCost + totalProcessingCosts) * 100
  ) / 100

  // 6. Remaining Stock Valuation
  let totalRemainingKg = 0
  let totalRemainingBags = 0
  let totalMinEstimatedValue = 0
  let totalMaxEstimatedValue = 0
  let totalAvgEstimatedValue = 0

  for (const r of remainingStockItems) {
    totalRemainingKg += r.quantityKg
    totalRemainingBags += r.equivalentBags
    totalMinEstimatedValue += r.minEstimatedValue
    totalMaxEstimatedValue += r.maxEstimatedValue
    totalAvgEstimatedValue += r.avgEstimatedValue
  }

  // 7. Status & Profitability Determination
  const isAlreadyProcessed = purchase.stockState === 'PROCESSED'
  const isRaw = purchase.stockState === 'RAW'
  const hasProcessing = processingRuns.length > 0
  const hasIncompleteProcessing = processingRuns.some((r) => r.status !== 'COMPLETED')
  const totalRawRemaining = remainingStockItems
    .filter((s) => s.status === 'RAW')
    .reduce((sum, s) => sum + s.quantityKg, 0)
  const isRawStockLeftUnprocessed = isRaw && totalRawRemaining > 10

  let status: PurchaseProfitStatus
  let statusLabel: string
  let statusDescription: string
  const traceabilityNotes: string[] = []

  if (isAlreadyProcessed) {
    if (totalRemainingKg <= 0.05) {
      status = 'ALREADY_PROCESSED_SOLD'
      statusLabel = 'Already-Processed Lot Fully Sold'
      statusDescription = 'Wholesale kernel lot purchased and fully sold out. Profit is finalized.'
    } else if (totalKgSold > 0) {
      status = 'PARTIALLY_SOLD'
      statusLabel = 'Processed Lot Partially Sold'
      statusDescription = `${totalKgSold.toLocaleString('en-IN')} kg sold; ${totalRemainingKg.toLocaleString('en-IN')} kg remaining in warehouse.`
    } else {
      status = 'UNSOLD'
      statusLabel = 'Processed Lot In Warehouse (Unsold)'
      statusDescription = 'Lot is safely stored in warehouse. No sales recorded yet.'
    }
  } else if (!hasProcessing) {
    // Raw purchase with zero processing runs
    if (directSalesList.length > 0) {
      if (totalRemainingKg <= 0.05) {
        status = 'RAW_SOLD'
        statusLabel = 'Raw Pods Sold Raw (Fully Sold)'
        statusDescription = 'Raw groundnut pods sold directly without milling. Profit is finalized.'
      } else {
        status = 'PARTIALLY_SOLD'
        statusLabel = 'Raw Pods Partially Sold'
        statusDescription = `${totalKgSold.toLocaleString('en-IN')} kg raw pods sold directly; ${totalRemainingKg.toLocaleString('en-IN')} kg raw pods remain in godown.`
      }
    } else {
      status = 'NOT_PROCESSED'
      statusLabel = 'Raw Pods Awaiting Processing'
      statusDescription = 'Raw groundnut pods stored in godown. No processing runs started yet.'
    }
  } else {
    // Raw purchase with processing runs
    if (hasIncompleteProcessing || isRawStockLeftUnprocessed) {
      status = 'PROCESSING_INCOMPLETE'
      statusLabel = 'Processing In Progress / Incomplete'
      statusDescription = isRawStockLeftUnprocessed
        ? `${totalRawRemaining.toLocaleString('en-IN')} kg raw pods remain unprocessed in godown.`
        : 'Active milling runs currently in progress. Final profit cannot yet be finalized.'
    } else {
      // All processing completed
      if (totalRemainingKg <= 0.05) {
        status = 'FULLY_SOLD'
        statusLabel = 'Processing Completed & Fully Sold'
        statusDescription = 'All decorticated kernel outputs have been completely sold. Profit is finalized.'
      } else if (totalKgSold > 0) {
        status = 'PARTIALLY_SOLD'
        statusLabel = 'Processed Outputs Partially Sold'
        statusDescription = `${totalKgSold.toLocaleString('en-IN')} kg kernels sold; ${totalRemainingKg.toLocaleString('en-IN')} kg kernels remain in warehouse.`
      } else {
        status = 'UNSOLD'
        statusLabel = 'Processing Completed (Unsold Outputs)'
        statusDescription = 'Outputs milled and stored in godown. No sales recorded yet.'
      }
    }
  }

  // Cost of Goods Sold (COGS) & Realized Profit
  // When fully sold: cost of goods sold = total investment
  // When partially sold: cost of goods sold is proportional to the fraction of output sold
  const totalAccountedKg = totalKgSold + totalRemainingKg
  const soldRatio = totalAccountedKg > 0 ? Math.min(1, totalKgSold / totalAccountedKg) : 0
  const costOfSoldStock = Math.round((totalApplicableInvestment * soldRatio) * 100) / 100

  let realizedProfit = 0
  let profitMarginPercent: number | null = null

  if (status === 'FULLY_SOLD' || status === 'RAW_SOLD' || status === 'ALREADY_PROCESSED_SOLD') {
    realizedProfit = Math.round((totalRealizedRevenue - totalApplicableInvestment) * 100) / 100
    if (totalApplicableInvestment > 0) {
      profitMarginPercent = Math.round((realizedProfit / totalApplicableInvestment) * 10000) / 100
    }
  } else if (status === 'PARTIALLY_SOLD') {
    realizedProfit = Math.round((totalRealizedRevenue - costOfSoldStock) * 100) / 100
    if (costOfSoldStock > 0) {
      profitMarginPercent = Math.round((realizedProfit / costOfSoldStock) * 10000) / 100
    }
  } else {
    // Incomplete, Unsold, or Not Processed
    realizedProfit = 0
    profitMarginPercent = null
  }

  const estimatedRemainingStockValue = Math.round(totalAvgEstimatedValue * 100) / 100
  const projectedTotalValue = Math.round((totalRealizedRevenue + estimatedRemainingStockValue) * 100) / 100
  const projectedNetReturn = Math.round((projectedTotalValue - totalApplicableInvestment) * 100) / 100

  // Traceability Completeness Evaluation
  let traceabilityCompleteness: 'FULLY_TRACEABLE' | 'PARTIALLY_TRACEABLE' | 'NOT_TRACEABLE' = 'FULLY_TRACEABLE'

  if (purchase.stocks.length === 0) {
    traceabilityCompleteness = 'NOT_TRACEABLE'
    traceabilityNotes.push('No direct inventory stock lots linked to this purchase record.')
  } else if (hasCombinedRuns) {
    traceabilityCompleteness = 'PARTIALLY_TRACEABLE'
    traceabilityNotes.push('Processing run combines stock from multiple sources; individual processing fee allocation is unavailable.')
  } else if (purchaseWeightKg > 0 && Math.abs(totalAccountedKg - purchaseWeightKg) > (purchaseWeightKg * 0.4) && !hasProcessing) {
    traceabilityCompleteness = 'PARTIALLY_TRACEABLE'
    traceabilityNotes.push('Historical stock balance does not fully match initial weighment.')
  }

  return {
    purchase: {
      id: purchase.id,
      purchaseNumber: purchase.purchaseNumber,
      purchaseDate: purchase.purchaseDate,
      supplierId: purchase.supplierId,
      supplierName: purchase.supplier.name,
      supplierPhone: purchase.supplier.phone,
      supplierLocation: purchase.supplier.location,
      village: purchase.village || purchase.supplier.location || 'Unknown / Not recorded',
      sourceType: purchase.sourceType,
      brokerId: purchase.brokerId,
      brokerName: purchase.broker ? purchase.broker.name : null,
      variety: purchase.variety,
      quality: purchase.quality,
      sizeGrade: purchase.sizeGrade,
      stockState: purchase.stockState,
      totalWeightKg: purchaseWeightKg,
      referenceBagWeightKg: Number(purchase.referenceBagWeightKg),
      equivalentBags: purchaseBags,
      ratePerBag: Number(purchase.ratePerBag),
      totalAmount: purchaseCost,
      amountPaid: Number(purchase.amountPaid),
      amountDue: Number(purchase.amountDue),
      paymentStatus: purchase.paymentStatus,
      sampleTested: purchase.sampleTested,
      kernelPercentage: purchase.kernelPercentage ? Number(purchase.kernelPercentage) : null,
    },
    procurementCosts: {
      tripId,
      tripNumber,
      tripDate,
      village: tripVillage,
      purchasesCount,
      totalTripExpenses: Math.round(totalTripExpenses * 100) / 100,
      isSolePurchase,
      allocatedCost: allocatedProcurementCost,
      allocationNote,
      expenses: tripExpensesList,
    },
    processingCosts: {
      runs: processingRuns,
      totalProcessingCosts: Math.round(totalProcessingCosts * 100) / 100,
      hasCombinedRuns,
    },
    investmentSummary: {
      purchaseCost,
      procurementCosts: allocatedProcurementCost,
      processingCosts: Math.round(totalProcessingCosts * 100) / 100,
      totalApplicableInvestment,
      supplierAmountPaid: Number(purchase.amountPaid),
      supplierAmountDue: Number(purchase.amountDue),
      supplierPaymentStatus: purchase.paymentStatus,
    },
    directSales: directSalesList,
    allLinkedSales,
    salesSummary: {
      totalRealizedRevenue: Math.round(totalRealizedRevenue * 100) / 100,
      totalGrossRevenue: Math.round(totalGrossRevenue * 100) / 100,
      totalReturnsDeducted: Math.round(totalReturnsDeducted * 100) / 100,
      totalKgSold: Math.round(totalKgSold * 100) / 100,
      totalBagsSold: Math.round(totalBagsSold * 100) / 100,
      totalCustomerAmountPaid: Math.round(totalCustomerAmountPaid * 100) / 100,
      totalCustomerAmountDue: Math.round(totalCustomerAmountDue * 100) / 100,
    },
    remainingStock: {
      items: remainingStockItems,
      totalRemainingKg: Math.round(totalRemainingKg * 100) / 100,
      totalRemainingBags: Math.round(totalRemainingBags * 100) / 100,
      totalMinEstimatedValue: Math.round(totalMinEstimatedValue * 100) / 100,
      totalMaxEstimatedValue: Math.round(totalMaxEstimatedValue * 100) / 100,
      totalAvgEstimatedValue: Math.round(totalAvgEstimatedValue * 100) / 100,
    },
    profitability: {
      status,
      statusLabel,
      statusDescription,
      isFullySold: status === 'FULLY_SOLD' || status === 'RAW_SOLD' || status === 'ALREADY_PROCESSED_SOLD',
      isPartiallySold: status === 'PARTIALLY_SOLD',
      isProcessingIncomplete: status === 'PROCESSING_INCOMPLETE' || status === 'NOT_PROCESSED',
      totalApplicableInvestment,
      realizedSalesRevenue: Math.round(totalRealizedRevenue * 100) / 100,
      costOfSoldStock,
      realizedProfit,
      profitMarginPercent,
      estimatedRemainingStockValue,
      projectedTotalValue,
      projectedNetReturn,
      traceabilityCompleteness,
      traceabilityNotes,
    },
  }
}

/**
 * Authoritative Domain-Level Function for Purchase Profitability Report.
 * Aggregates profitability across all purchases with filters.
 */
export async function getPurchaseProfitabilityReport(filters: {
  startDate?: string
  endDate?: string
  supplierId?: string
  village?: string
  sourceType?: SourceType
  status?: PurchaseProfitStatus | 'ALL'
  stockState?: StockState | 'ALL'
} = {}) {
  const where: import('@prisma/client').Prisma.PurchaseWhereInput = {}

  if (filters.startDate || filters.endDate) {
    where.purchaseDate = {}
    if (filters.startDate) {
      where.purchaseDate.gte = new Date(filters.startDate)
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate)
      end.setHours(23, 59, 59, 999)
      where.purchaseDate.lte = end
    }
  }

  if (filters.supplierId) {
    where.supplierId = filters.supplierId
  }

  if (filters.village) {
    where.village = filters.village
  }

  if (filters.sourceType) {
    where.sourceType = filters.sourceType
  }

  if (filters.stockState && filters.stockState !== 'ALL') {
    where.stockState = filters.stockState
  }

  const purchases = await db.purchase.findMany({
    where,
    select: { id: true },
    orderBy: { purchaseDate: 'desc' },
  })

  const results: PurchaseProfitabilityData[] = []
  for (const p of purchases) {
    const prof = await getPurchaseProfitability(p.id)
    if (prof) {
      if (!filters.status || filters.status === 'ALL' || prof.profitability.status === filters.status) {
        results.push(prof)
      }
    }
  }

  let totalInvestment = 0
  let totalRevenue = 0
  let totalRealizedProfit = 0
  let totalEstimatedRemainingValue = 0

  for (const r of results) {
    totalInvestment += r.investmentSummary.totalApplicableInvestment
    totalRevenue += r.salesSummary.totalRealizedRevenue
    totalRealizedProfit += r.profitability.realizedProfit
    totalEstimatedRemainingValue += r.profitability.estimatedRemainingStockValue
  }

  return {
    results,
    summary: {
      count: results.length,
      totalInvestment: Math.round(totalInvestment * 100) / 100,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalRealizedProfit: Math.round(totalRealizedProfit * 100) / 100,
      totalEstimatedRemainingValue: Math.round(totalEstimatedRemainingValue * 100) / 100,
      overallProjectedNetReturn: Math.round((totalRevenue + totalEstimatedRemainingValue - totalInvestment) * 100) / 100,
    },
  }
}
