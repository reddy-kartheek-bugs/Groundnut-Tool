import { checkRateLimit } from '@/lib/rate-limit'
import { AI_CONFIG, AI_SYSTEM_INSTRUCTION, AIProviderConfigurationError } from './config'
import { getLLMProvider } from './provider/factory'
import { executeAITool } from './tools/executor'
import { getAvailableTools } from './tools/registry'
import {
  AIToolContext,
  ChatMessage,
  LLMMessage,
  LLMResponse,
  SourceReference,
  ToolCallRecord,
} from './types'

export interface AskAssistantParams {
  messages: ChatMessage[]
  userMessage: string
  context: AIToolContext
}

export interface AskAssistantResult {
  message: ChatMessage
  toolCalls: ToolCallRecord[]
  sources: SourceReference[]
}

/**
 * Format structured tool output into a clean natural language summary if needed
 */
function formatToolOutputAsSummary(toolName: string, data: unknown): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any
  if (!d) return 'No data found for this inquiry.'

  if (toolName === 'getCurrentStock') {
    const s = d.summary
    return `### Current Stock Inventory
- **Total Stock:** ${s.actualTotalKg?.toLocaleString('en-IN')} KG (${(s.totalRawBags + s.totalProcessedBags).toFixed(1)} equiv. bags across ${s.lotCount} active lots)
- **Raw Stock:** ${s.totalRawKg?.toLocaleString('en-IN')} KG (${s.totalRawBags} bags)
- **Processed Stock:** ${s.totalProcessedKg?.toLocaleString('en-IN')} KG (${s.totalProcessedBags} bags)
${s.totalHuskKg > 0 ? `- **Husk Stock:** ${s.totalHuskKg?.toLocaleString('en-IN')} KG (${s.totalHuskBags} bags)\n` : ''}
*Actual weight in KG is the authoritative source of truth.*`
  }

  if (toolName === 'getCustomerReceivables') {
    const s = d.summary
    const debtors = (d.debtors || []).slice(0, 5)
    let text = `### Customer Receivables
- **Total Outstanding Receivables:** ₹${s.totalReceivable?.toLocaleString('en-IN')}
- **Active Debtors:** ${s.activeDebtorsCount} customers
- **Total Customer Credit Held:** ₹${s.totalCustomerCredit?.toLocaleString('en-IN')}\n\n`
    if (debtors.length > 0) {
      text += `**Top Outstanding Debtors:**\n`
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      debtors.forEach((deb: any) => {
        text += `- **${deb.customerName}** (${deb.location || 'Location unrecorded'}): ₹${deb.outstandingDue?.toLocaleString('en-IN')} due (${deb.salesCount} sales)\n`
      })
    }
    return text
  }

  if (toolName === 'getSupplierPayables') {
    const s = d.summary
    const supps = (d.suppliers || []).slice(0, 5)
    let text = `### Money To Pay (Liabilities)
- **Total Outstanding Liabilities:** ₹${s.totalPayable?.toLocaleString('en-IN')}
  - Trade Payables to Suppliers: ₹${s.totalSupplierDue?.toLocaleString('en-IN')} (${s.supplierCount} suppliers)
  - External Mill Processing Fees: ₹${s.totalMillDue?.toLocaleString('en-IN')} (${s.externalMillCount} mills)
  - Operating Expenses Due: ₹${s.totalExpenseDue?.toLocaleString('en-IN')}\n\n`
    if (supps.length > 0) {
      text += `**Top Suppliers to Pay:**\n`
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      supps.forEach((sup: any) => {
        text += `- **${sup.name}** (${sup.location || 'Village unrecorded'}): ₹${sup.outstandingDue?.toLocaleString('en-IN')} due\n`
      })
    }
    return text
  }

  if (toolName === 'getOverduePayments') {
    const s = d.summary
    const text = `### Payment Follow-ups & Overdue Items
- **Customer Receivables:** ${s.toReceiveOverdueCount} overdue, ${s.toReceiveDueTodayCount} due today (Total ₹${s.totalReceivableOutstanding?.toLocaleString('en-IN')})
- **Supplier Payables:** ${s.toPayOverdueCount} overdue, ${s.toPayDueTodayCount} due today (Total ₹${s.totalSupplierOutstanding?.toLocaleString('en-IN')})
- **Operating Expenses:** ${s.expensesOverdueCount} overdue, ${s.expensesDueTodayCount} due today (Total ₹${s.totalExpenseOutstanding?.toLocaleString('en-IN')})\n`
    return text
  }

  if (toolName === 'getPurchaseSummary') {
    const s = d.summary
    let text = `### Procurement Summary (${d.periodLabel || 'This Month'})
- **Total Purchased Weight:** ${s.totalWeightKg?.toLocaleString('en-IN')} KG (${s.totalEquivalentBags} bags)
- **Purchases Count:** ${s.purchaseCount} purchases from ${s.uniqueSuppliersCount} suppliers\n`
    if (s.totalAmount !== null && s.totalAmount !== undefined) {
      text += `- **Total Purchase Cost:** ₹${s.totalAmount?.toLocaleString('en-IN')} (Paid: ₹${s.totalPaid?.toLocaleString('en-IN')}, Due: ₹${s.totalDue?.toLocaleString('en-IN')})\n`
    }
    return text
  }

  if (toolName === 'getSalesSummary') {
    const s = d.summary
    let text = `### Sales Summary (${d.periodLabel || 'This Month'})
- **Total Net Weight Sold:** ${s.netWeightKg?.toLocaleString('en-IN')} KG (${s.netBags} bags)
- **Sales Count:** ${s.salesCount} sales invoices\n`
    if (s.netRevenue !== null && s.netRevenue !== undefined) {
      text += `- **Net Revenue:** ₹${s.netRevenue?.toLocaleString('en-IN')} (Collected: ₹${s.totalCollected?.toLocaleString('en-IN')}, Outstanding: ₹${s.totalOutstanding?.toLocaleString('en-IN')})\n`
    }
    return text
  }

  if (toolName === 'getProcessingSummary') {
    const s = d.summary
    return `### Processing & Decortication Summary
- **Total Runs:** ${s.runsCount}
- **Raw Input:** ${s.totalInputKg?.toLocaleString('en-IN')} KG (${s.totalInputBags} bags)
- **Total Output:** ${s.totalOutputKg?.toLocaleString('en-IN')} KG (${s.totalOutputBags} bags)
  - Kernels: ${s.totalKernelKg?.toLocaleString('en-IN')} KG
  - Husk: ${s.totalHuskKg?.toLocaleString('en-IN')} KG
*Husk is strictly owned for OWN_MILL runs only.*`
  }

  if (toolName === 'getRealizedProfit') {
    const s = d.summary
    if (!s) return d.message || 'Profitability details retrieved.'
    return `### Authoritative Realized Profit
- **Total Realized Profit:** ₹${s.totalRealizedProfit?.toLocaleString('en-IN')}
- **Realized Sales Revenue:** ₹${s.totalRealizedRevenue?.toLocaleString('en-IN')}
- **Procurement & Applicable Cost:** ₹${s.totalInvestment?.toLocaleString('en-IN')}
- **Evaluated Lots:** ${s.totalEvaluatedLots} (${s.completedLotsCount} completed, ${s.partiallySoldLotsCount} partially sold)
- **Estimated Remaining Stock Value:** ₹${s.totalEstimatedRemainingStockValue?.toLocaleString('en-IN')}

> **Important:** Realized profit only accounts for closed sales traced back to purchase lots. Estimated remaining stock value uses market prices and is NOT realized profit.`
  }

  if (toolName === 'getTasksDue') {
    const s = d.summary
    const tasks = (d.tasks || []).slice(0, 5)
    let text = `### Operations & Follow-up Tasks (${d.selectedView})
- **Today's Tasks:** ${s.todayCount}
- **Overdue Tasks:** ${s.overdueCount}
- **Upcoming Tasks:** ${s.upcomingCount}
- **Total Pending:** ${s.totalPending}\n\n`
    if (tasks.length > 0) {
      text += `**Immediate Action Items:**\n`
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tasks.forEach((t: any) => {
        text += `- **${t.title}** [${t.priority}] (Due: ${t.dueDate}${t.relatedContact ? `, Contact: ${t.relatedContact}` : ''})\n`
      })
    }
    return text
  }

  if (toolName === 'getUnsoldStockValue') {
    const s = d.summary
    return `### Unsold Inventory Market Valuation (As of ${d.asOfDate})
- **Total Unsold Stock:** ${s.totalUnsoldKg?.toLocaleString('en-IN')} KG (${s.totalUnsoldBags} bags across ${s.valuedLotsCount + s.unvaluedLotsCount} lots)
- **Valued Lots:** ${s.valuedLotsCount} (${s.valuedBags} bags with active market price)
- **Unvalued Lots:** ${s.unvaluedLotsCount} (${s.unvaluedBags} bags without market price)
- **Estimated Market Valuation Range:** ₹${s.estimatedMinValuation?.toLocaleString('en-IN')} – ₹${s.estimatedMaxValuation?.toLocaleString('en-IN')} (Midpoint: ₹${s.estimatedAvgValuation?.toLocaleString('en-IN')})

> **Note:** Market valuation is an estimate based on current market price ranges. It is NOT realized profit and NOT recorded revenue.`
  }

  // Phase 2 Tools Formatters
  if (toolName === 'getPurchaseProfitDetail') {
    if (d.mode === 'REPORT') {
      const s = d.summary
      return `### Purchase Lots Profitability Report (${d.period || 'All Lots'})
- **Total Evaluated Lots:** ${s.totalPurchasesEvaluated} (${s.completedCount} completed, ${s.partialCount} partial, ${s.unprocessedCount} unprocessed)
- **Total Purchase Volume:** ${s.totalPurchasedKg?.toLocaleString('en-IN')} KG (${s.totalPurchasedBags} bags)
- **Total Purchase Cost:** ₹${s.totalPurchaseCost?.toLocaleString('en-IN')}
- **Linked Trip & Procurement Costs:** ₹${s.totalProcurementTripCosts?.toLocaleString('en-IN')}
- **Total Investment Incurred:** ₹${s.totalInvestmentIncurred?.toLocaleString('en-IN')}
- **Realized Sales Revenue:** ₹${s.totalRealizedRevenue?.toLocaleString('en-IN')}
- **Realized Net Profit:** ₹${s.totalRealizedProfit?.toLocaleString('en-IN')}
- **Estimated Remaining Stock Value:** ₹${s.totalEstimatedRemainingStockValue?.toLocaleString('en-IN')} (Market benchmark)

> **Source:** Procurement & Profitability Ledger (Reports → Profitability).`
    }

    if (d.purchaseNumber) {
      const inv = d.investment
      const prof = d.profitability
      const stock = d.remainingStock
      return `### Purchase Lot Profitability: ${d.purchaseNumber}
- **Supplier:** ${d.supplier?.name} (${d.supplier?.village || 'Village unrecorded'}) | Date: ${d.purchaseDate}
- **Purchased:** ${d.purchaseQuantity?.weightKg?.toLocaleString('en-IN')} KG (${d.purchaseQuantity?.referenceBags} bags @ ₹${d.purchaseQuantity?.ratePerBag}/bag)
- **Total Investment Incurred:** ₹${inv?.totalInvestmentIncurred?.toLocaleString('en-IN')}
  - Base Purchase Cost: ₹${inv?.basePurchaseCost?.toLocaleString('en-IN')}
  - Linked Trip & Hamali Costs: ₹${inv?.linkedTripCosts?.toLocaleString('en-IN')}
  - Processing / External Mill Charges: ₹${inv?.processingCosts?.toLocaleString('en-IN')}
- **Traceable Sales Revenue:** ₹${prof?.realizedRevenue?.toLocaleString('en-IN')} (${d.sales?.totalSoldKg?.toLocaleString('en-IN')} KG sold)
- **Realized Net Profit:** ₹${prof?.realizedProfit?.toLocaleString('en-IN')} (${prof?.realizedMarginPercent ?? 0}% margin)
- **Remaining Stock:** ${stock?.remainingKg?.toLocaleString('en-IN')} KG (${stock?.remainingBags} bags, Est. Market Valuation: ₹${stock?.estimatedMarketValue?.toLocaleString('en-IN')})
- **Status:** ${prof?.status} (${prof?.statusReason})`
    }
  }

  if (toolName === 'getStockTraceability') {
    if (d.stockLotId) {
      return `### Stock Lot Traceability (#${d.stockLotId.slice(-6)})
- **Grade:** ${d.variety} ${d.quality || ''} ${d.sizeGrade || ''} (${d.status})
- **Current Quantity:** ${d.currentWeightKg?.toLocaleString('en-IN')} KG (${d.currentBags} bags) in **${d.currentGodown}**
- **Origin:** ${d.origin?.title} (${d.origin?.description})
${d.origin?.purchase ? `- Linked Purchase: ${d.origin.purchase.purchaseNumber} from ${d.origin.purchase.supplierName} on ${d.origin.purchase.purchaseDate}\n` : ''}
${d.origin?.processing ? `- Derived from Processing Run: ${d.origin.processing.id.slice(-6)} (${d.origin.processing.millType}) on ${d.origin.processing.date}\n` : ''}
- **Physical Movements:** ${d.movementsCount || 0} recorded movements
- **Status:** ${d.isAvailable ? 'In Active Stock' : 'Dispatched / Depleted'}`
    }

    if (d.mode === 'DIRECTORY') {
      return `### Sourced Groundnut Traceability Overview
- **Active Stock Lots:** ${d.totalLotsCount} lots (${d.traceableLotsCount} fully traceable to purchase origin)
- **Total Weight Tracked:** ${d.totalQuantityKg?.toLocaleString('en-IN')} KG
- **Raw Stock:** ${d.rawStockKg?.toLocaleString('en-IN')} KG | **Processed Stock:** ${d.processedStockKg?.toLocaleString('en-IN')} KG
> View complete audit trail under Inventory → Traceability.`
    }
  }

  if (toolName === 'getProcurementSummary') {
    const s = d.summary
    if (d.tripNumber) {
      const inc = d.operatingCostBreakdown
      const u = d.derivedUnitCosts
      return `### Procurement Trip: ${d.tripNumber} (${d.village || 'Field Sourcing'})
- **Trip Date:** ${d.tripDate} | Status: ${d.status}
- **Sourced Volume:** ${d.purchaseTotals?.totalWeightKg?.toLocaleString('en-IN')} KG (${d.purchaseTotals?.totalEquivalent43kgBags} bags across ${d.purchasesCount} farmer lots)
- **Purchase Groundnut Cost:** ₹${d.purchaseTotals?.totalPurchaseValue?.toLocaleString('en-IN')}
- **Trip Operating Costs:** ₹${inc?.totalOperatingCost?.toLocaleString('en-IN')}
  - Vehicle Rental: ₹${inc?.vehicleRental?.toLocaleString('en-IN')} (Fuel incl: ${d.inclusions?.fuelIncluded ? 'Yes' : 'No'}, Driver incl: ${d.inclusions?.driverIncluded ? 'Yes' : 'No'})
  - Fuel: ₹${inc?.fuel?.toLocaleString('en-IN')} | Driver: ₹${inc?.driver?.toLocaleString('en-IN')}
  - Hamali / Loading Wages: ₹${inc?.workerLoadingWages?.toLocaleString('en-IN')}
- **Operating Cost / KG:** ₹${u?.operatingCostPerKg}/kg (₹${u?.operatingCostPer43kgRefBag} per 43kg bag)
- **All-in Landed Cost / KG:** ₹${u?.allInLandedCostPerKg}/kg (₹${u?.allInLandedCostPer43kgRefBag} per 43kg bag)
- **Trip Operating Payables Status:** ${d.paymentStatus?.status} (Paid: ₹${d.paymentStatus?.totalPaid?.toLocaleString('en-IN')}, Due: ₹${d.paymentStatus?.totalOutstandingDue?.toLocaleString('en-IN')})`
    }

    return `### Sourcing & Procurement Trips Summary (${d.period})
- **Total Trips Conducted:** ${s?.totalTrips} (${s?.totalPurchasesCount} individual purchase transactions)
- **Total Volume Sourced:** ${s?.totalVolumeKg?.toLocaleString('en-IN')} KG (${s?.totalReferenceBags} ref bags)
- **Total Purchase Outlay:** ₹${s?.totalPurchaseValue?.toLocaleString('en-IN')}
- **Total Trip Operating Expenses:** ₹${s?.totalOperatingCost?.toLocaleString('en-IN')}
  - Vehicle & Transport: ₹${s?.costBreakdown?.vehicleCost?.toLocaleString('en-IN')}
  - Hamali / Labour Loading: ₹${s?.costBreakdown?.loadingWorkerHamaliCost?.toLocaleString('en-IN')}
  - Other Expenses: ₹${s?.costBreakdown?.otherExpenses?.toLocaleString('en-IN')}
- **Unit Trip Operating Cost:** ₹${s?.costPerKg}/kg (₹${s?.costPer43kgBag} per 43kg bag)
- **All-In Landed Sourcing Cost:** ₹${s?.allInLandedTotal?.toLocaleString('en-IN')}
- **Outstanding Trip Liabilities:** ₹${s?.totalOutstandingDue?.toLocaleString('en-IN')}`
  }

  if (toolName === 'getExpenseSummary') {
    const s = d.summary
    let text = `### Operating Expenses (${d.period})
- **Total Expenses Incurred:** ₹${s?.totalIncurred?.toLocaleString('en-IN')}
- **Total Cash Settled / Paid:** ₹${s?.totalPaid?.toLocaleString('en-IN')}
- **Outstanding Liabilities Due:** ₹${s?.totalOutstandingDue?.toLocaleString('en-IN')}
- **Expense Records:** ${s?.counts?.totalExpenses} (${s?.counts?.unpaidCount} unpaid, ${s?.counts?.partialCount} partial, ${s?.counts?.paidCount} paid)\n\n**Breakdown by Category:**\n`
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    d.byCategory?.forEach((c: any) => {
      text += `- **${c.label}:** Incurred ₹${c.amountIncurred?.toLocaleString('en-IN')} (Paid ₹${c.amountPaid?.toLocaleString('en-IN')}, Due ₹${c.amountDue?.toLocaleString('en-IN')})\n`
    })
    return text
  }

  if (toolName === 'getMarketPriceSummary') {
    if (d.mode === 'HISTORICAL') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const priceLines = (d.prices || []).slice(0, 5).map((p: any) => `- **${p.effectiveDate}** [${p.stockState}]: ${p.variety} ${p.quality} ${p.sizeGrade} → ₹${p.minPricePerBag} - ₹${p.maxPricePerBag}/bag`).join('\n')
      return `### Historical Groundnut Market Benchmark Prices
- **Recorded Benchmarks:** ${d.totalCount} entries
${priceLines}

> *Note: Market prices serve solely as benchmarks for balance sheet inventory valuation.*`
    }

    let text = `### Current Effective Market Benchmark Prices (As of ${d.asOfDate})
- **Active Price Grades:** ${d.pricesCount} configurations
`
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    d.prices?.forEach((p: any) => {
      text += `- **${p.variety} ${p.quality} (${p.sizeGrade || 'All Sizes'}):** ₹${p.minPricePerBag?.toLocaleString('en-IN')} – ₹${p.maxPricePerBag?.toLocaleString('en-IN')} per ${p.bagWeightReference} (Avg: ₹${p.avgPricePerBag?.toLocaleString('en-IN')})\n`
    })
    text += `\n> *Note: Market prices are configured by Administrators under Inventory → Market Prices for unsold inventory valuation.*`
    return text
  }

  if (toolName === 'getCustomerHistory') {
    if (d.customer) {
      const c = d.customer
      const s = d.summary
      return `### Customer Ledger & Commercial Profile: ${c.name}
- **Contact:** ${c.phone || 'Phone unrecorded'} | Location: ${c.location || 'Location unrecorded'}
- **Sales Volume:** ${s?.totalQuantityKg?.toLocaleString('en-IN')} KG (${s?.totalBags} bags across ${s?.totalSalesCount} invoices)
- **Gross Sales Amount:** ₹${s?.grossSalesValue?.toLocaleString('en-IN')}
- **Sales Returns Deducted:** ₹${s?.returnedStockValueDeducted?.toLocaleString('en-IN')}
- **Net Billable Total:** ₹${s?.netBillableAmount?.toLocaleString('en-IN')}
- **Total Collected:** ₹${s?.totalAmountPaid?.toLocaleString('en-IN')}
- **Outstanding Receivable:** ₹${s?.currentOutstandingReceivable?.toLocaleString('en-IN')}${s?.overdueAmount > 0 ? ` (Overdue: ₹${s?.overdueAmount?.toLocaleString('en-IN')})` : ''}
- **Last Sale:** ${s?.lastSaleDate || 'None'} | **Last Payment:** ${s?.lastPaymentDate || 'None'}

> *Oldest-first payment allocation and return value deductions are fully reconciled.*`
    }
  }

  if (toolName === 'getSupplierHistory') {
    if (d.supplier) {
      const s = d.supplier
      const sum = d.summary
      return `### Supplier Profile & Commercial History: ${s.name}
- **Type:** ${s.contactType} | Phone: ${s.phone || 'None'} | Origin: ${s.location || 'Unknown'}
- **Procured Volume:** ${sum?.totalQuantityKg?.toLocaleString('en-IN')} KG (${sum?.totalEquivalentBags} bags across ${sum?.totalPurchasesCount} purchases)
- **Total Purchase Value:** ₹${sum?.totalPurchaseValue?.toLocaleString('en-IN')}
- **Total Paid:** ₹${sum?.totalAmountPaid?.toLocaleString('en-IN')}
- **Current Outstanding Payable:** ₹${sum?.currentOutstandingPayable?.toLocaleString('en-IN')}
- **100g Sample Testing:** ${sum?.sampleTestedCount} tested lots (Avg Kernel Yield: ${sum?.averageKernelPercentage ? `${sum.averageKernelPercentage}%` : 'Not recorded'})
- **Villages Linked:** ${d.villagesSourced?.join(', ') || 'Origin recorded on contact'}`
    }
  }

  if (toolName === 'getProcessingAnalysis') {
    const s = d.summary
    if (d.processingId) {
      const inData = d.input
      const outData = d.outputSummary
      return `### Processing Run Details (#${d.processingId.slice(-6)})
- **Status:** ${d.status} | Date: ${d.processingDate}
- **Facility:** ${d.millFacilityNotice}
- **Input Groundnut:** ${inData?.quantityKg?.toLocaleString('en-IN')} KG (${inData?.equivalentBags} bags of ${inData?.variety}) from ${inData?.sourceStorageLocation}
${inData?.linkedPurchase ? `- Sourced from Purchase: ${inData.linkedPurchase.purchaseNumber} (${inData.linkedPurchase.supplierName})\n` : ''}
- **Output Results:**
  - Kernel Produced: ${outData?.kernelWeightKg?.toLocaleString('en-IN')} KG (${outData?.kernel50kgBags} bags @ 50 KG)
  - Husk Produced: ${outData?.huskWeightKg?.toLocaleString('en-IN')} KG (${outData?.huskOwnedByBusiness ? 'Owned by business stock' : 'Retained by mill operator; NOT business stock'})
  - Weight Loss / Waste: ${outData?.processWeightLossOrWasteKg} KG
${d.financials?.processingCost ? `- Milling Fee / Cost: ₹${d.financials.processingCost?.toLocaleString('en-IN')}\n` : ''}`
    }

    return `### Milling & Processing Analysis (${d.period || 'All Runs'})
- **Total Processing Runs:** ${s?.totalRuns}
- **Raw Input Processed:** ${s?.totalInputKg?.toLocaleString('en-IN')} KG (${s?.totalInputBags} bags)
- **Kernel Yield Produced:** ${s?.totalKernelKg?.toLocaleString('en-IN')} KG (${s?.totalKernelBags} standard 50kg bags)
- **Husk Output:** ${s?.totalHuskKg?.toLocaleString('en-IN')} KG
- **Husk Rule Status:** ${s?.huskRuleEnforced}`
  }

  if (toolName === 'getPaymentHistory') {
    const s = d.summary
    return `### Payment Cashflow History
- **Total Transactions:** ${s?.totalPaymentsCount}
- **Total Movement:** ₹${s?.totalAmountVolume?.toLocaleString('en-IN')}
- **Customer Collections (Inflow):** ₹${s?.customerCollectionsInflow?.toLocaleString('en-IN')}
- **Supplier Payouts (Outflow):** ₹${s?.supplierPaymentsOutflow?.toLocaleString('en-IN')}
- **Operating Expense Payments:** ₹${s?.expensePaymentsOutflow?.toLocaleString('en-IN')}
- **Worker Wages Paid:** ₹${s?.workerWagePaymentsOutflow?.toLocaleString('en-IN')}
- **Net Cash Movement:** ₹${s?.netCashflowMovement?.toLocaleString('en-IN')}

> *Cash payments track actual liquidity movements and are strictly separate from accrual profitability.*`
  }

  if (toolName === 'getBusinessComparison') {
    const p1 = d.period1
    const p2 = d.period2
    let text = `### Business Performance Comparison: ${p1?.label} vs ${p2?.label}

| Metric | ${p1?.label} | ${p2?.label} | Absolute Change | % Change | Trend |
| :--- | :--- | :--- | :--- | :--- | :--- |
`
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    d.metrics?.forEach((m: any) => {
      const pctStr = m.percentageChange !== null ? `${m.percentageChange > 0 ? '+' : ''}${m.percentageChange}%` : 'N/A'
      const diffStr = `${m.absoluteDifference > 0 ? '+' : ''}${m.absoluteDifference.toLocaleString('en-IN')} ${m.unit}`
      const trendIcon = m.trend === 'UP' ? '📈 UP' : m.trend === 'DOWN' ? '📉 DOWN' : '➖ FLAT'
      text += `| **${m.metric}** | ${m.period1Value.toLocaleString('en-IN')} ${m.unit} | ${m.period2Value.toLocaleString('en-IN')} ${m.unit} | ${diffStr} | ${pctStr} | ${trendIcon} |\n`
    })

    text += `\n> **Key Trend Observations:** Net Sales: **${d.analyticalObservations?.salesRevenueTrend}**, Sales Volume: **${d.analyticalObservations?.salesVolumeTrend}**, Realized Profit: **${d.analyticalObservations?.profitTrend}**, Operating Expenses: **${d.analyticalObservations?.expenseTrend}**.`
    return text
  }

  return JSON.stringify(d, null, 2)
}

