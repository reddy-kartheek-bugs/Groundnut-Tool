import { getSession } from '@/lib/auth'
import {
  getPurchasesReport,
  getProcurementTripCostReport,
  getSupplierReport,
  getVillageProcurementReport,
  getSalesReport,
  getCustomerReceivablesReport,
  getRawStockReport,
  getProcessedStockReport,
  getStockMovementReport,
  getProcessingReport,
  getProcessingOutputReport,
  getExpensesReport,
  getPayablesReport,
  getPurchasePaymentReport,
  getSalesPaymentReport,
  getProfitReport,
  getUnsoldStockValuationReport,
} from '@/modules/reporting/queries'
import { getPurchaseProfitabilityReport } from '@/modules/procurement/profitability'
import { getAllStockTraceabilitySummary } from '@/modules/inventory/traceability'
import { ReportPeriod } from '@/modules/reporting/types'
import { PaymentStatus, SourceType, StockState, MillType, ProcessingStatus, ExpenseCategory } from '@prisma/client'

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return ''
  let str = String(val)

  // Neutralize CSV formula injection (CWE-1236)
  if (/^[=+@\-\t\r]/.test(str)) {
    str = `'${str}`
  }

  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function rowToCsv(cells: unknown[]): string {
  return cells.map(escapeCsvCell).join(',')
}

