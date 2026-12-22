import { getTenantContext } from '@/lib/tenant'
import { db } from '@/lib/db'
import {
  MillType,
  PaymentStatus,
  ProcessingStatus,
  SourceType,
  StockState,
  AdjustmentType,
} from '@prisma/client'
import {
  DEFAULT_REFERENCE_BAG_WEIGHT_KG,
  PROCESSED_REFERENCE_BAG_WEIGHT_KG,
} from './rules'

export type TraceabilityHealth = 'FULLY_TRACEABLE' | 'PARTIALLY_TRACEABLE' | 'TRACEABILITY_GAPS'

export interface TraceablePurchaseHeader {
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
  storageLocationId: string | null
  storageLocationName: string | null
  currentRemainingKg: number
  currentRemainingBags: number
  initialStockLotId: string | null
}

export interface TraceableStockMovement {
  id: string
  movementDate: Date
  sourceLocationId: string
  sourceLocationName: string
  destinationLocationId: string
  destinationLocationName: string
  quantityKg: number
  equivalentBags: number
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: StockState
  reason: string | null
  userName: string | null
  stockId: string | null
}

export interface TraceableProcessingRunInfo {
  id: string
  processingNumber: string
  processingDate: Date
  millType: MillType
  externalMillName: string | null
  externalMillContactId: string | null
  status: ProcessingStatus
  inputQuantityKg: number
  inputEquivalentBags: number
  processingRatePerBag: number | null
  processingCost: number | null
  notes: string | null
  sourceStockId: string
  isCombinedRun: boolean
  combinedPurchasesCount: number
  outputs: TraceableOutputInfo[]
}

export interface TraceableOutputInfo {
  id: string
  processingId: string
  outputType: 'KERNEL' | 'HUSK'
  quality: string
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  storageLocationId: string
  storageLocationName: string
  isHuskBelongingToUs: boolean
  stockLotId: string | null
  remainingStockKg: number
  remainingStockBags: number
  soldKg: number
  soldBags: number
  sales: TraceableSaleLineInfo[]
}

export interface TraceableSaleLineInfo {
  saleId: string
  saleNumber: string
  saleDate: Date
  customerId: string
  customerName: string
  customerPhone: string | null
  saleType: 'PROCESSED' | 'RAW'
  variety: string
  quality: string
  sizeGrade: string
  quantityKg: number
  equivalentBags: number
  ratePerBag: number
  grossAmount: number
  returnedAmount: number
  netAmount: number
  paymentStatus: PaymentStatus
  customerTotalPaid: number
  customerTotalDue: number
  storageLocationName: string
}

export interface TraceableStockAdjustmentInfo {
  id: string
  adjustmentDate: Date
  stockId: string
  adjustmentType: AdjustmentType
  quantityKg: number
  equivalentBags: number
  reason: string
  userName: string
}

export interface TraceabilityReconciliation {
  stockType: 'RAW' | 'PROCESSED' | 'ALREADY_PROCESSED'
  // Raw flow values
  purchasedWeightKg: number
  transfersOutKg: number
  transfersInKg: number
  processingInputKg: number
  rawSalesKg: number
  adjustmentsKg: number
  actualRemainingRawKg: number
  expectedRemainingRawKg: number
  isRawBalanced: boolean
  rawDifferenceKg: number

  // Processed outputs values
  totalOutputProducedKg: number
  totalOutputSoldKg: number
  actualRemainingProcessedKg: number
  expectedRemainingProcessedKg: number
  isProcessedBalanced: boolean
  processedDifferenceKg: number
}

export interface PurchaseStockTraceability {
  purchase: TraceablePurchaseHeader
  stockLots: Array<{
    id: string
    storageLocationName: string
    quantityKg: number
    equivalentBags: number
    status: StockState
    variety: string
    quality: string | null
    sizeGrade: string | null
    createdAt: Date
    updatedAt: Date
  }>
  movements: TraceableStockMovement[]
  adjustments: TraceableStockAdjustmentInfo[]
  rawDirectSales: TraceableSaleLineInfo[]
  processingRuns: TraceableProcessingRunInfo[]
  allOutputs: TraceableOutputInfo[]
  allLinkedSales: TraceableSaleLineInfo[]
  reconciliation: TraceabilityReconciliation
  status: TraceabilityHealth
  statusLabel: string
  statusDescription: string
  traceabilityGaps: string[]
  isRawPurchase: boolean
  isAlreadyProcessed: boolean
  hasDirectRawSales: boolean
  hasProcessing: boolean
  hasSales: boolean
}

