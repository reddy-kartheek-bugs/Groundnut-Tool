import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Receipt,
  TrendingUp,
  GitMerge,
  Wheat,
  Layers,
  ArrowRight,
  Warehouse,
  ShoppingBag,
  Factory,
  CheckCircle2,
  AlertTriangle,
  Info,
  Clock,
  ArrowRightLeft,
} from 'lucide-react'
import { getPurchaseStockTraceability } from '@/modules/inventory/traceability'
import { getTranslations } from '@/lib/i18n/server'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface PurchaseTraceabilityPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function PurchaseTraceabilityPage({ params }: PurchaseTraceabilityPageProps) {
  const { id } = await params
  const [{ t, locale }, data] = await Promise.all([
    getTranslations(),
    getPurchaseStockTraceability(id),
  ])

  if (!data) {
    notFound()
  }

  const { purchase, reconciliation } = data
  const isRaw = purchase.stockState === 'RAW'
  const isBalanced = isRaw ? reconciliation.isRawBalanced : reconciliation.isProcessedBalanced

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/purchases/${purchase.id}`}
            className="p-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#65705F] hover:text-[#283128] border border-[#DDD8C9] rounded-xl transition-colors shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-[#C8943D] text-xl">
                {purchase.purchaseNumber}
              </span>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase flex items-center gap-1.5',
                  purchase.stockState === 'PROCESSED'
                    ? 'bg-[#FAF4E6] text-[#8A5A32] border-[#E8D5AC]'
                    : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                )}
              >
                {purchase.stockState === 'PROCESSED' ? (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    <span>{t('purchases.processedKernels50Ref')}</span>
                  </>
                ) : (
                  <>
                    <Wheat className="w-3.5 h-3.5" />
                    <span>{t('purchases.rawPods43Ref')}</span>
                  </>
                )}
              </span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-md text-xs font-bold border uppercase',
                  isBalanced
                    ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                    : 'bg-[#FAF4E6] text-[#966B24] border-[#E8D5AC]'
                )}
              >
                {isBalanced ? t('stock.reconciliationBalanced') : t('stock.reconciliationDiscrepancy')}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              {purchase.supplierName} • {purchase.variety}{' '}
              {[purchase.quality, purchase.sizeGrade].filter(Boolean).join(' • ')} •{' '}
              {new Date(purchase.purchaseDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/purchases/${purchase.id}/profitability`}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FFFDF7] hover:bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <TrendingUp className="w-4 h-4 text-[#3F6B3A]" />
            <span>{t('purchases.tabProfitability')}</span>
          </Link>
          <Link
            href={`/purchases/${purchase.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FAF4E6] text-[#C8943D] border border-[#E8D5AC] hover:bg-[#F3E7C9] rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Receipt className="w-4 h-4" />
            <span>{t('purchases.tabDigitalPatti')}</span>
          </Link>
        </div>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="flex border-b border-[#DDD8C9] gap-4">
        <Link
          href={`/purchases/${purchase.id}`}
          className="pb-2.5 px-1 text-sm font-semibold text-[#65705F] hover:text-[#283128] border-b-2 border-transparent transition-colors flex items-center gap-1.5"
        >
          <Receipt className="w-4 h-4" />
          <span>{t('purchases.tabDigitalPatti')}</span>
        </Link>
        <div className="pb-2.5 px-1 text-sm font-bold text-[#3F6B3A] border-b-2 border-[#3F6B3A] flex items-center gap-1.5">
          <GitMerge className="w-4 h-4" />
          <span>{t('purchases.tabStockTraceability')}</span>
        </div>
        <Link
          href={`/purchases/${purchase.id}/profitability`}
          className="pb-2.5 px-1 text-sm font-semibold text-[#65705F] hover:text-[#283128] border-b-2 border-transparent transition-colors flex items-center gap-1.5"
        >
          <TrendingUp className="w-4 h-4" />
          <span>{t('purchases.tabProfitability')}</span>
        </Link>
      </div>

      {/* Lifecycle Flow Stage Breadcrumb */}
      <div className="bg-[#FAF8F2] border border-[#DDD8C9] rounded-2xl p-4">
        <div className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider mb-3">
          {t('stock.lifecycleFlow')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          {/* Step 1: Procurement */}
          <div className="bg-white border border-[#DDD8C9] rounded-xl p-3 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[#3F6B3A] font-bold">
              <span>{t('stock.stepPurchase')}</span>
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="font-extrabold text-[#283128] text-sm">
              {purchase.totalWeightKg.toLocaleString('en-IN')} kg
            </div>
            <div className="text-[11px] text-[#65705F]">
              {purchase.equivalentBags} {isRaw ? 'bags (43kg)' : 'bags (50kg)'}
            </div>
          </div>

          {/* Step 2: Storage Godown */}
          <div className="bg-white border border-[#DDD8C9] rounded-xl p-3 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[#C8943D] font-bold">
              <span>{t('stock.stepMovements')}</span>
              <Warehouse className="w-4 h-4" />
            </div>
            <div className="font-extrabold text-[#283128] text-sm">
              {data.stockLots.length} {t('stock.currentLotsTab')}
            </div>
            <div className="text-[11px] text-[#65705F]">
              {data.movements.length} {t('stock.movementLedgerTab').toLowerCase()}
            </div>
          </div>

          {/* Step 3: Milling Run */}
          <div className="bg-white border border-[#DDD8C9] rounded-xl p-3 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[#8A5A32] font-bold">
              <span>{isRaw ? t('stock.stepProcessing') : t('stock.originProcessing')}</span>
              <Factory className="w-4 h-4" />
            </div>
            <div className="font-extrabold text-[#283128] text-sm">
              {isRaw ? `${data.processingRuns.length} Runs` : 'Direct Kernel'}
            </div>
            <div className="text-[11px] text-[#65705F]">
              {isRaw
                ? `${reconciliation.processingInputKg.toLocaleString('en-IN')} kg consumed`
                : 'Already processed'}
            </div>
          </div>

          {/* Step 4: Customer Sales */}
          <div className="bg-white border border-[#DDD8C9] rounded-xl p-3 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-[#3F6B3A] font-bold">
              <span>{t('stock.stepSales')}</span>
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="font-extrabold text-[#283128] text-sm">
              {data.allLinkedSales.length} Sales Lines
            </div>
            <div className="text-[11px] text-[#65705F]">
              {isRaw
                ? `${(reconciliation.rawSalesKg + reconciliation.totalOutputSoldKg).toLocaleString('en-IN')} kg sold`
                : `${reconciliation.totalOutputSoldKg.toLocaleString('en-IN')} kg sold`}
            </div>
          </div>
        </div>
      </div>

      {/* Stock Balance Reconciliation Card */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9]/80 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center border border-[#C6DCC3]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#283128]">
                {t('stock.reconciliationTitle')}
              </h2>
              <p className="text-xs text-[#65705F]">
                {isRaw
                  ? 'Raw pods intake reconciled against processing inputs, direct raw sales, adjustments, and current godown stock.'
                  : 'Processed kernels intake reconciled against customer dispatches and current godown stock.'}
              </p>
            </div>
          </div>
          <span
            className={cn(
              'px-3 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5',
              isBalanced
                ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                : 'bg-[#FAF4E6] text-[#966B24] border-[#E8D5AC]'
            )}
          >
            {isBalanced ? t('stock.reconciliationBalanced') : t('stock.reconciliationDiscrepancy')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
            <div className="text-[#65705F] font-medium">{t('stock.initialReceived')}</div>
            <div className="text-base font-extrabold text-[#283128] mt-0.5">
              {reconciliation.purchasedWeightKg.toLocaleString('en-IN')} kg
            </div>
            <div className="text-[11px] text-[#65705F]">
              {purchase.equivalentBags} bags
            </div>
          </div>

          {isRaw && (
            <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
              <div className="text-[#65705F] font-medium">{t('stock.millingConsumed')}</div>
              <div className="text-base font-extrabold text-[#8A5A32] mt-0.5">
                {reconciliation.processingInputKg.toLocaleString('en-IN')} kg
              </div>
              <div className="text-[11px] text-[#65705F]">
                {data.processingRuns.length} Milling Runs
              </div>
            </div>
          )}

          <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
            <div className="text-[#65705F] font-medium">{t('stock.soldQuantity')}</div>
            <div className="text-base font-extrabold text-[#3F6B3A] mt-0.5">
              {(isRaw
                ? reconciliation.rawSalesKg + reconciliation.totalOutputSoldKg
                : reconciliation.totalOutputSoldKg
              ).toLocaleString('en-IN')} kg
            </div>
            <div className="text-[11px] text-[#65705F]">
              {data.allLinkedSales.length} Sales Lines
            </div>
          </div>

          <div className="bg-[#FAF8F2] p-3 rounded-xl border border-[#DDD8C9]">
            <div className="text-[#65705F] font-medium">{t('stock.actualRemaining')}</div>
            <div className="text-base font-extrabold text-[#283128] mt-0.5">
              {(isRaw
                ? reconciliation.actualRemainingRawKg
                : reconciliation.actualRemainingProcessedKg
              ).toLocaleString('en-IN')} kg
            </div>
            <div className="text-[11px] text-[#65705F]">
              {purchase.currentRemainingBags} bags
            </div>
          </div>
        </div>
      </div>

      {/* Processing Runs (Chain 1) */}
      {isRaw && (
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDD8C9]/80 pb-3">
            <div className="flex items-center gap-2">
              <Factory className="w-5 h-5 text-[#8A5A32]" />
              <h2 className="text-base font-bold text-[#283128]">
                {t('stock.millingConsumption')} ({data.processingRuns.length})
              </h2>
            </div>
            <span className="text-xs text-[#65705F]">
              Total Consumed: <strong className="text-[#283128]">{reconciliation.processingInputKg.toLocaleString('en-IN')} kg</strong>
            </span>
          </div>

          {data.processingRuns.length === 0 ? (
            <div className="p-6 text-center text-[#65705F] text-xs">
              No processing runs linked to this raw purchase lot yet.
            </div>
          ) : (
            <div className="space-y-4">
              {data.processingRuns.map((pr) => (
                <div
                  key={pr.id}
                  className="border border-[#DDD8C9] rounded-xl p-4 bg-[#FAF8F2] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD8C9]/60 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/processing/${pr.id}`}
                          className="font-mono font-bold text-[#C8943D] hover:underline flex items-center gap-1"
                        >
                          {pr.processingNumber}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3]">
                          {pr.millType === 'OWN_MILL' ? 'Own Mill' : pr.externalMillName || pr.millType}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#65705F] mt-0.5">
                        Date: {new Date(pr.processingDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN')} • Input: {pr.inputQuantityKg.toLocaleString('en-IN')} kg ({pr.inputEquivalentBags} bags)
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <div className="text-[#65705F]">Husk By-product:</div>
                      <div className="font-bold text-[#283128]">
                        {pr.millType === 'OWN_MILL'
                          ? 'Owned & Tracked in Stock'
                          : 'Retained by Mill Operator (No stock created)'}
                      </div>
                    </div>
                  </div>

                  {/* Outputs Table */}
                  <div>
                    <div className="text-[11px] font-bold text-[#65705F] uppercase mb-1.5">
                      {t('stock.stepOutputs')}
                    </div>
                    <div className="overflow-x-auto border border-[#DDD8C9] rounded-lg bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F7F4EA] text-[10px] font-bold text-[#65705F] uppercase">
                          <tr>
                            <th className="py-2 px-3">Type</th>
                            <th className="py-2 px-3">Quality / Size</th>
                            <th className="py-2 px-3 text-right">Produced (KG)</th>
                            <th className="py-2 px-3 text-right">Eq. Bags</th>
                            <th className="py-2 px-3 text-right">Sold (KG)</th>
                            <th className="py-2 px-3 text-right">In Stock (KG)</th>
                            <th className="py-2 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DDD8C9]/60">
                          {pr.outputs.map((out) => (
                            <tr key={out.id} className="hover:bg-[#FAF8F2]">
                              <td className="py-2 px-3 font-bold text-[#283128]">
                                {out.outputType}
                              </td>
                              <td className="py-2 px-3 text-[#65705F]">
                                {[out.quality, out.sizeGrade].filter(Boolean).join(' • ') || 'Standard'}
                              </td>
                              <td className="py-2 px-3 text-right font-black text-[#283128]">
                                {out.quantityKg.toLocaleString('en-IN')} kg
                              </td>
                              <td className="py-2 px-3 text-right text-[#65705F]">
                                {out.equivalentBags} bags
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-[#3F6B3A]">
                                {out.soldKg.toLocaleString('en-IN')} kg
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-[#283128]">
                                {out.remainingStockKg.toLocaleString('en-IN')} kg
                              </td>
                              <td className="py-2 px-3 text-center">
                                {out.stockLotId ? (
                                  <Link
                                    href={`/stock/${out.stockLotId}/traceability`}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3F6B3A] hover:underline"
                                  >
                                    <GitMerge className="w-3 h-3" />
                                    <span>Trace Lot</span>
                                  </Link>
                                ) : (
                                  <span className="text-[10px] text-[#65705F]">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Downstream Customer Sales */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9]/80 pb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('stock.customerSales')} ({data.allLinkedSales.length})
            </h2>
          </div>
          <span className="text-xs text-[#65705F]">
            Fulfilled downstream through direct raw sale or milled output deliveries.
          </span>
        </div>

        {data.allLinkedSales.length === 0 ? (
          <div className="p-6 text-center text-[#65705F] text-xs">
            {t('stock.noSalesFromLot')}
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#DDD8C9] rounded-xl bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] text-[10px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">Sale # / Date</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Type / Quality</th>
                  <th className="py-2.5 px-3 text-right">Sold Quantity</th>
                  <th className="py-2.5 px-3 text-right">Eq. Bags</th>
                  <th className="py-2.5 px-3 text-right">Rate / Bag</th>
                  <th className="py-2.5 px-3 text-right">Net Amount</th>
                  <th className="py-2.5 px-3 text-center">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {data.allLinkedSales.map((sale, idx) => (
                  <tr key={`${sale.saleId}-${idx}`} className="hover:bg-[#FAF8F2]">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <Link
                        href={`/sales/${sale.saleId}`}
                        className="font-mono font-bold text-[#3F6B3A] hover:underline block"
                      >
                        {sale.saleNumber}
                      </Link>
                      <span className="text-[10px] text-[#65705F]">
                        {new Date(sale.saleDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#283128]">{sale.customerName}</div>
                      {sale.customerPhone && (
                        <div className="text-[10px] text-[#65705F]">{sale.customerPhone}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] font-bold mr-1',
                          sale.saleType === 'RAW'
                            ? 'bg-[#FAF4E6] text-[#966B24]'
                            : 'bg-[#EBF2E8] text-[#3F6B3A]'
                        )}
                      >
                        {sale.saleType}
                      </span>
                      <span className="text-[#65705F] text-[11px]">
                        {[sale.quality, sale.sizeGrade].filter(Boolean).join(' • ') || sale.variety}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-[#283128]">
                      {sale.quantityKg.toLocaleString('en-IN')} kg
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#65705F]">
                      {sale.equivalentBags} bags
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#283128]">
                      ₹{sale.ratePerBag.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-[#283128]">
                      ₹{sale.netAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded text-[10px] font-bold uppercase',
                          sale.paymentStatus === 'PAID'
                            ? 'bg-[#EBF2E8] text-[#3F6B3A]'
                            : sale.paymentStatus === 'PARTIAL'
                            ? 'bg-[#FAF4E6] text-[#C8943D]'
                            : 'bg-rose-50 text-rose-700'
                        )}
                      >
                        {sale.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Storage Movements (Transfers) */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9]/80 pb-3">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-base font-bold text-[#283128]">
              {t('stock.godownMovements')} ({data.movements.length})
            </h2>
          </div>
          <span className="text-xs text-[#65705F]">
            Internal transfers between storage rooms and warehouses.
          </span>
        </div>

        {data.movements.length === 0 ? (
          <div className="p-6 text-center text-[#65705F] text-xs">
            {t('stock.noMovementsForLot')}
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#DDD8C9] rounded-xl bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F4EA] text-[10px] font-bold text-[#65705F] uppercase border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">From Godown</th>
                  <th className="py-2.5 px-3">To Godown</th>
                  <th className="py-2.5 px-3 text-right">Quantity (KG)</th>
                  <th className="py-2.5 px-3 text-right">Eq. Bags</th>
                  <th className="py-2.5 px-3">Reason / Ref</th>
                  <th className="py-2.5 px-3">Handled By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {data.movements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F2]">
                    <td className="py-2.5 px-3 text-[#65705F] whitespace-nowrap">
                      {new Date(m.movementDate).toLocaleDateString(locale === 'te' ? 'te-IN' : 'en-IN')}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#8A5A32]">
                      {m.sourceLocationName}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#3F6B3A]">
                      {m.destinationLocationName}
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-[#283128]">
                      {m.quantityKg.toLocaleString('en-IN')} kg
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#65705F]">
                      {m.equivalentBags} bags
                    </td>
                    <td className="py-2.5 px-3 text-[#65705F]">{m.reason || '—'}</td>
                    <td className="py-2.5 px-3 text-[#65705F]">{m.userName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Identified Traceability Gaps Alert (if any) */}
      {data.traceabilityGaps && data.traceabilityGaps.length > 0 && (
        <div className="bg-[#FAF4E6] border border-[#E8D5AC] rounded-2xl p-5 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-[#966B24] font-bold text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{t('stock.traceabilityGapsTitle')}</span>
          </div>
          <p className="text-xs text-[#65705F]">
            The following discrepancies or multiple sourcing allocations require operational attention. The system does not invent artificial FIFO links or guess batch boundaries:
          </p>
          <ul className="list-disc list-inside text-xs text-[#283128] space-y-1">
            {data.traceabilityGaps.map((gap, i) => (
              <li key={i}>{gap}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
