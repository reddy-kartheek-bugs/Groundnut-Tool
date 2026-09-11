import Link from 'next/link'
import { Warehouse, Wheat, PackageCheck, Layers, MapPin, ArrowUpRight, Tag } from 'lucide-react'
import { getStockSummary, getStorageLocations } from '@/modules/inventory/queries'
import { NewRoomModal } from './new-room-modal'

export const dynamic = 'force-dynamic'

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status: statusFilter } = await searchParams
  const summary = await getStockSummary()
  const locations = await getStorageLocations()

  const filter = statusFilter || 'ALL'

  const filteredStocks = summary.stocks.filter((s: { status: string }) => {
    if (filter === 'RAW') return s.status === 'RAW'
    if (filter === 'PROCESSED') return s.status === 'PROCESSED'
    return true
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#283128] tracking-tight">
            Storage & Groundnut Stock
          </h1>
          <p className="text-sm text-[#65705F]">
            Track physical storage rooms, raw farmer pods, and graded processed stock.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/sales/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3F6B3A] text-white hover:bg-[#345830] font-semibold text-sm transition-colors shadow-xs"
          >
            <Tag className="w-4 h-4" />
            Sell Stock
          </Link>
          <Link
            href="/processing/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FAF4E6] text-[#C8943D] hover:bg-[#F3E7C9] border border-[#E8D5AC] font-semibold text-sm transition-colors shadow-xs"
          >
            <Layers className="w-4 h-4" />
            Start Processing Run
          </Link>
          <NewRoomModal />
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Raw Stock Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              Total Raw Pods
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FAF4E6] text-[#C8943D] flex items-center justify-center border border-[#E8D5AC]">
              <Wheat className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">
              {summary.totalRawKg.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-[#65705F]">kg</span>
            </div>
            <div className="text-xs font-semibold text-[#C8943D] mt-1">
              ≈ {summary.totalRawBags.toLocaleString('en-IN')} bags (43kg ref)
            </div>
          </div>
        </div>

        {/* Processed Stock Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              Total Processed Stock
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EBF2E8] text-[#3F6B3A] flex items-center justify-center border border-[#C6DCC3]">
              <PackageCheck className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">
              {summary.totalProcessedKg.toLocaleString('en-IN')}{' '}
              <span className="text-sm font-semibold text-[#65705F]">kg</span>
            </div>
            <div className="text-xs font-semibold text-[#3F6B3A] mt-1">
              ≈ {summary.totalProcessedBags.toLocaleString('en-IN')} bags (50kg ref)
            </div>
          </div>
        </div>

        {/* Storage Rooms Card */}
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#65705F] uppercase tracking-wider">
              Storage Rooms
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F7F4EA] text-[#65705F] flex items-center justify-center border border-[#E0DBCB]">
              <Warehouse className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#283128]">{locations.length}</div>
            <div className="text-xs font-medium text-[#65705F] mt-1">
              Active godowns & storage facilities
            </div>
          </div>
        </div>
      </div>

      {/* Storage Rooms Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#283128] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#3F6B3A]" />
          Storage Locations
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {locations.map((loc: { id: string; name: string; description?: string | null; itemCount: number; rawKg: number; rawBags: number; processedKg: number; processedBags: number }) => (
            <div
              key={loc.id}
              className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-[#283128] text-base">{loc.name}</h3>
                  {loc.description && (
                    <p className="text-xs text-[#65705F] line-clamp-1">{loc.description}</p>
                  )}
                </div>
                <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#F7F4EA] text-[#65705F] border border-[#E0DBCB]">
                  {loc.itemCount} lot{loc.itemCount === 1 ? '' : 's'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DDD8C9]/60 text-xs">
                <div className="bg-[#FAF4E6]/60 p-2.5 rounded-xl border border-[#E8D5AC]/60">
                  <div className="text-[11px] font-semibold text-[#966B24] uppercase">Raw</div>
                  <div className="font-extrabold text-[#283128]">
                    {loc.rawKg.toLocaleString('en-IN')} kg
                  </div>
                  <div className="text-[11px] font-medium text-[#C8943D]">
                    {loc.rawBags} bags (43kg)
                  </div>
                </div>
                <div className="bg-[#EBF2E8]/60 p-2.5 rounded-xl border border-[#C6DCC3]/60">
                  <div className="text-[11px] font-semibold text-[#3F6B3A] uppercase">
                    Processed
                  </div>
                  <div className="font-extrabold text-[#283128]">
                    {loc.processedKg.toLocaleString('en-IN')} kg
                  </div>
                  <div className="text-[11px] font-medium text-[#3F6B3A]">
                    {loc.processedBags} bags (50kg)
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Stock Items Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl shadow-xs overflow-hidden">
        {/* Table Filter Tabs */}
        <div className="p-4 border-b border-[#DDD8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-[#283128] text-base">Current Stock Inventory</h2>
          <div className="flex items-center gap-1.5 bg-[#F7F4EA] p-1 rounded-xl border border-[#E0DBCB] text-xs font-semibold">
            <Link
              href="/stock"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'ALL'
                  ? 'bg-white text-[#283128] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              All Lots ({summary.stocks.length})
            </Link>
            <Link
              href="/stock?status=RAW"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'RAW'
                  ? 'bg-white text-[#966B24] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              Raw Pods ({summary.stocks.filter((s: { status: string }) => s.status === 'RAW').length})
            </Link>
            <Link
              href="/stock?status=PROCESSED"
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filter === 'PROCESSED'
                  ? 'bg-white text-[#3F6B3A] shadow-xs'
                  : 'text-[#65705F] hover:text-[#283128]'
              }`}
            >
              Processed ({summary.stocks.filter((s: { status: string }) => s.status === 'PROCESSED').length})
            </Link>
          </div>
        </div>

        {/* Table Content */}
        {filteredStocks.length === 0 ? (
          <div className="p-12 text-center text-[#65705F] space-y-3">
            <Warehouse className="w-10 h-10 mx-auto text-[#DDD8C9]" />
            <p className="text-sm font-medium">No stock matching the selected filter.</p>
            <p className="text-xs text-[#65705F]">
              Stock enters automatically when you record a purchase or complete a processing run.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Variety & Grade</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Weight (KG)</th>
                  <th className="py-3 px-4 text-right">Equiv. Bags</th>
                  <th className="py-3 px-4">Source / Origin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]/60">
                {filteredStocks.map((stock) => (
                  <tr key={stock.id} className="hover:bg-[#F7F4EA]/40 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {stock.status === 'RAW' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF4E6] text-[#966B24] border border-[#E8D5AC] text-xs font-bold">
                          <Wheat className="w-3.5 h-3.5" />
                          RAW
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF2E8] text-[#3F6B3A] border border-[#C6DCC3] text-xs font-bold">
                          <PackageCheck className="w-3.5 h-3.5" />
                          PROCESSED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#283128]">{stock.variety}</div>
                      {(stock.quality || stock.sizeGrade) && (
                        <div className="text-xs text-[#65705F]">
                          {[stock.quality, stock.sizeGrade].filter(Boolean).join(' • ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#283128]">
                      {stock.storageLocation.name}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-[#283128]">
                      {stock.quantityKg.toLocaleString('en-IN')} kg
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[#65705F]">
                      <div>{stock.equivalentBags.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-[#65705F]/80 font-normal">
                        {stock.status === 'RAW' ? '43kg ref' : '50kg ref'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#65705F]">
                      {stock.sourcePurchase ? (
                        <Link
                          href={`/purchases/${stock.sourcePurchaseId}`}
                          className="inline-flex items-center gap-1 text-[#3F6B3A] font-semibold hover:underline"
                        >
                          {stock.sourcePurchase.purchaseNumber} ({stock.sourcePurchase.supplier.name})
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      ) : stock.sourceProcessingOutput ? (
                        <Link
                          href={`/processing/${stock.sourceProcessingOutput.processingId}`}
                          className="inline-flex items-center gap-1 text-[#C8943D] font-semibold hover:underline"
                        >
                          {stock.sourceProcessingOutput.processing.processingNumber} (Milled)
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      ) : stock.notes ? (
                        <span>{stock.notes}</span>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
