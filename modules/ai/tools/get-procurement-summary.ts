import { db } from '@/lib/db'
import { getProcurementTripCostAnalysis } from '@/modules/procurement/trip-cost-analysis'
import { getProcurementTripCostReport } from '@/modules/reporting/queries'
import { AIToolDefinition, AIToolResult, AIToolContext } from '../types'
import {
  getProcurementSummarySchema,
  GetProcurementSummaryInput,
} from './schemas'

export const getProcurementSummaryTool: AIToolDefinition<GetProcurementSummaryInput> = {
  name: 'getProcurementSummary',
  description:
    'Analyze groundnut procurement trips and sourcing runs. Returns trip counts, purchase volume, purchase cost, vehicle rental, fuel, driver, hamali (loading/unloading worker) wages, broker commissions, and derived cost/kg and cost/43kg reference bag. Strictly separates groundnut purchase prices from trip operating costs and respects vehicle fuel/driver inclusions.',
  parameters: getProcurementSummarySchema,
  requiredRole: 'ADMIN',
  execute: async (
    input: GetProcurementSummaryInput,
    context: AIToolContext
  ): Promise<AIToolResult> => {
    if (context.userRole !== 'ADMIN') {
      return {
        success: false,
        error: 'Unauthorized: Access to procurement trip financial analysis is restricted to Administrators.',
      }
    }

    try {
      // 1. Single Trip Detail Analysis
      if (input.tripId) {
        const detail = await getProcurementTripCostAnalysis(input.tripId, context.tenantId)
        if (!detail) {
          return {
            success: true,
            data: {
              message: `No procurement trip found for ID "${input.tripId}".`,
            },
          }
        }

        const t = detail.trip
        const c = detail.costs
        const m = detail.metrics
        const pay = detail.payments

        return {
          success: true,
          data: {
            tripId: t.id,
            tripNumber: t.tripNumber,
            tripDate: t.tripDate.toISOString().split('T')[0],
            village: t.village,
            vehicle: t.vehicle,
            driver: t.driver,
            inclusions: {
              fuelIncluded: t.fuelIncluded,
              driverIncluded: t.driverIncluded,
            },
            status: t.status,
            purchasesCount: detail.purchasesCount,
            suppliersCount: detail.suppliersCount,
            purchaseTotals: {
              totalWeightKg: detail.totalPurchasedKg,
              totalEquivalent43kgBags: detail.totalReferenceBags,
              totalPurchaseValue: detail.totalPurchaseValue,
            },
            operatingCostBreakdown: {
              vehicleRental: c.vehicleRentalCost,
              fuel: c.separateFuelCost,
              driver: c.separateDriverCost,
              workerLoadingWages: c.workerLabourCost,
              otherExpenses: c.otherExpensesCost,
              totalOperatingCost: c.totalTripCost,
            },
            derivedUnitCosts: {
              operatingCostPerKg: m.costPerKg,
              operatingCostPer43kgRefBag: m.costPerReferenceBag,
              allInLandedCostPerBag: m.effectiveLandedCostPerBag,
            },
            paymentStatus: {
              totalPaid: pay.tripCostPaid,
              totalOutstandingDue: pay.tripCostDue,
              status: pay.tripCostPaymentStatus,
            },
            purchases: detail.purchases.map((p) => ({
              purchaseId: p.id,
              purchaseNumber: p.purchaseNumber,
              supplierName: p.supplierName,
              village: p.village,
              weightKg: p.totalWeightKg,
              equivalentBags: p.equivalentBags,
              ratePerBag: p.ratePerBag,
              totalAmount: p.totalAmount,
              sampleTested: p.sampleTested,
              kernelPercentage: p.kernelPercentage,
            })),
            notes: t.notes,
          },
          source: {
            type: 'PROCUREMENT',
            label: 'View Procurement Trip',
            route: `/procurement/trips/${t.id}`,
          },
        }
      }

      // 2. Filtered Trips Aggregate via Authoritative Reporting Query
      const report = await getProcurementTripCostReport({
        village: input.village,
        period: input.period,
        startDate: input.dateFrom,
        endDate: input.dateTo,
      })

      // If supplierId filter is specified, refine list to trips that include that supplier
      let trips = report.trips
      if (input.supplierId) {
        const tripsWithSupplier = await db.procurementTrip.findMany({
          where: {
            tenantId: context.tenantId,
            purchases: {
              some: { supplierId: input.supplierId },
            },
          },
          select: { id: true },
        })
        const validTripIds = new Set(tripsWithSupplier.map((t) => t.id))
        trips = trips.filter((t) => validTripIds.has(t.id))
      }

      // Re-sum if filtered by supplier
      const totalTrips = trips.length
      let totalPurchasesCount = 0
      let totalVolumeKg = 0
      let totalReferenceBags = 0
      let totalPurchaseValue = 0
      let totalVehicleCost = 0
      let totalWorkerCost = 0
      let totalOtherCost = 0
      let totalTripCost = 0
      let totalOutstandingDue = 0

      for (const t of trips) {
        totalVolumeKg += t.totalWeightKg
        totalReferenceBags += t.totalReferenceBags
        totalPurchaseValue += t.totalPurchaseValue
        totalVehicleCost += t.vehicleCost
        totalWorkerCost += t.workerCost
        totalOtherCost += t.otherCost
        totalTripCost += t.totalTripCost
        totalOutstandingDue += t.outstandingDue
      }

      totalPurchasesCount = report.totals.totalPurchasesCount

      const costPerKg = totalVolumeKg > 0 ? Math.round((totalTripCost / totalVolumeKg) * 100) / 100 : 0
      const costPer43kgBag = totalReferenceBags > 0 ? Math.round((totalTripCost / totalReferenceBags) * 100) / 100 : 0

      return {
        success: true,
        data: {
          period: input.period,
          dateRange: report.dateRange,
          villageFilter: input.village || 'ALL',
          supplierFilter: input.supplierId || 'ALL',
          summary: {
            totalTrips,
            totalPurchasesCount,
            totalVolumeKg: Math.round(totalVolumeKg * 100) / 100,
            totalReferenceBags: Math.round(totalReferenceBags * 100) / 100,
            totalPurchaseValue: Math.round(totalPurchaseValue * 100) / 100,
            totalOperatingCost: Math.round(totalTripCost * 100) / 100,
            allInLandedTotal: Math.round((totalPurchaseValue + totalTripCost) * 100) / 100,
            costPerKg,
            costPer43kgBag,
            costBreakdown: {
              vehicleCost: Math.round(totalVehicleCost * 100) / 100,
              loadingWorkerHamaliCost: Math.round(totalWorkerCost * 100) / 100,
              otherExpenses: Math.round(totalOtherCost * 100) / 100,
            },
            totalOutstandingDue: Math.round(totalOutstandingDue * 100) / 100,
          },
          trips: trips.slice(0, 15).map((t) => ({
            id: t.id,
            tripNumber: t.tripNumber,
            tripDate: t.tripDate.toISOString().split('T')[0],
            village: t.village,
            vehicle: t.vehicle,
            driver: t.driver,
            totalWeightKg: t.totalWeightKg,
            totalReferenceBags: t.totalReferenceBags,
            totalPurchaseValue: t.totalPurchaseValue,
            operatingTripCost: t.totalTripCost,
            costPerKg: t.costPerKg,
            costPerReferenceBag: t.totalReferenceBags > 0 ? Math.round((t.totalTripCost / t.totalReferenceBags) * 100) / 100 : 0,
            outstandingDue: t.outstandingDue,
          })),
        },
        source: {
          type: 'PROCUREMENT',
          label: 'View Procurement Trips',
          route: '/procurement/trips',
        },
      }
    } catch (error) {
      console.error('[getProcurementSummaryTool] Error:', error)
      return {
        success: false,
        error: 'Failed to retrieve procurement summary.',
      }
    }
  },
}