export async function GET(request: Request) {
  const session = await getSession()
  if (!session) {
    return new Response('Unauthorized: Authentication required to export reports', { status: 401 })
  }
  if (!session.tenantId || session.tenantRole !== 'ADMIN') {
    return new Response('Forbidden: Admin access required to export reports', { status: 403 })
  }

  const searchParams = new URL(request.url).searchParams
  const tab = (searchParams.get('tab') || 'PURCHASES').toUpperCase()
  const period = (searchParams.get('period') || 'ALL_TIME') as ReportPeriod
  const startDate = searchParams.get('startDate') || undefined
  const endDate = searchParams.get('endDate') || undefined
  const supplierId = searchParams.get('supplierId') || undefined
  const customerId = searchParams.get('customerId') || undefined
  const village = searchParams.get('village') || undefined
  const storageLocationId = searchParams.get('storageLocationId') || undefined
  const variety = searchParams.get('variety') || undefined
  const quality = searchParams.get('quality') || undefined
  const paymentStatus = (searchParams.get('paymentStatus') || 'ALL') as PaymentStatus | 'ALL'
  const millType = (searchParams.get('millType') || 'ALL') as MillType | 'ALL'
  const category = (searchParams.get('category') || 'ALL') as ExpenseCategory | 'ALL'
  const status = (searchParams.get('status') || 'ALL') as ProcessingStatus | 'ALL'
  const paymentMethod = searchParams.get('paymentMethod') || undefined
  const payableType = (searchParams.get('payableType') || 'ALL') as 'ALL' | 'TRADE_SUPPLIER' | 'EXTERNAL_MILL' | 'OPERATING_EXPENSE'
  const sourceType = (searchParams.get('sourceType') || 'ALL') as SourceType | 'ALL'
  const stockState = (searchParams.get('stockState') || 'ALL') as StockState | 'ALL'

  const lines: string[] = []
  const todayStr = new Date().toISOString().split('T')[0]
  let filename = `groundnut_${tab.toLowerCase()}_${todayStr}.csv`

  switch (tab) {
    case 'PURCHASES': {
      const data = await getPurchasesReport({
        period,
        startDate,
        endDate,
        supplierId,
        sourceType,
        stockState,
        paymentStatus,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PURCHASE REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Purchases:', data.totals.purchasesCount,
        'Total KG:', data.totals.totalKg,
        'Total Bags (43kg):', data.totals.totalBags,
        'Total Amount (Rs):', data.totals.totalAmount,
        'Paid (Rs):', data.totals.amountPaid,
        'Due (Rs):', data.totals.amountDue,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Purchase Date',
        'Purchase ID',
        'Supplier Name',
        'Source Type',
        'Broker',
        'Variety',
        'Stock State',
        'Quality Grade',
        'Actual Weight (KG)',
        'Reference Bags (43kg)',
        'Rate / Bag (Rs)',
        'Purchase Amount (Rs)',
        'Amount Paid (Rs)',
        'Amount Due (Rs)',
        'Payment Status',
      ]))
      for (const row of data.purchases) {
        lines.push(rowToCsv([
          new Date(row.purchaseDate).toISOString().split('T')[0],
          row.purchaseNumber,
          row.supplierName,
          row.sourceType,
          row.brokerName || 'N/A',
          row.variety,
          row.stockState,
          row.qualityGrade || 'Standard',
          row.totalWeightKg,
          row.equivalentBags,
          row.ratePerBag,
          row.totalAmount,
          row.amountPaid,
          row.amountDue,
          row.paymentStatus,
        ]))
      }
      break
    }

    case 'TRIP_COSTS':
    case 'PROCUREMENT_TRIP': {
      filename = `groundnut_procurement_trips_${todayStr}.csv`
      const data = await getProcurementTripCostReport({
        period,
        startDate,
        endDate,
        village,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PROCUREMENT TRIP REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Trips:', data.totals.tripsCount,
        'Purchases Count:', data.totals.totalPurchasesCount,
        'Physical Bags:', data.totals.totalPhysicalBags || 0,
        'Total Weight (KG):', data.totals.totalWeightKg,
        'Total Bags (43kg):', data.totals.totalReferenceBags,
        'Purchase Value (Rs):', data.totals.totalPurchaseValue,
        'Trip Operating Cost (Rs):', data.totals.totalTripCost,
        'Outstanding Trip Due (Rs):', data.totals.totalOutstandingDue,
        'Overall Cost / KG (Rs):', data.totals.overallCostPerKg,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Trip Date',
        'Trip Number',
        'Village / Location',
        'Vehicle',
        'Driver',
        'Physical Bags',
        'Total Weight (KG)',
        'Avg Bag Wt (KG)',
        'Ref Bags (43kg)',
        'Purchase Value (Rs)',
        'Vehicle Cost (Rs)',
        'Worker Cost (Rs)',
        'Other Cost (Rs)',
        'Total Trip Cost (Rs)',
        'Cost / KG (Rs)',
        'Outstanding Due (Rs)',
      ]))
      for (const row of data.trips) {
        lines.push(rowToCsv([
          new Date(row.tripDate).toISOString().split('T')[0],
          row.tripNumber,
          row.village || 'N/A',
          row.vehicle || 'N/A',
          row.driver || 'N/A',
          row.totalPhysicalBags || 0,
          row.totalWeightKg,
          row.avgPhysicalBagWeightKg || 0,
          row.totalReferenceBags,
          row.totalPurchaseValue,
          row.vehicleCost,
          row.workerCost,
          row.otherCost,
          row.totalTripCost,
          row.costPerKg,
          row.outstandingDue,
        ]))
      }
      break
    }

    case 'SUPPLIERS': {
      filename = `groundnut_suppliers_${todayStr}.csv`
      const data = await getSupplierReport({
        period,
        startDate,
        endDate,
        village,
        supplierId,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - SUPPLIER / FARMER REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Suppliers:', data.totals.suppliersCount,
        'Total Purchases:', data.totals.totalPurchases,
        'Total KG:', data.totals.totalWeightKg,
        'Total Bags (43kg):', data.totals.totalReferenceBags,
        'Total Amount (Rs):', data.totals.totalAmount,
        'Total Paid (Rs):', data.totals.amountPaid,
        'Total Due (Rs):', data.totals.amountDue,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Supplier Name',
        'Village',
        'Contact Type',
        'Phone',
        'Purchases Count',
        'Total Purchased (KG)',
        'Total Bags (43kg)',
        'Total Purchase Value (Rs)',
        'Total Paid (Rs)',
        'Outstanding Due (Rs)',
        'Avg Rate / Bag (Rs)',
        '100g Sample Yield (%)',
        'Sample Tests Conducted',
        'Last Purchase Date',
      ]))
      for (const row of data.suppliers) {
        lines.push(rowToCsv([
          row.supplierName,
          row.village || 'Unknown / Not recorded',
          row.contactType,
          row.phone || 'N/A',
          row.purchasesCount,
          row.totalWeightKg,
          row.totalReferenceBags,
          row.totalAmount,
          row.amountPaid,
          row.amountDue,
          row.averageRatePerBag > 0 ? row.averageRatePerBag : 'N/A',
          row.averageKernelPercentage !== null ? `${row.averageKernelPercentage.toFixed(1)}%` : 'N/A',
          row.sampleTestedCount,
          row.lastPurchaseDate ? new Date(row.lastPurchaseDate).toISOString().split('T')[0] : 'N/A',
        ]))
      }
      break
    }

    case 'VILLAGES': {
      filename = `groundnut_villages_${todayStr}.csv`
      const data = await getVillageProcurementReport({
        period,
        startDate,
        endDate,
        village,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - VILLAGE PROCUREMENT REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Villages:', data.totals.villagesCount,
        'Suppliers Count:', data.totals.suppliersCount,
        'Purchases Count:', data.totals.purchasesCount,
        'Total KG:', data.totals.totalWeightKg,
        'Total Bags (43kg):', data.totals.totalReferenceBags,
        'Total Purchase Value (Rs):', data.totals.totalPurchaseValue,
        'Trips Count:', data.totals.tripsCount,
        'Trip Operating Cost (Rs):', data.totals.totalTripOperatingCost,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Village Name',
        'Trips Count',
        'Farmers / Suppliers Count',
        'Purchases Count',
        'Total Weight (KG)',
        'Total Bags (43kg)',
        'Total Purchase Value (Rs)',
        'Avg Rate / Bag (Rs)',
        'Avg Cracking Yield (%)',
        'Trip Operating Cost (Rs)',
      ]))
      for (const row of data.villages) {
        lines.push(rowToCsv([
          row.village || 'Unknown / Not recorded',
          row.tripsCount,
          row.suppliersCount,
          row.purchasesCount,
          row.totalWeightKg,
          row.totalReferenceBags,
          row.totalPurchaseValue,
          row.averageRatePerBag > 0 ? row.averageRatePerBag : 'N/A',
          row.averageSampleKernelPercentage !== null ? `${row.averageSampleKernelPercentage.toFixed(1)}%` : 'N/A',
          row.totalTripOperatingCost,
        ]))
      }
      break
    }

    case 'SALES': {
      const data = await getSalesReport({
        period,
        startDate,
        endDate,
        customerId,
        paymentStatus,
        quality,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - SALES REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Sales Count:', data.totals.salesCount,
        'Gross KG Sold:', data.totals.grossKg,
        'Returned KG:', data.totals.returnedKg,
        'Net KG Sold:', data.totals.totalKg,
        'Net Bags (50kg):', data.totals.totalBags,
        'Net Revenue (Rs):', data.totals.totalAmount,
        'Collected (Rs):', data.totals.amountReceived,
        'Receivable (Rs):', data.totals.amountDue,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Sale Date',
        'Sale Number',
        'Customer Name',
        'Variety',
        'Grades Summary',
        'Total Weight (KG)',
        'Total Bags (50kg)',
        'Gross Amount (Rs)',
        'Returned Amount (Rs)',
        'Net Amount (Rs)',
        'Amount Paid (Rs)',
        'Amount Due (Rs)',
        'Payment Status',
      ]))
      for (const row of data.sales) {
        lines.push(rowToCsv([
          new Date(row.saleDate).toISOString().split('T')[0],
          row.saleNumber,
          row.customerName,
          row.variety,
          row.gradesSummary,
          row.totalWeightKg,
          row.totalBags,
          row.grossAmount,
          row.returnedAmount,
          row.totalAmount,
          row.amountPaid,
          row.amountDue,
          row.paymentStatus,
        ]))
      }
      break
    }

    case 'CUSTOMER_RECEIVABLES': {
      filename = `groundnut_customer_receivables_${todayStr}.csv`
      const data = await getCustomerReceivablesReport({
        customerId,
        paymentStatus,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - CUSTOMER RECEIVABLES REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Customers Count:', data.totals.customersCount,
        'Total Sales Count:', data.totals.totalSalesCount,
        'Net Sales Value (Rs):', data.totals.netAmount,
        'Total Collected (Rs):', data.totals.amountPaid,
        'Total Outstanding Receivable (Rs):', data.totals.amountDue,
        'Overdue Amount (Rs):', data.totals.overdueAmount,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Customer Name',
        'Phone',
        'Village / Location',
        'Sales Count',
        'Actual Weight (KG)',
        'Total Bags (50kg)',
        'Gross Sales (Rs)',
        'Returns Deducted (Rs)',
        'Net Billable (Rs)',
        'Total Paid (Rs)',
        'Outstanding Receivable (Rs)',
        'Overdue Amount (Rs)',
        'Payment Status',
        'Last Sale Date',
        'Last Payment Date',
      ]))
      for (const row of data.customers) {
        lines.push(rowToCsv([
          row.customerName,
          row.phone || 'N/A',
          row.village || 'N/A',
          row.salesCount,
          row.totalWeightKg,
          row.totalBags,
          row.grossAmount,
          row.returnedAmount,
          row.netAmount,
          row.amountPaid,
          row.amountDue,
          row.overdueAmount,
          row.paymentStatus,
          row.lastSaleDate ? new Date(row.lastSaleDate).toISOString().split('T')[0] : 'N/A',
          row.lastPaymentDate ? new Date(row.lastPaymentDate).toISOString().split('T')[0] : 'N/A',
        ]))
      }
      break
    }

    case 'RAW_STOCK': {
      filename = `groundnut_raw_stock_${todayStr}.csv`
      const data = await getRawStockReport({
        storageLocationId,
        variety,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - RAW STOCK REPORT']))
      lines.push(rowToCsv(['Note: Estimated market valuation based on active market prices. Not realized cash profit.']))
      lines.push(rowToCsv(['Generated:', todayStr]))
      lines.push(rowToCsv([
        'Lots Count:', data.totals.lotsCount,
        'Total Actual KG:', data.totals.totalKg,
        'Ref Bags (43kg):', data.totals.totalBags,
        'Estimated Min Value (Rs):', data.totals.totalMinValuation,
        'Estimated Max Value (Rs):', data.totals.totalMaxValuation,
        'Estimated Avg Value (Rs):', data.totals.totalAvgValuation,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Godown / Location',
        'Variety',
        'Quality',
        'Quantity (KG)',
        'Ref Bags (43kg)',
        'Source Purchase',
        'Supplier Name',
        'Village',
        'Processing Status',
        'Market Price Min (Rs/bag)',
        'Market Price Max (Rs/bag)',
        'Estimated Min Value (Rs)',
        'Estimated Max Value (Rs)',
        'Estimated Avg Value (Rs)',
      ]))
      for (const row of data.lots) {
        lines.push(rowToCsv([
          row.storageLocationName,
          row.variety,
          row.quality || 'Standard',
          row.quantityKg,
          row.equivalentBags,
          row.sourcePurchaseNumber || 'N/A',
          row.supplierName || 'N/A',
          row.village || 'N/A',
          row.processingStatus,
          row.marketPriceRange?.min ?? 'Unavailable',
          row.marketPriceRange?.max ?? 'Unavailable',
          row.estimatedValuation?.min ?? 'Unavailable',
          row.estimatedValuation?.max ?? 'Unavailable',
          row.estimatedValuation?.avg ?? 'Unavailable',
        ]))
      }
      break
    }

    case 'PROCESSED_STOCK': {
      filename = `groundnut_processed_stock_${todayStr}.csv`
      const data = await getProcessedStockReport({
        storageLocationId,
        variety,
        quality,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PROCESSED STOCK REPORT']))
      lines.push(rowToCsv(['Note: Estimated market valuation based on active market prices. Not realized cash profit.']))
      lines.push(rowToCsv(['Generated:', todayStr]))
      lines.push(rowToCsv([
        'Lots Count:', data.totals.lotsCount,
        'Total Actual KG:', data.totals.totalKg,
        'Ref Bags (50kg):', data.totals.totalBags,
        'Estimated Min Value (Rs):', data.totals.totalMinValuation,
        'Estimated Max Value (Rs):', data.totals.totalMaxValuation,
        'Estimated Avg Value (Rs):', data.totals.totalAvgValuation,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Godown / Location',
        'Variety',
        'Quality',
        'Size Grade',
        'Quantity (KG)',
        'Ref Bags (50kg)',
        'Processing Run',
        'Original Purchase',
        'Original Supplier',
        'Market Price Min (Rs/bag)',
        'Market Price Max (Rs/bag)',
        'Estimated Min Value (Rs)',
        'Estimated Max Value (Rs)',
        'Estimated Avg Value (Rs)',
      ]))
      for (const row of data.lots) {
        lines.push(rowToCsv([
          row.storageLocationName,
          row.variety,
          row.quality || 'Standard',
          row.sizeGrade || 'Standard',
          row.quantityKg,
          row.equivalentBags,
          row.sourceProcessingRunNumber || 'N/A',
          row.originalPurchaseNumber || 'N/A',
          row.originalSupplierName || 'N/A',
          row.marketPriceRange?.min ?? 'Unavailable',
          row.marketPriceRange?.max ?? 'Unavailable',
          row.estimatedValuation?.min ?? 'Unavailable',
          row.estimatedValuation?.max ?? 'Unavailable',
          row.estimatedValuation?.avg ?? 'Unavailable',
        ]))
      }
      break
    }

    case 'STOCK_MOVEMENT': {
      filename = `groundnut_stock_movements_${todayStr}.csv`
      const data = await getStockMovementReport({
        period,
        startDate,
        endDate,
        storageLocationId,
        variety,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - STOCK MOVEMENT REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Movements:', data.totals.movementsCount,
        'Total KG Moved:', data.totals.totalKgMoved,
        'Total Bags Moved:', data.totals.totalBagsMoved,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Movement Date',
        'State',
        'Variety',
        'Quality',
        'Size Grade',
        'Quantity (KG)',
        'Equivalent Bags',
        'Source Location',
        'Destination Location',
        'Moved By User',
        'Reason / Reference',
      ]))
      for (const row of data.movements) {
        lines.push(rowToCsv([
          new Date(row.movementDate).toISOString().split('T')[0],
          row.status,
          row.variety,
          row.quality || 'Standard',
          row.sizeGrade || 'Standard',
          row.quantityKg,
          row.equivalentBags,
          row.sourceLocationName || 'External / Initial',
          row.destinationLocationName || 'External / Consumed',
          row.userName || 'System',
          row.reason || 'N/A',
        ]))
      }
      break
    }

    case 'STOCK_TRACEABILITY': {
      filename = `groundnut_stock_traceability_${todayStr}.csv`
      const summary = await getAllStockTraceabilitySummary()
      lines.push(rowToCsv(['GROUNDNUT SAAS - STOCK TRACEABILITY AUDIT REPORT']))
      lines.push(rowToCsv(['Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Lots Audited:', summary.stats.totalLots,
        'Fully Traceable Lots:', summary.stats.fullyTraceableCount,
        'Partially Traceable Lots:', summary.stats.partiallyTraceableCount,
        'Traceability Gaps:', summary.stats.gapsCount,
        'Raw KG:', summary.stats.totalRawKg,
        'Processed KG:', summary.stats.totalProcessedKg,
        'Husk KG:', summary.stats.totalHuskKg,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Stock ID',
        'Location',
        'Variety',
        'State',
        'Quality',
        'Size Grade',
        'Quantity (KG)',
        'Equivalent Bags',
        'Origin Type',
        'Origin Reference',
        'Supplier / Mill Party',
        'Traceability Health',
        'Health Description',
      ]))
      for (const lot of summary.lots) {
        lines.push(rowToCsv([
          lot.id,
          lot.storageLocationName,
          lot.variety,
          lot.status,
          lot.quality || 'Standard',
          lot.sizeGrade || 'Standard',
          lot.quantityKg,
          lot.equivalentBags,
          lot.originType,
          lot.originReference || 'N/A',
          lot.originSupplierOrMill || '—',
          lot.health,
          lot.healthLabel,
        ]))
      }
      break
    }

    case 'PROCESSING': {
      const data = await getProcessingReport({
        period,
        startDate,
        endDate,
        millType,
        status,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PROCESSING RUN REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Runs:', data.totals.runsCount,
        'Input KG:', data.totals.totalInputKg,
        'Input Bags:', data.totals.totalInputBags,
        'Output KG:', data.totals.totalOutputKg,
        'Output Bags:', data.totals.totalOutputBags,
        'Kernel KG:', data.totals.totalKernelKg,
        'Kernel Bags (50kg):', data.totals.totalKernelBags,
        'Husk KG:', data.totals.totalHuskKg,
        'Husk Bags:', data.totals.totalHuskBags,
        'Total Processing Cost (Rs):', data.totals.totalProcessingCost,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Run Date',
        'Processing Number',
        'Mill Type',
        'External Mill Name',
        'Status',
        'Input Variety',
        'Input KG',
        'Input Bags (43kg)',
        'Output KG',
        'Output Bags',
        'Kernel Output (KG)',
        'Kernel Bags (50kg)',
        'Husk Output (KG)',
        'Husk Bags',
        'Processing Cost (Rs)',
        'Outputs Summary',
      ]))
      for (const row of data.runs) {
        lines.push(rowToCsv([
          new Date(row.processingDate).toISOString().split('T')[0],
          row.processingNumber,
          row.millType,
          row.externalMillName || 'Own Mill / N/A',
          row.status,
          row.inputVariety,
          row.inputKg,
          row.inputBags,
          row.outputKg,
          row.outputBags,
          row.kernelKg,
          row.kernelBags,
          row.huskKg,
          row.huskBags,
          row.processingCost ?? 0,
          row.outputsSummary,
        ]))
      }
      break
    }

    case 'PROCESSING_OUTPUT': {
      filename = `groundnut_processing_outputs_${todayStr}.csv`
      const data = await getProcessingOutputReport({
        period,
        startDate,
        endDate,
        millType,
        variety,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PROCESSING OUTPUT REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Outputs:', data.totals.outputsCount,
        'Kernel KG:', data.totals.totalKernelKg,
        'Husk KG:', data.totals.totalHuskKg,
        'Combined KG:', data.totals.totalCombinedKg,
        'Total Bags:', data.totals.totalBags,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Output Date',
        'Processing Number',
        'Mill Type',
        'Output Type',
        'Variety',
        'Quality',
        'Size Grade',
        'Quantity (KG)',
        'Equivalent Bags',
        'Source Purchase',
        'Source Supplier',
      ]))
      for (const row of data.outputs) {
        lines.push(rowToCsv([
          new Date(row.outputDate).toISOString().split('T')[0],
          row.processingNumber,
          row.millType,
          row.outputType,
          row.variety,
          row.quality || 'Standard',
          row.sizeGrade || 'Standard',
          row.quantityKg,
          row.equivalentBags,
          row.sourcePurchaseNumber || 'Traceability unavailable',
          row.sourceSupplierName || 'N/A',
        ]))
      }
      break
    }

    case 'EXPENSES': {
      const data = await getExpensesReport({
        period,
        startDate,
        endDate,
        category,
        paymentStatus,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - OPERATING EXPENSES REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Expenses Count:', data.totals.expensesCount,
        'Amount Incurred (Rs):', data.totals.totalIncurred,
        'Amount Paid (Rs):', data.totals.totalPaid,
        'Amount Due (Rs):', data.totals.totalOutstanding,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Expense Date',
        'Category',
        'Description',
        'Incurred Amount (Rs)',
        'Paid Amount (Rs)',
        'Outstanding Due (Rs)',
        'Payment Status',
      ]))
      for (const row of data.expenses) {
        lines.push(rowToCsv([
          new Date(row.expenseDate).toISOString().split('T')[0],
          row.categoryLabel,
          row.description || 'N/A',
          row.amount,
          row.amountPaid,
          row.amountDue,
          row.paymentStatus,
        ]))
      }
      break
    }

    case 'PAYABLES': {
      filename = `groundnut_combined_payables_${todayStr}.csv`
      const data = await getPayablesReport({
        period,
        startDate,
        endDate,
        type: payableType,
        paymentStatus,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - COMBINED PAYABLES REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Payables Count:', data.totals.payablesCount,
        'Total Incurred (Rs):', data.totals.totalIncurred,
        'Total Paid (Rs):', data.totals.totalPaid,
        'Total Due (Rs):', data.totals.totalDue,
        'Trade Supplier Due (Rs):', data.totals.tradeDue,
        'External Mill Due (Rs):', data.totals.externalMillDue,
        'Operating Expense Due (Rs):', data.totals.operatingExpenseDue,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Party / Payee Name',
        'Payable Source',
        'Reference / Detail',
        'Incurred Date',
        'Category / Variety',
        'Amount Incurred (Rs)',
        'Amount Paid (Rs)',
        'Amount Due (Rs)',
        'Payment Status',
        'Due Date',
      ]))
      for (const row of data.payables) {
        lines.push(rowToCsv([
          row.partyName,
          row.type,
          row.reference,
          new Date(row.incurredDate).toISOString().split('T')[0],
          row.categoryOrVariety,
          row.amountIncurred,
          row.amountPaid,
          row.amountDue,
          row.paymentStatus,
          row.dueDate ? new Date(row.dueDate).toISOString().split('T')[0] : 'N/A',
        ]))
      }
      break
    }

    case 'PURCHASE_PAYMENTS': {
      filename = `groundnut_purchase_payments_${todayStr}.csv`
      const data = await getPurchasePaymentReport({
        period,
        startDate,
        endDate,
        supplierId,
        paymentMethod,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PURCHASE PAYMENTS REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Payments Count:', data.totals.paymentsCount,
        'Total Amount Paid (Rs):', data.totals.totalAmountPaid,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Payment Date',
        'Purchase Number',
        'Supplier Name',
        'Total Purchase Amount (Rs)',
        'Payment Amount (Rs)',
        'Payment Method',
        'Reference',
        'Remaining Payable (Rs)',
        'Notes',
      ]))
      for (const row of data.payments) {
        lines.push(rowToCsv([
          new Date(row.paymentDate).toISOString().split('T')[0],
          row.purchaseNumber,
          row.supplierName,
          row.purchaseTotalAmount,
          row.paymentAmount,
          row.paymentMethod,
          row.reference || 'N/A',
          row.remainingPayable,
          row.notes || 'N/A',
        ]))
      }
      break
    }

    case 'SALES_PAYMENTS': {
      filename = `groundnut_sales_payments_${todayStr}.csv`
      const data = await getSalesPaymentReport({
        period,
        startDate,
        endDate,
        customerId,
        paymentMethod,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - SALES PAYMENTS / COLLECTIONS REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Collections Count:', data.totals.paymentsCount,
        'Total Amount Collected (Rs):', data.totals.totalAmountReceived,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Payment Date',
        'Sale Number',
        'Customer Name',
        'Total Sale Amount (Rs)',
        'Amount Collected (Rs)',
        'Payment Method',
        'Reference',
        'Remaining Receivable (Rs)',
        'Notes',
      ]))
      for (const row of data.payments) {
        lines.push(rowToCsv([
          new Date(row.paymentDate).toISOString().split('T')[0],
          row.saleNumber,
          row.customerName,
          row.saleTotalAmount,
          row.paymentAmount,
          row.paymentMethod,
          row.reference || 'N/A',
          row.remainingReceivable,
          row.notes || 'N/A',
        ]))
      }
      break
    }

    case 'PURCHASE_PROFITABILITY': {
      filename = `groundnut_purchase_to_sale_profit_${todayStr}.csv`
      const data = await getPurchaseProfitabilityReport({
        startDate,
        endDate,
        supplierId,
        village,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        sourceType: (sourceType !== 'ALL' ? sourceType : undefined) as any,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        status: (status !== 'ALL' ? (status as any) : undefined),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        stockState: (stockState !== 'ALL' ? stockState : undefined) as any,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PURCHASE-TO-SALE PROFIT & TRACEABILITY REPORT']))
      lines.push(rowToCsv(['Generated:', todayStr]))
      lines.push(rowToCsv([
        'Purchases Analyzed:', data.summary.count,
        'Total Investment (Rs):', data.summary.totalInvestment,
        'Realized Revenue (Rs):', data.summary.totalRevenue,
        'Realized Profit (Rs):', data.summary.totalRealizedProfit,
        'Estimated Unsold Stock Value (Rs):', data.summary.totalEstimatedRemainingValue,
        'Projected Net Return (Rs):', data.summary.overallProjectedNetReturn,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Purchase Date',
        'Purchase ID',
        'Supplier Name',
        'Village',
        'Raw KG',
        'Raw Bags (43kg)',
        'Purchase Cost (Rs)',
        'Trip Cost Allocated (Rs)',
        'Milling Cost (Rs)',
        'Total Applicable Investment (Rs)',
        'Sales Revenue Realized (Rs)',
        'Realized Profit (Rs)',
        'Profit Margin (%)',
        'Estimated Remaining Value (Rs)',
        'Projected Net Return (Rs)',
        'Status',
      ]))
      for (const item of data.results) {
        lines.push(rowToCsv([
          new Date(item.purchase.purchaseDate).toISOString().split('T')[0],
          item.purchase.purchaseNumber,
          item.purchase.supplierName,
          item.purchase.village || 'N/A',
          item.purchase.totalWeightKg,
          item.purchase.equivalentBags,
          item.investmentSummary.purchaseCost,
          item.procurementCosts.allocatedCost,
          item.processingCosts.totalProcessingCosts,
          item.investmentSummary.totalApplicableInvestment,
          item.salesSummary.totalRealizedRevenue,
          item.profitability.realizedProfit,
          item.profitability.profitMarginPercent !== null ? `${item.profitability.profitMarginPercent}%` : 'N/A',
          item.profitability.estimatedRemainingStockValue,
          item.profitability.projectedNetReturn,
          item.profitability.statusLabel,
        ]))
      }
      break
    }

    case 'UNSOLD_VALUATION': {
      filename = `groundnut_unsold_stock_market_valuation_${todayStr}.csv`
      const data = await getUnsoldStockValuationReport()
      lines.push(rowToCsv(['GROUNDNUT SAAS - UNSOLD STOCK MARKET VALUATION REPORT']))
      lines.push(rowToCsv(['Note: Estimated market valuation based on active market prices. Strictly not realized cash profit.']))
      lines.push(rowToCsv(['Generated:', todayStr]))
      lines.push(rowToCsv([
        'Total Lots Count:', data.totals.totalLotsCount,
        'Valued Lots Count:', data.totals.valuedLotsCount,
        'Unvalued Lots Count:', data.totals.unvaluedLotsCount,
        'Total KG:', data.totals.totalKg,
        'Total Bags:', data.totals.totalBags,
        'Total Min Value (Rs):', data.totals.totalMinValuation,
        'Total Max Value (Rs):', data.totals.totalMaxValuation,
        'Total Avg Value (Rs):', data.totals.totalAvgValuation,
      ]))
      lines.push('')
      lines.push(rowToCsv([
        'Godown / Location',
        'Stock State',
        'Variety',
        'Quality',
        'Size Grade',
        'Actual Quantity (KG)',
        'Equivalent Bags',
        'Min Rate / Bag (Rs)',
        'Max Rate / Bag (Rs)',
        'Min Valuation (Rs)',
        'Max Valuation (Rs)',
        'Avg Valuation (Rs)',
        'Price Status',
        'Market Price Effective Date',
      ]))
      for (const row of data.items) {
        lines.push(rowToCsv([
          row.storageLocationName,
          row.status,
          row.variety,
          row.quality || 'Standard',
          row.sizeGrade || 'Standard',
          row.quantityKg,
          row.equivalentBags,
          row.minPricePerBag ?? 'Unavailable',
          row.maxPricePerBag ?? 'Unavailable',
          row.minValuation ?? 'Unavailable',
          row.maxValuation ?? 'Unavailable',
          row.avgValuation ?? 'Unavailable',
          row.priceStatus,
          row.effectiveDate ? new Date(row.effectiveDate).toISOString().split('T')[0] : 'N/A',
        ]))
      }
      break
    }

    case 'PROFIT':
    default: {
      filename = `groundnut_profit_margin_${todayStr}.csv`
      const data = await getProfitReport({
        period,
        startDate,
        endDate,
      })
      lines.push(rowToCsv(['GROUNDNUT SAAS - PROFIT & OPERATIONAL MARGIN REPORT']))
      lines.push(rowToCsv(['Period:', data.dateRange.label, 'Generated:', todayStr]))
      lines.push('')
      lines.push(rowToCsv(['METRIC', 'VALUE (Rs)']))
      lines.push(rowToCsv(['Gross Sales Revenue', data.sales.grossRevenue]))
      lines.push(rowToCsv(['Returned Deductions', data.sales.returnedDeduction]))
      lines.push(rowToCsv(['Net Sales Revenue', data.sales.totalRevenue]))
      lines.push(rowToCsv(['Sales Cash Collected', data.sales.cashCollected]))
      lines.push(rowToCsv(['Floating Receivables Due', data.sales.floatingReceivables]))
      lines.push(rowToCsv(['Total Procurement Cost (COGS)', data.procurement.totalCost]))
      lines.push(rowToCsv(['Procurement Cash Paid', data.procurement.cashPaid]))
      lines.push(rowToCsv(['Procurement Payables Due', data.procurement.floatingPayables]))
      lines.push(rowToCsv(['Milling & Processing Fees Incurred', data.operations.processingFees]))
      lines.push(rowToCsv(['Worker Wages Incurred', data.operations.labourWages]))
      lines.push(rowToCsv(['Operating Expenses Incurred', data.operations.operatingExpensesIncurred]))
      lines.push(rowToCsv(['Operating Expenses Paid', data.operations.operatingExpensesPaid]))
      lines.push(rowToCsv(['Operating Expenses Due', data.operations.operatingExpensesDue]))
      lines.push(rowToCsv(['Total Operating Outflows Incurred', data.operations.totalExpenses]))
      lines.push(rowToCsv(['Total Cash Paid Out', data.operations.totalCashOutflows]))
      lines.push(rowToCsv(['Net Operational Margin (Accrual)', data.margins.netOperationalMargin]))
      lines.push(rowToCsv(['Net Operational Margin (%)', `${data.margins.netOperationalMarginPercentage}%`]))
      lines.push(rowToCsv(['Cash Realized Margin', data.margins.cashRealizedMargin]))
      lines.push('')
      lines.push(rowToCsv(['EXPENSE BREAKDOWN BY CATEGORY']))
      lines.push(rowToCsv(['Category', 'Amount (Rs)']))
      for (const exp of data.expenseBreakdown) {
        lines.push(rowToCsv([exp.label, exp.amount]))
      }
      break
    }
  }

  // Prepend UTF-8 Byte Order Mark (BOM) so Excel and spreadsheet tools display Telugu and symbols accurately
  const csvContent = '\uFEFF' + lines.join('\r\n')

  return new Response(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  })
}