export interface StockLotTraceability {
  stock: {
    id: string
    variety: string
    quality: string | null
    sizeGrade: string | null
    status: StockState
    quantityKg: number
    equivalentBags: number
    storageLocationId: string
    storageLocationName: string
    createdAt: Date
    updatedAt: Date
    notes: string | null
  }
  origin: {
    type: 'PURCHASE' | 'PROCESSING_OUTPUT' | 'UNLINKED_HISTORICAL'
    title: string
    description: string
    purchase?: {
      id: string
      purchaseNumber: string
      purchaseDate: Date
      supplierName: string
      supplierPhone: string | null
      village: string
      totalWeightKg: number
      ratePerBag: number
      totalAmount: number
      paymentStatus: PaymentStatus
    }
    processing?: {
      id: string
      processingNumber: string
      processingDate: Date
      millType: MillType
      externalMillName: string | null
      inputQuantityKg: number
      inputEquivalentBags: number
      status: ProcessingStatus
      outputQuantityKg: number
      outputEquivalentBags: number
      outputQuality: string
      outputSizeGrade: string
      sourceRawStockId: string
      originalPurchase?: {
        id: string
        purchaseNumber: string
        supplierName: string
        village: string
      } | null
    }
  }
  movements: TraceableStockMovement[]
  adjustments: TraceableStockAdjustmentInfo[]
  downstreamProcessings: TraceableProcessingRunInfo[]
  sales: TraceableSaleLineInfo[]
  reconciliation: {
    initialReceivedKg: number
    transfersNetKg: number
    consumedInProcessingKg: number
    soldInSalesKg: number
    adjustmentsNetKg: number
    expectedRemainingKg: number
    actualRemainingKg: number
    isBalanced: boolean
  }
  status: TraceabilityHealth
  statusLabel: string
  traceabilityGaps: string[]
}

export interface StockTraceabilityListItem {
  id: string
  variety: string
  quality: string | null
  sizeGrade: string | null
  status: StockState
  quantityKg: number
  equivalentBags: number
  referenceBagWeightKg?: number | null
  storageLocationName: string
  originType: 'PURCHASE' | 'PROCESSING' | 'UNLINKED'
  originReference: string
  originSupplierOrMill: string
  health: TraceabilityHealth
  healthLabel: string
  createdAt: Date
  updatedAt: Date
}

export interface AllStockTraceabilitySummary {
  lots: StockTraceabilityListItem[]
  stats: {
    totalLots: number
    fullyTraceableCount: number
    partiallyTraceableCount: number
    gapsCount: number
    totalRawKg: number
    totalProcessedKg: number
    totalHuskKg: number
  }
}

/**
 * 1. AUTHORITATIVE PURCHASE STOCK TRACEABILITY
 * Assembles the full traceability chain from Purchase through Raw Stock, Storage Movements,
 * Processing Runs, Outputs, Processed Lots, and Customer Sales.
 */