/**
 * Orchestrates conversation turns, LLM invocations, rate-limiting, and authorized tool calling.
 */
export async function askAssistant(params: AskAssistantParams): Promise<AskAssistantResult> {
  const { messages, userMessage, context } = params

  // 1. Rate Limiting Check: 15 AI requests per minute per user (protects Gemini free tier 15 RPM)
  const rateLimitKey = `ai_user_${context.userId}`
  const limitStatus = checkRateLimit(rateLimitKey, {
    maxAttempts: 15,
    windowMs: 60 * 1000,
    incrementOnCheck: true,
  })
  if (!limitStatus.allowed) {
    throw new Error(
      `AI Assistant rate limit reached. Please wait ${limitStatus.retryAfterSec || 30} seconds before asking another question.`
    )
  }

  // 2. Validate user message
  const trimmed = (userMessage || '').trim()
  if (!trimmed) {
    throw new Error('Message cannot be empty.')
  }
  if (trimmed.length > 1000) {
    throw new Error('Message is too long (maximum 1,000 characters).')
  }

  // 3. Prepare approved tools for the caller's role
  const availableTools = getAvailableTools(context.userRole)

  // 4. Build conversational history (keep last maxConversationTurns)
  const historySlice = messages.slice(-AI_CONFIG.maxConversationTurns)
  const llmMessages: LLMMessage[] = historySlice.map((m) => ({
    role: m.role,
    content: m.content,
  }))
  llmMessages.push({ role: 'user', content: trimmed })

  // 5. Get LLM Provider
  const provider = getLLMProvider()

  const executedToolCalls: ToolCallRecord[] = []
  const sources: SourceReference[] = []
  let finalContent = ''

  // 6. Tool execution loop (up to maxToolExecutionLoops)
  for (let loop = 0; loop < AI_CONFIG.maxToolExecutionLoops; loop++) {
    let response: LLMResponse
    try {
      response = await provider.chat({
        messages: llmMessages,
        tools: availableTools,
        systemInstruction: AI_SYSTEM_INSTRUCTION,
      })
    } catch (err) {
      if (err instanceof AIProviderConfigurationError) {
        finalContent = `> ⚠️ **AI Provider Configuration Notice**\n> *${err.message}*`
        break
      }
      // If we already successfully executed tool(s) in this interaction, but the subsequent
      // synthesis LLM call hit a rate limit or network issue, fallback gracefully to the
      // authoritative domain tool summary so the user is never stranded with an error.
      if (executedToolCalls.length > 0 && finalContent) {
        console.warn('[askAssistant] Synthesis LLM call hit rate limit, using verified tool summary.')
        break
      }
      throw err
    }

    if (response.functionCalls && response.functionCalls.length > 0) {
      for (const call of response.functionCalls) {
        const { result, record } = await executeAITool(call.name, call.args, context)
        executedToolCalls.push(record)

        if (result.source) {
          // Avoid duplicate source links
          if (!sources.some((s) => s.route === result.source!.route)) {
            sources.push(result.source)
          }
        }

        // Format tool data for the LLM
        let resultSummary = ''
        if (result.success && result.data) {
          resultSummary = formatToolOutputAsSummary(call.name, result.data)
        } else {
          resultSummary = `Tool Error: ${result.error || 'Failed to retrieve data.'}`
        }

        // Cache the verified summary as fallback answer in case subsequent synthesis encounters rate limits
        if (!finalContent) {
          finalContent = resultSummary
        } else if (response.isMock) {
          finalContent += `\n\n${resultSummary}`
        }

        llmMessages.push({
          role: 'assistant',
          content: `Called tool: ${call.name}\n${resultSummary}`,
          functionCall: {
            name: call.name,
            args: call.args,
          },
        })

        llmMessages.push({
          role: 'tool',
          name: call.name,
          content: resultSummary,
          functionResponse: {
            name: call.name,
            response: (result.data as Record<string, unknown>) || { error: result.error },
          },
        })
      }
    } else if (response.content) {
      finalContent = response.content
      break
    } else {
      break
    }
  }

  if (!finalContent) {
    if (executedToolCalls.length > 0) {
      const lastCall = executedToolCalls[executedToolCalls.length - 1]
      finalContent = formatToolOutputAsSummary(lastCall.toolName, lastCall.result)
    } else {
      finalContent = "I couldn't find a direct answer to your question. Please try asking about your stock, receivables, payables, purchases, sales, or tasks."
    }
  }

  const assistantMessage: ChatMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    role: 'assistant',
    content: finalContent,
    createdAt: new Date().toISOString(),
    toolCalls: executedToolCalls.length > 0 ? executedToolCalls : undefined,
    sources: sources.length > 0 ? sources : undefined,
  }

  return {
    message: assistantMessage,
    toolCalls: executedToolCalls,
    sources,
  }
}
