import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  Truck,
  Scale,
  IndianRupee,
  MapPin,
  Calendar,
  Plus,
  Receipt,
  Wheat,
  ChevronRight,
} from 'lucide-react'
import {
  getProcurementTripById,
  getUnlinkedPurchases,
  getUnlinkedExpenses,
} from '@/modules/procurement/queries'
import { getTranslations } from '@/lib/i18n/server'
import { TripStatusUpdater } from './trip-status-updater'
import { AddTripExpenseModal } from './add-trip-expense-modal'
import { LinkExistingPurchaseModal } from './link-existing-purchase-modal'
import { LinkExistingExpenseModal } from './link-existing-expense-modal'
import { UnlinkItemButton } from './unlink-item-button'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface TripDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function ProcurementTripDetailPage({ params }: TripDetailPageProps) {
  const { id } = await params
  const [{ t, locale }, trip, unlinkedPurchases, unlinkedExpenses] = await Promise.all([
    getTranslations(),
    getProcurementTripById(id),
    getUnlinkedPurchases(),
    getUnlinkedExpenses(),
  ])

  if (!trip) {
    notFound()
  }

  const {
    tripNumber,
    tripDate,
    village,
    vehicle,
    driver,
    status,
    notes,
    purchases,
    expenses,
    totalWeightKg,
    totalEquivalentBags,
    totalPurchaseAmount,
    suppliersInvolved,
    transportExpense,
    workerExpense,
    totalOperatingExpenses,
    totalTripCost,
  } = trip

  const effectiveLandedCostPerBag =
    totalEquivalentBags > 0
      ? Math.round((totalTripCost / totalEquivalentBags) * 100) / 100
      : 0

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Bar with Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/purchases/trips"
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-[#C8943D] text-xl">
                {tripNumber}
              </span>
              <TripStatusUpdater tripId={trip.id} currentStatus={status} />
            </div>
            <p className="text-xs text-[#65705F] mt-0.5 flex items-center gap-2">
              <span className="flex items-center gap-1 font-semibold text-[#283128]">
                <MapPin className="w-3.5 h-3.5 text-[#3F6B3A]" />
                {village}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(tripDate).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <LinkExistingExpenseModal
            tripId={trip.id}
            tripNumber={trip.tripNumber}
            unlinkedExpenses={unlinkedExpenses}
          />
          <AddTripExpenseModal tripId={trip.id} tripNumber={trip.tripNumber} />
          <Link
            href={`/purchases/new?tripId=${trip.id}&village=${encodeURIComponent(village)}`}
            className="px-4 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white text-xs font-bold rounded-xl transition-colors shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('procurement.addPurchaseToTrip')}</span>
          </Link>
        </div>
      </div>

      {/* Logistics & In-charge Details */}
      {(vehicle || driver || notes) && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {vehicle && (
            <div>
              <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
                {t('procurement.transportVehicle')}
              </span>
              <span className="font-bold text-[#283128] text-sm mt-0.5 block">{vehicle}</span>
            </div>
          )}
          {driver && (
            <div>
              <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
                {t('procurement.driverName')}
              </span>
              <span className="font-bold text-[#283128] text-sm mt-0.5 block">{driver}</span>
            </div>
          )}
          {notes && (
            <div className="sm:col-span-3 pt-2 border-t border-[#DDD8C9]/60">
              <span className="text-[10px] font-extrabold text-[#65705F] uppercase block">
                {t('procurement.tripRemarks')}
              </span>
              <p className="text-[#283128] mt-0.5">{notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Landed Sourcing Cost Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.totalVolumeSourced')}</span>
          </span>
          <p className="text-xl font-black text-[#283128]">
            {totalWeightKg.toLocaleString('en-IN')} <span className="text-xs font-normal">kg</span>
          </p>
          <p className="text-[11px] text-[#65705F]">
            ≈ {totalEquivalentBags.toLocaleString('en-IN')} {t('purchases.equivalentBags').toLowerCase()} ({suppliersInvolved.length} {suppliersInvolved.length === 1 ? t('procurement.farmerCount') : t('procurement.farmersCount')})
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5 text-[#C8943D]" />
            <span>{t('procurement.groundnutPurchasesCost')}</span>
          </span>
          <p className="text-xl font-black text-[#283128]">
            ₹{totalPurchaseAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">{purchases.length} {t('procurement.farmerPurchaseBills')}</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <Receipt className="w-3.5 h-3.5 text-[#8A5A32]" />
            <span>{t('procurement.tripOperatingExpenses')}</span>
          </span>
          <p className="text-xl font-black text-[#8A5A32]">
            ₹{totalOperatingExpenses.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">
            {t('procurement.transport')}: ₹{transportExpense.toLocaleString('en-IN', { maximumFractionDigits: 0 })} • {t('procurement.labour')}: ₹{workerExpense.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[10px] font-extrabold text-[#65705F] uppercase tracking-wider flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{t('procurement.landedCostSummary')}</span>
          </span>
          <p className="text-xl font-black text-[#3F6B3A]">
            ₹{totalTripCost.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </p>
          <p className="text-[11px] text-[#65705F]">
            ≈ <strong className="text-[#3F6B3A]">₹{effectiveLandedCostPerBag.toLocaleString('en-IN')}/{t('purchases.equivalentBags').toLowerCase()}</strong> {t('procurement.landed')}
          </p>
        </div>
      </div>

      {/* Linked Farmer Purchases Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Wheat className="w-5 h-5 text-[#3F6B3A]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.linkedPurchases')} ({purchases.length})
              </h2>
              <p className="text-xs text-[#65705F]">
                {t('procurement.linkedFarmerPurchasesDesc')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LinkExistingPurchaseModal
              tripId={trip.id}
              tripNumber={trip.tripNumber}
              unlinkedPurchases={unlinkedPurchases}
            />
            <Link
              href={`/purchases/new?tripId=${trip.id}&village=${encodeURIComponent(village)}`}
              className="px-3 py-1.5 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('procurement.addPurchase')}</span>
            </Link>
          </div>
        </div>

        {purchases.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-3">
            <Wheat className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('procurement.noLinkedPurchases')}</p>
            <p className="text-xs text-[#65705F] max-w-md mx-auto">
              {t('procurement.linkPurchaseBillPrompt')}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <LinkExistingPurchaseModal
                tripId={trip.id}
                tripNumber={trip.tripNumber}
                unlinkedPurchases={unlinkedPurchases}
              />
              <Link
                href={`/purchases/new?tripId=${trip.id}&village=${encodeURIComponent(village)}`}
                className="px-3.5 py-2 bg-[#3F6B3A] hover:bg-[#2F562C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('procurement.addNewPurchase')}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">{t('procurement.dateBillTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.farmerTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.varietyQualityTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.quantityTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.rateBagTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.sample100gTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.totalTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.paymentTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {purchases.map((p) => {
                  const kg = Number(p.totalWeightKg)
                  const bags = Number(p.equivalentBags)
                  const rate = Number(p.ratePerBag)
                  const total = Number(p.totalAmount)

                  return (
                    <tr key={p.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                      <td className="py-2.5 px-3 font-medium">
                        <Link
                          href={`/purchases/${p.id}`}
                          className="font-mono font-bold text-[#C8943D] hover:underline block"
                        >
                          {p.purchaseNumber}
                        </Link>
                        <span className="text-[10px] text-[#65705F]">
                          {new Date(p.purchaseDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: '2-digit',
                          })}
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <Link
                          href={`/contacts/${p.supplier.id}`}
                          className="font-bold text-[#283128] hover:text-[#3F6B3A] hover:underline block"
                        >
                          {p.supplier.name}
                        </Link>
                        {p.supplier.phone && (
                          <span className="text-[10px] text-[#65705F]">{p.supplier.phone}</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="font-semibold block">{p.variety}</span>
                        <span className="text-[10px] text-[#65705F]">{p.quality || 'Standard'}</span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-medium">
                        <span>{kg.toLocaleString('en-IN')} kg</span>
                        <span className="block text-[10px] text-[#65705F]">({bags} {t('purchases.equivalentBags').toLowerCase()})</span>
                      </td>

                      <td className="py-2.5 px-3 text-right font-medium text-[#8A5A32]">
                        ₹{rate.toLocaleString('en-IN')}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        {p.sampleTested && p.kernelPercentage !== null ? (
                          <span className="font-bold text-[#3F6B3A] text-xs">
                            {p.kernelPercentage.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#65705F]/70 italic">
                            {t('purchases.noSampleRecorded')}
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                        ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                            p.paymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                            p.paymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                            p.paymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200'
                          )}
                        >
                          {p.paymentStatus}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <UnlinkItemButton
                            itemId={p.id}
                            itemType="PURCHASE"
                            itemLabel={p.purchaseNumber}
                          />
                          <Link
                            href={`/purchases/${p.id}`}
                            className="p-1 inline-flex text-[#65705F] hover:text-[#283128] hover:bg-[#F7F4EA] rounded"
                            title="View Purchase Patti"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Trip Operating Expenses Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#8A5A32]" />
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('procurement.linkedExpenses')} ({expenses.length})
              </h2>
              <p className="text-xs text-[#65705F]">
                {t('procurement.tripOperatingExpensesDesc')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LinkExistingExpenseModal
              tripId={trip.id}
              tripNumber={trip.tripNumber}
              unlinkedExpenses={unlinkedExpenses}
            />
            <AddTripExpenseModal tripId={trip.id} tripNumber={trip.tripNumber} />
          </div>
        </div>

        {expenses.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-3">
            <Receipt className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">{t('procurement.noLinkedExpenses')}</p>
            <p className="text-xs text-[#65705F] max-w-md mx-auto">
              {t('procurement.linkExpensePrompt')}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <LinkExistingExpenseModal
                tripId={trip.id}
                tripNumber={trip.tripNumber}
                unlinkedExpenses={unlinkedExpenses}
              />
              <AddTripExpenseModal tripId={trip.id} tripNumber={trip.tripNumber} />
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">{t('procurement.dateTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.categoryTh')}</th>
                  <th className="py-2.5 px-3">{t('procurement.descriptionTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.incurredTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.paidTh')}</th>
                  <th className="py-2.5 px-3 text-right">{t('procurement.dueTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.statusTh')}</th>
                  <th className="py-2.5 px-3 text-center">{t('procurement.actionTh')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {expenses.map((exp) => {
                  const amt = Number(exp.amount)
                  const paid = Number(exp.amountPaid)
                  const due = Number(exp.amountDue)

                  return (
                    <tr key={exp.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-[#283128]">
                        {new Date(exp.expenseDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase bg-[#F7F4EA] text-[#283128] border-[#DDD8C9]">
                          {exp.category}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 font-medium text-[#283128]">
                        {exp.description}
                      </td>

                      <td className="py-2.5 px-3 text-right font-bold text-[#283128]">
                        ₹{amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-2.5 px-3 text-right font-semibold text-[#3F6B3A]">
                        ₹{paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-2.5 px-3 text-right font-semibold text-[#C8943D]">
                        ₹{due.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded text-[10px] font-bold border uppercase',
                            exp.paymentStatus === 'PAID' && 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]',
                            exp.paymentStatus === 'PARTIAL' && 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]',
                            exp.paymentStatus === 'UNPAID' && 'bg-rose-50 text-rose-700 border-rose-200'
                          )}
                        >
                          {exp.paymentStatus}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <UnlinkItemButton
                          itemId={exp.id}
                          itemType="EXPENSE"
                          itemLabel={exp.description}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