export async function getPurchaseStockTraceability(
  purchaseId: string,
  overrideTenantId?: string
): Promise<PurchaseStockTraceability | null> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const purchase = await db.purchase.findFirst({
    where: { id: purchaseId, tenantId },
    include: {
      supplier: true,
      broker: true,
      storageLocation: true,
      procurementTrip: {
        include: {
          expenses: true,
        },
      },
      stocks: {
        include: {
          storageLocation: true,
          movements: {
            include: {
              sourceLocation: true,
              destinationLocation: true,
            },
            orderBy: [{ movementDate: 'asc' }, { createdAt: 'asc' }],
          },
          adjustments: {
            orderBy: [{ adjustmentDate: 'asc' }, { createdAt: 'asc' }],
          },
          processings: {
            include: {
              externalMillContact: true,
              outputs: {
                include: {
                  storageLocation: true,
                  stocks: {
                    include: {
                      storageLocation: true,
                      movements: {
                        include: {
                          sourceLocation: true,
                          destinationLocation: true,
                        },
                      },
                      adjustments: true,
                      saleItems: {
                        include: {
                          storageLocation: true,
                          sale: {
                            include: {
                              customer: true,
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
            orderBy: { processingDate: 'asc' },
          },
          saleItems: {
            include: {
              storageLocation: true,
              sale: {
                include: {
                  customer: true,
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

  const isRawPurchase = purchase.stockState === 'RAW'
  const isAlreadyProcessed = purchase.stockState === 'PROCESSED'
  const refBagKg = Number(purchase.referenceBagWeightKg) || (isRawPurchase ? DEFAULT_REFERENCE_BAG_WEIGHT_KG : PROCESSED_REFERENCE_BAG_WEIGHT_KG)
  const purchasedWeightKg = Number(purchase.totalWeightKg)
  const equivalentBags = Number(purchase.equivalentBags)
  const totalAmount = Number(purchase.totalAmount)
  const amountPaid = Number(purchase.amountPaid)
  const amountDue = Number(purchase.amountDue)
  const ratePerBag = Number(purchase.ratePerBag)

  // 1. Stock Lots directly tied to this purchase
  let currentRemainingKg = 0
  let currentRemainingBags = 0
  let initialStockLotId: string | null = null

  const stockLots = purchase.stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)
    if (!initialStockLotId) initialStockLotId = s.id
    if (s.status === purchase.stockState) {
      currentRemainingKg += kg
      currentRemainingBags += bags
    }
    return {
      id: s.id,
      storageLocationName: s.storageLocation.name,
      quantityKg: kg,
      equivalentBags: bags,
      status: s.status,
      variety: s.variety,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }
  })

  // 2. Storage Movements for purchase lots
  const movements: TraceableStockMovement[] = []
  const adjustments: TraceableStockAdjustmentInfo[] = []
  const rawDirectSales: TraceableSaleLineInfo[] = []
  const processingRuns: TraceableProcessingRunInfo[] = []
  const allOutputs: TraceableOutputInfo[] = []
  const allLinkedSales: TraceableSaleLineInfo[] = []
  const traceabilityGaps: string[] = []

  let totalRawTransfersOutKg = 0
  const totalRawTransfersInKg = 0
  let totalRawProcessingConsumedKg = 0
  let totalRawDirectSalesKg = 0
  let totalRawAdjustmentsKg = 0

  let totalOutputProducedKg = 0
  let totalOutputSoldKg = 0
  let actualRemainingProcessedKg = 0

  for (const st of purchase.stocks) {
    // Collect movements
    for (const m of st.movements) {
      movements.push({
        id: m.id,
        movementDate: m.movementDate,
        sourceLocationId: m.sourceLocationId,
        sourceLocationName: m.sourceLocation.name,
        destinationLocationId: m.destinationLocationId,
        destinationLocationName: m.destinationLocation.name,
        quantityKg: Number(m.quantityKg),
        equivalentBags: Number(m.equivalentBags),
        variety: m.variety,
        quality: m.quality,
        sizeGrade: m.sizeGrade,
        status: m.status,
        reason: m.reason,
        userName: m.userName,
        stockId: m.stockId,
      })
      if (st.status === 'RAW') {
        totalRawTransfersOutKg += Number(m.quantityKg)
      }
    }

    // Collect adjustments
    for (const a of st.adjustments) {
      const adjKg = Number(a.quantityKg)
      adjustments.push({
        id: a.id,
        adjustmentDate: a.adjustmentDate,
        stockId: a.stockId,
        adjustmentType: a.adjustmentType,
        quantityKg: adjKg,
        equivalentBags: Number(a.equivalentBags),
        reason: a.reason,
        userName: a.userName,
      })
      if (st.status === 'RAW') {
        if (a.adjustmentType === 'INCREASE') totalRawAdjustmentsKg += adjKg
        else totalRawAdjustmentsKg -= adjKg
      }
    }

    // Direct Raw Sales (Chain 3: Purchase -> Raw Stock -> Raw Sale)
    for (const item of st.saleItems) {
      const soldKg = Number(item.quantityKg)
      const soldBags = Number(item.equivalentBags)
      const grossAmt = Number(item.amount)
      
      let retAmt = 0
      if (item.sale.returns) {
        for (const ret of item.sale.returns) {
          if (ret.saleItemId === item.id) {
            retAmt += Number(ret.deductedAmount || 0)
          }
        }
      }
      const netAmt = Math.max(0, grossAmt - retAmt)

      const lineInfo: TraceableSaleLineInfo = {
        saleId: item.sale.id,
        saleNumber: item.sale.saleNumber,
        saleDate: item.sale.saleDate,
        customerId: item.sale.customer.id,
        customerName: item.sale.customer.name,
        customerPhone: item.sale.customer.phone,
        saleType: 'RAW',
        variety: item.variety,
        quality: item.quality,
        sizeGrade: item.sizeGrade,
        quantityKg: soldKg,
        equivalentBags: soldBags,
        ratePerBag: Number(item.ratePerBag),
        grossAmount: grossAmt,
        returnedAmount: retAmt,
        netAmount: netAmt,
        paymentStatus: item.sale.paymentStatus,
        customerTotalPaid: Number(item.sale.amountPaid),
        customerTotalDue: Number(item.sale.amountDue),
        storageLocationName: item.storageLocation.name,
      }

      rawDirectSales.push(lineInfo)
      allLinkedSales.push(lineInfo)
      totalRawDirectSalesKg += soldKg
    }

    // Processings (Chain 1: Purchase -> Raw Stock -> Processing Run)
    for (const pr of st.processings) {
      const inputKg = Number(pr.inputQuantityKg)
      const inputBags = Number(pr.inputEquivalentBags)
      totalRawProcessingConsumedKg += inputKg

      const runOutputs: TraceableOutputInfo[] = []

      for (const out of pr.outputs) {
        const outKg = Number(out.quantityKg)
        const outBags = Number(out.equivalentBags)
        const isHusk = out.outputType === 'HUSK'
        const isHuskBelongingToUs = isHusk && pr.millType === 'OWN_MILL'

        totalOutputProducedKg += outKg

        let outRemainingKg = 0
        let outRemainingBags = 0
        let outSoldKg = 0
        let outSoldBags = 0
        let producedStockId: string | null = null
        const outputSales: TraceableSaleLineInfo[] = []

        for (const outStock of out.stocks) {
          producedStockId = outStock.id
          outRemainingKg += Number(outStock.quantityKg)
          outRemainingBags += Number(outStock.equivalentBags)

          for (const item of outStock.saleItems) {
            const sKg = Number(item.quantityKg)
            const sBags = Number(item.equivalentBags)
            const gross = Number(item.amount)
            let ret = 0
            if (item.sale.returns) {
              for (const r of item.sale.returns) {
                if (r.saleItemId === item.id) {
                  ret += Number(r.deductedAmount || 0)
                }
              }
            }
            const net = Math.max(0, gross - ret)

            const saleLine: TraceableSaleLineInfo = {
              saleId: item.sale.id,
              saleNumber: item.sale.saleNumber,
              saleDate: item.sale.saleDate,
              customerId: item.sale.customer.id,
              customerName: item.sale.customer.name,
              customerPhone: item.sale.customer.phone,
              saleType: 'PROCESSED',
              variety: item.variety,
              quality: item.quality,
              sizeGrade: item.sizeGrade,
              quantityKg: sKg,
              equivalentBags: sBags,
              ratePerBag: Number(item.ratePerBag),
              grossAmount: gross,
              returnedAmount: ret,
              netAmount: net,
              paymentStatus: item.sale.paymentStatus,
              customerTotalPaid: Number(item.sale.amountPaid),
              customerTotalDue: Number(item.sale.amountDue),
              storageLocationName: item.storageLocation.name,
            }

            outputSales.push(saleLine)
            allLinkedSales.push(saleLine)
            outSoldKg += sKg
            outSoldBags += sBags
            totalOutputSoldKg += sKg
          }
        }

        actualRemainingProcessedKg += outRemainingKg

        const outInfo: TraceableOutputInfo = {
          id: out.id,
          processingId: pr.id,
          outputType: out.outputType as 'KERNEL' | 'HUSK',
          quality: out.quality,
          sizeGrade: out.sizeGrade,
          quantityKg: outKg,
          equivalentBags: outBags,
          storageLocationId: out.storageLocationId,
          storageLocationName: out.storageLocation.name,
          isHuskBelongingToUs,
          stockLotId: producedStockId,
          remainingStockKg: outRemainingKg,
          remainingStockBags: outRemainingBags,
          soldKg: outSoldKg,
          soldBags: outSoldBags,
          sales: outputSales,
        }

        runOutputs.push(outInfo)
        allOutputs.push(outInfo)
      }

      processingRuns.push({
        id: pr.id,
        processingNumber: pr.processingNumber,
        processingDate: pr.processingDate,
        millType: pr.millType,
        externalMillName: pr.externalMillName || pr.externalMillContact?.name || null,
        externalMillContactId: pr.externalMillContactId,
        status: pr.status,
        inputQuantityKg: inputKg,
        inputEquivalentBags: inputBags,
        processingRatePerBag: pr.processingRatePerBag ? Number(pr.processingRatePerBag) : null,
        processingCost: pr.processingCost ? Number(pr.processingCost) : null,
        notes: pr.notes,
        sourceStockId: pr.sourceStockId,
        isCombinedRun: false,
        combinedPurchasesCount: 1,
        outputs: runOutputs,
      })
    }
  }

  // 3. Stock Reconciliation
  const expectedRemainingRawKg = Math.max(
    0,
    purchasedWeightKg - totalRawProcessingConsumedKg - totalRawDirectSalesKg + totalRawAdjustmentsKg
  )
  const isRawBalanced = Math.abs(currentRemainingKg - expectedRemainingRawKg) < 0.01
  const rawDifferenceKg = Math.round((currentRemainingKg - expectedRemainingRawKg) * 1000) / 1000

  const expectedRemainingProcessedKg = Math.max(0, totalOutputProducedKg - totalOutputSoldKg)
  const isProcessedBalanced = Math.abs(actualRemainingProcessedKg - expectedRemainingProcessedKg) < 0.01
  const processedDifferenceKg = Math.round((actualRemainingProcessedKg - expectedRemainingProcessedKg) * 1000) / 1000

  const reconciliation: TraceabilityReconciliation = {
    stockType: isAlreadyProcessed ? 'ALREADY_PROCESSED' : 'RAW',
    purchasedWeightKg,
    transfersOutKg: totalRawTransfersOutKg,
    transfersInKg: totalRawTransfersInKg,
    processingInputKg: totalRawProcessingConsumedKg,
    rawSalesKg: totalRawDirectSalesKg,
    adjustmentsKg: totalRawAdjustmentsKg,
    actualRemainingRawKg: currentRemainingKg,
    expectedRemainingRawKg,
    isRawBalanced,
    rawDifferenceKg,
    totalOutputProducedKg,
    totalOutputSoldKg,
    actualRemainingProcessedKg,
    expectedRemainingProcessedKg,
    isProcessedBalanced,
    processedDifferenceKg,
  }

  // 4. Data Quality Gaps & Status Assessment
  if (purchase.stocks.length === 0) {
    traceabilityGaps.push('No inventory stock lots linked to this purchase record.')
  }

  if (isRawPurchase && processingRuns.length === 0 && rawDirectSales.length === 0) {
    if (currentRemainingKg > 0) {
      traceabilityGaps.push('Raw stock is currently stored in godown, awaiting milling or sale.')
    } else {
      traceabilityGaps.push('Raw stock quantity is 0, but no processing run or sale is recorded.')
    }
  }

  for (const pr of processingRuns) {
    if (pr.outputs.length === 0) {
      traceabilityGaps.push(`Processing Run ${pr.processingNumber} has no recorded output grades.`)
    }
    if (pr.millType !== 'OWN_MILL') {
      traceabilityGaps.push(
        `Processing Run ${pr.processingNumber} was processed at ${pr.millType === 'MONTHLY_RENTED_MILL' ? 'Monthly Rented Mill' : 'External Mill'}. Per business rules, mill operator keeps husk (no business husk stock created).`
      )
    }
  }

  let status: TraceabilityHealth = 'FULLY_TRACEABLE'
  let statusLabel = 'Fully Traceable'
  let statusDescription = 'Complete traceability chain from purchase through inventory, processing, and sales.'

  if (traceabilityGaps.some((g) => g.includes('No inventory stock') || g.includes('quantity is 0, but no processing'))) {
    status = 'TRACEABILITY_GAPS'
    statusLabel = 'Traceability Gaps'
    statusDescription = 'Historical gaps detected: Some stock movements, milling links, or sales are missing.'
  } else if (
    (isRawPurchase && processingRuns.length === 0 && rawDirectSales.length === 0) ||
    (allOutputs.length > 0 && allLinkedSales.length === 0) ||
    !isRawBalanced ||
    !isProcessedBalanced
  ) {
    status = 'PARTIALLY_TRACEABLE'
    statusLabel = 'Partially Traceable'
    statusDescription = 'Stock is partially through the lifecycle (e.g. awaiting processing or currently unsold in godown).'
  }

  const purchaseHeader: TraceablePurchaseHeader = {
    id: purchase.id,
    purchaseNumber: purchase.purchaseNumber,
    purchaseDate: purchase.purchaseDate,
    supplierId: purchase.supplierId,
    supplierName: purchase.supplier.name,
    supplierPhone: purchase.supplier.phone,
    supplierLocation: purchase.supplier.location,
    village: purchase.village || purchase.supplier.location || 'Unknown Village',
    sourceType: purchase.sourceType,
    brokerId: purchase.brokerId,
    brokerName: purchase.broker?.name || null,
    variety: purchase.variety,
    quality: purchase.quality,
    sizeGrade: purchase.sizeGrade,
    stockState: purchase.stockState,
    totalWeightKg: purchasedWeightKg,
    referenceBagWeightKg: refBagKg,
    equivalentBags,
    ratePerBag,
    totalAmount,
    amountPaid,
    amountDue,
    paymentStatus: purchase.paymentStatus,
    sampleTested: purchase.sampleTested,
    kernelPercentage: purchase.kernelPercentage ? Number(purchase.kernelPercentage) : null,
    storageLocationId: purchase.storageLocationId,
    storageLocationName: purchase.storageLocation?.name || null,
    currentRemainingKg,
    currentRemainingBags,
    initialStockLotId,
  }

  return {
    purchase: purchaseHeader,
    stockLots,
    movements,
    adjustments,
    rawDirectSales,
    processingRuns,
    allOutputs,
    allLinkedSales,
    reconciliation,
    status,
    statusLabel,
    statusDescription,
    traceabilityGaps,
    isRawPurchase,
    isAlreadyProcessed,
    hasDirectRawSales: rawDirectSales.length > 0,
    hasProcessing: processingRuns.length > 0,
    hasSales: allLinkedSales.length > 0,
  }
}

/**
 * 2. AUTHORITATIVE STOCK LOT TRACEABILITY
 * Supports bidirectional traceability for any stock lot in any storage location:
 * Backwards: Stock Lot -> Processing Output -> Milling Run -> Raw Stock -> Farmer Purchase
 * Forwards: Stock Lot -> Godown Transfers -> Milling Input or Customer Sales
 */
export async function getStockLotTraceability(
  stockId: string,
  overrideTenantId?: string
): Promise<StockLotTraceability | null> {
  const tenantId = overrideTenantId || (await getTenantContext()).tenantId
  const stock = await db.stock.findFirst({
    where: { id: stockId, tenantId },
    include: {
      storageLocation: true,
      sourcePurchase: {
        include: {
          supplier: true,
        },
      },
      sourceProcessingOutput: {
        include: {
          processing: {
            include: {
              externalMillContact: true,
              sourceStock: {
                include: {
                  sourcePurchase: {
                    include: {
                      supplier: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      movements: {
        include: {
          sourceLocation: true,
          destinationLocation: true,
        },
        orderBy: [{ movementDate: 'asc' }, { createdAt: 'asc' }],
      },
      adjustments: {
        orderBy: [{ adjustmentDate: 'asc' }, { createdAt: 'asc' }],
      },
      processings: {
        include: {
          externalMillContact: true,
          outputs: {
            include: {
              storageLocation: true,
              stocks: {
                include: {
                  saleItems: {
                    include: {
                      storageLocation: true,
                      sale: {
                        include: {
                          customer: true,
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
        orderBy: { processingDate: 'asc' },
      },
      saleItems: {
        include: {
          storageLocation: true,
          sale: {
            include: {
              customer: true,
              returns: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!stock) return null

  const currentKg = Number(stock.quantityKg)
  const currentBags = Number(stock.equivalentBags)
  const traceabilityGaps: string[] = []

  // Origin determination
  let originType: 'PURCHASE' | 'PROCESSING_OUTPUT' | 'UNLINKED_HISTORICAL' = 'UNLINKED_HISTORICAL'
  let originTitle = 'Unlinked Stock Lot'
  let originDescription = 'Created without direct purchase or processing link in historical records.'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let purchaseOrigin: any = undefined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let processingOrigin: any = undefined

  if (stock.sourcePurchase) {
    originType = 'PURCHASE'
    originTitle = `Direct Purchase #${stock.sourcePurchase.purchaseNumber}`
    originDescription = `Sourced directly from ${stock.sourcePurchase.supplier.name} (${stock.sourcePurchase.village || stock.sourcePurchase.supplier.location || 'Origin'}) on ${stock.sourcePurchase.purchaseDate.toLocaleDateString('en-IN')}.`
    purchaseOrigin = {
      id: stock.sourcePurchase.id,
      purchaseNumber: stock.sourcePurchase.purchaseNumber,
      purchaseDate: stock.sourcePurchase.purchaseDate,
      supplierName: stock.sourcePurchase.supplier.name,
      supplierPhone: stock.sourcePurchase.supplier.phone,
      village: stock.sourcePurchase.village || stock.sourcePurchase.supplier.location || 'Unknown Village',
      totalWeightKg: Number(stock.sourcePurchase.totalWeightKg),
      ratePerBag: Number(stock.sourcePurchase.ratePerBag),
      totalAmount: Number(stock.sourcePurchase.totalAmount),
      paymentStatus: stock.sourcePurchase.paymentStatus,
    }
  } else if (stock.sourceProcessingOutput) {
    originType = 'PROCESSING_OUTPUT'
    const pr = stock.sourceProcessingOutput.processing
    const originalPurch = pr.sourceStock?.sourcePurchase
    originTitle = `Milling Run #${pr.processingNumber}`
    originDescription = `Produced at ${pr.externalMillName || (pr.millType === 'OWN_MILL' ? 'Own Mill' : pr.millType)} on ${pr.processingDate.toLocaleDateString('en-IN')}.`
    processingOrigin = {
      id: pr.id,
      processingNumber: pr.processingNumber,
      processingDate: pr.processingDate,
      millType: pr.millType,
      externalMillName: pr.externalMillName || pr.externalMillContact?.name || null,
      inputQuantityKg: Number(pr.inputQuantityKg),
      inputEquivalentBags: Number(pr.inputEquivalentBags),
      status: pr.status,
      outputQuantityKg: Number(stock.sourceProcessingOutput.quantityKg),
      outputEquivalentBags: Number(stock.sourceProcessingOutput.equivalentBags),
      outputQuality: stock.sourceProcessingOutput.quality,
      outputSizeGrade: stock.sourceProcessingOutput.sizeGrade,
      sourceRawStockId: pr.sourceStockId,
      originalPurchase: originalPurch
        ? {
            id: originalPurch.id,
            purchaseNumber: originalPurch.purchaseNumber,
            supplierName: originalPurch.supplier.name,
            village: originalPurch.village || originalPurch.supplier.location || 'Origin',
          }
        : null,
    }
  } else {
    traceabilityGaps.push('Historical stock record created without linked processing output or purchase origin.')
  }

  // Movements
  const movements: TraceableStockMovement[] = stock.movements.map((m) => ({
    id: m.id,
    movementDate: m.movementDate,
    sourceLocationId: m.sourceLocationId,
    sourceLocationName: m.sourceLocation.name,
    destinationLocationId: m.destinationLocationId,
    destinationLocationName: m.destinationLocation.name,
    quantityKg: Number(m.quantityKg),
    equivalentBags: Number(m.equivalentBags),
    variety: m.variety,
    quality: m.quality,
    sizeGrade: m.sizeGrade,
    status: m.status,
    reason: m.reason,
    userName: m.userName,
    stockId: m.stockId,
  }))

  // Adjustments
  const adjustments: TraceableStockAdjustmentInfo[] = stock.adjustments.map((a) => ({
    id: a.id,
    adjustmentDate: a.adjustmentDate,
    stockId: a.stockId,
    adjustmentType: a.adjustmentType,
    quantityKg: Number(a.quantityKg),
    equivalentBags: Number(a.equivalentBags),
    reason: a.reason,
    userName: a.userName,
  }))

  // Downstream Processings (if raw stock consumed in milling)
  let totalConsumedInProcessingKg = 0
  const downstreamProcessings: TraceableProcessingRunInfo[] = stock.processings.map((pr) => {
    const inKg = Number(pr.inputQuantityKg)
    totalConsumedInProcessingKg += inKg
    return {
      id: pr.id,
      processingNumber: pr.processingNumber,
      processingDate: pr.processingDate,
      millType: pr.millType,
      externalMillName: pr.externalMillName || pr.externalMillContact?.name || null,
      externalMillContactId: pr.externalMillContactId,
      status: pr.status,
      inputQuantityKg: inKg,
      inputEquivalentBags: Number(pr.inputEquivalentBags),
      processingRatePerBag: pr.processingRatePerBag ? Number(pr.processingRatePerBag) : null,
      processingCost: pr.processingCost ? Number(pr.processingCost) : null,
      notes: pr.notes,
      sourceStockId: pr.sourceStockId,
      isCombinedRun: false,
      combinedPurchasesCount: 1,
      outputs: pr.outputs.map((out) => ({
        id: out.id,
        processingId: pr.id,
        outputType: out.outputType as 'KERNEL' | 'HUSK',
        quality: out.quality,
        sizeGrade: out.sizeGrade,
        quantityKg: Number(out.quantityKg),
        equivalentBags: Number(out.equivalentBags),
        storageLocationId: out.storageLocationId,
        storageLocationName: out.storageLocation.name,
        isHuskBelongingToUs: out.outputType === 'HUSK' && pr.millType === 'OWN_MILL',
        stockLotId: out.stocks[0]?.id || null,
        remainingStockKg: out.stocks.reduce((sum, s) => sum + Number(s.quantityKg), 0),
        remainingStockBags: out.stocks.reduce((sum, s) => sum + Number(s.equivalentBags), 0),
        soldKg: 0,
        soldBags: 0,
        sales: [],
      })),
    }
  })

  // Sales fulfilled from this stock lot
  let totalSoldKg = 0
  const sales: TraceableSaleLineInfo[] = stock.saleItems.map((item) => {
    const sKg = Number(item.quantityKg)
    totalSoldKg += sKg
    const gross = Number(item.amount)
    let ret = 0
    if (item.sale.returns) {
      for (const r of item.sale.returns) {
        if (r.saleItemId === item.id) {
          ret += Number(r.deductedAmount || 0)
        }
      }
    }
    const net = Math.max(0, gross - ret)

    return {
      saleId: item.sale.id,
      saleNumber: item.sale.saleNumber,
      saleDate: item.sale.saleDate,
      customerId: item.sale.customer.id,
      customerName: item.sale.customer.name,
      customerPhone: item.sale.customer.phone,
      saleType: stock.status === 'RAW' ? 'RAW' : 'PROCESSED',
      variety: item.variety,
      quality: item.quality,
      sizeGrade: item.sizeGrade,
      quantityKg: sKg,
      equivalentBags: Number(item.equivalentBags),
      ratePerBag: Number(item.ratePerBag),
      grossAmount: gross,
      returnedAmount: ret,
      netAmount: net,
      paymentStatus: item.sale.paymentStatus,
      customerTotalPaid: Number(item.sale.amountPaid),
      customerTotalDue: Number(item.sale.amountDue),
      storageLocationName: item.storageLocation.name,
    }
  })

  // Stock Balance Reconciliation
  let initialReceivedKg = currentKg + totalConsumedInProcessingKg + totalSoldKg
  if (stock.sourcePurchase) {
    initialReceivedKg = Number(stock.sourcePurchase.totalWeightKg)
  } else if (stock.sourceProcessingOutput) {
    initialReceivedKg = Number(stock.sourceProcessingOutput.quantityKg)
  }

  let adjustmentsNetKg = 0
  for (const a of adjustments) {
    if (a.adjustmentType === 'INCREASE') adjustmentsNetKg += a.quantityKg
    else adjustmentsNetKg -= a.quantityKg
  }

  const expectedRemainingKg = Math.max(
    0,
    initialReceivedKg - totalConsumedInProcessingKg - totalSoldKg + adjustmentsNetKg
  )
  const isBalanced = Math.abs(currentKg - expectedRemainingKg) < 0.01

  let status: TraceabilityHealth = 'FULLY_TRACEABLE'
  let statusLabel = 'Fully Traceable'

  if (originType === 'UNLINKED_HISTORICAL') {
    status = 'TRACEABILITY_GAPS'
    statusLabel = 'Traceability Gaps'
  } else if (currentKg > 0 && totalConsumedInProcessingKg === 0 && totalSoldKg === 0) {
    status = 'PARTIALLY_TRACEABLE'
    statusLabel = 'Stored in Godown'
  }

  return {
    stock: {
      id: stock.id,
      variety: stock.variety,
      quality: stock.quality,
      sizeGrade: stock.sizeGrade,
      status: stock.status,
      quantityKg: currentKg,
      equivalentBags: currentBags,
      storageLocationId: stock.storageLocationId,
      storageLocationName: stock.storageLocation.name,
      createdAt: stock.createdAt,
      updatedAt: stock.updatedAt,
      notes: stock.notes,
    },
    origin: {
      type: originType,
      title: originTitle,
      description: originDescription,
      purchase: purchaseOrigin,
      processing: processingOrigin,
    },
    movements,
    adjustments,
    downstreamProcessings,
    sales,
    reconciliation: {
      initialReceivedKg,
      transfersNetKg: 0,
      consumedInProcessingKg: totalConsumedInProcessingKg,
      soldInSalesKg: totalSoldKg,
      adjustmentsNetKg,
      expectedRemainingKg,
      actualRemainingKg: currentKg,
      isBalanced,
    },
    status,
    statusLabel,
    traceabilityGaps,
  }
}

/**
 * 3. OVERVIEW LIST OF ALL STOCK LOTS WITH TRACEABILITY HEALTH
 */
export async function getAllStockTraceabilitySummary(options?: {
  status?: StockState | 'ALL'
  search?: string
  limit?: number
}): Promise<AllStockTraceabilitySummary> {
  const where: Record<string, unknown> = {}

  if (options?.status && options.status !== 'ALL') {
    where.status = options.status
  }

  if (options?.search && options.search.trim() !== '') {
    const term = options.search.trim()
    where.OR = [
      { variety: { contains: term, mode: 'insensitive' } },
      { quality: { contains: term, mode: 'insensitive' } },
      { sizeGrade: { contains: term, mode: 'insensitive' } },
      { storageLocation: { name: { contains: term, mode: 'insensitive' } } },
      { sourcePurchase: { purchaseNumber: { contains: term, mode: 'insensitive' } } },
      { sourceProcessingOutput: { processing: { processingNumber: { contains: term, mode: 'insensitive' } } } },
    ]
  }

  const { tenantId } = await getTenantContext()
  const stocks = await db.stock.findMany({
    where: { ...where, tenantId },
    include: {
      storageLocation: { select: { name: true } },
      sourcePurchase: {
        select: {
          id: true,
          purchaseNumber: true,
          supplier: { select: { name: true } },
        },
      },
      sourceProcessingOutput: {
        select: {
          id: true,
          processing: {
            select: {
              id: true,
              processingNumber: true,
              externalMillName: true,
              millType: true,
            },
          },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: options?.limit || 100,
  })

  let fullyTraceableCount = 0
  const partiallyTraceableCount = 0
  let gapsCount = 0
  let totalRawKg = 0
  let totalProcessedKg = 0
  let totalHuskKg = 0

  const items: StockTraceabilityListItem[] = stocks.map((s) => {
    const kg = Number(s.quantityKg)
    const bags = Number(s.equivalentBags)

    if (s.status === 'RAW') totalRawKg += kg
    else if (s.status === 'PROCESSED') totalProcessedKg += kg
    else if (s.status === 'HUSK') totalHuskKg += kg

    let originType: 'PURCHASE' | 'PROCESSING' | 'UNLINKED' = 'UNLINKED'
    let originReference = 'Historical Record'
    let originSupplierOrMill = 'Direct Stock'
    let health: TraceabilityHealth = 'TRACEABILITY_GAPS'
    let healthLabel = 'Traceability Gaps'

    if (s.sourcePurchase) {
      originType = 'PURCHASE'
      originReference = s.sourcePurchase.purchaseNumber
      originSupplierOrMill = s.sourcePurchase.supplier.name
      health = 'FULLY_TRACEABLE'
      healthLabel = 'Fully Traceable'
      fullyTraceableCount++
    } else if (s.sourceProcessingOutput) {
      originType = 'PROCESSING'
      const pr = s.sourceProcessingOutput.processing
      originReference = pr.processingNumber
      originSupplierOrMill = pr.externalMillName || (pr.millType === 'OWN_MILL' ? 'Own Mill' : pr.millType)
      health = 'FULLY_TRACEABLE'
      healthLabel = 'Fully Traceable'
      fullyTraceableCount++
    } else {
      gapsCount++
    }

    return {
      id: s.id,
      variety: s.variety,
      quality: s.quality,
      sizeGrade: s.sizeGrade,
      status: s.status,
      quantityKg: kg,
      equivalentBags: bags,
      referenceBagWeightKg: s.referenceBagWeightKg ? Number(s.referenceBagWeightKg) : (s.status === 'RAW' ? 43 : 50),
      storageLocationName: s.storageLocation.name,
      originType,
      originReference,
      originSupplierOrMill,
      health,
      healthLabel,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }
  })

  return {
    lots: items,
    stats: {
      totalLots: stocks.length,
      fullyTraceableCount,
      partiallyTraceableCount,
      gapsCount,
      totalRawKg: Math.round(totalRawKg * 1000) / 1000,
      totalProcessedKg: Math.round(totalProcessedKg * 1000) / 1000,
      totalHuskKg: Math.round(totalHuskKg * 1000) / 1000,
    },
  }
}
