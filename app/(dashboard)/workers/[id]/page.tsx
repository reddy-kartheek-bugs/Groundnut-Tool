import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowLeft,
  Phone,
  Clock,
  CreditCard,
} from 'lucide-react'
import { getWorkerById, type WorkerPaymentItem } from '@/modules/workforce/queries'
import { RecordWorkerPaymentModal } from './record-worker-payment-modal'
import { WorkerStatusButton } from './worker-status-button'
import { EditWorkerModal } from './edit-worker-modal'

export const dynamic = 'force-dynamic'

interface WorkerDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function WorkerDetailPage({ params }: WorkerDetailPageProps) {
  const { id } = await params
  const worker = await getWorkerById(id)

  if (!worker) {
    notFound()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD8C9] pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/workers"
            className="p-2 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-[#283128] tracking-tight">{worker.name}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase ${
                  worker.workerType === 'DAILY'
                    ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                    : 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                }`}
              >
                {worker.workerType}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                  worker.active
                    ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                    : 'bg-[#F4EFE6] text-[#65705F] border-[#DDD8C9]'
                }`}
              >
                {worker.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-xs text-[#65705F] mt-0.5">
              Registered on{' '}
              {new Date(worker.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EditWorkerModal
            worker={{
              id: worker.id,
              name: worker.name,
              phone: worker.phone,
              workerType: worker.workerType as 'DAILY' | 'MONTHLY',
              dailyWage: worker.dailyWage,
              monthlySalary: worker.monthlySalary,
              active: worker.active,
              notes: worker.notes,
            }}
          />
          <WorkerStatusButton workerId={worker.id} currentActive={worker.active} />
          <RecordWorkerPaymentModal
            workerId={worker.id}
            workerName={worker.name}
            workerType={worker.workerType as 'DAILY' | 'MONTHLY'}
            dailyWage={worker.dailyWage}
            monthlySalary={worker.monthlySalary}
          />
        </div>
      </div>

      {/* Compensation & Contact Details */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block">
              Rate / Compensation
            </span>
            <EditWorkerModal
              triggerVariant="link"
              worker={{
                id: worker.id,
                name: worker.name,
                phone: worker.phone,
                workerType: worker.workerType as 'DAILY' | 'MONTHLY',
                dailyWage: worker.dailyWage,
                monthlySalary: worker.monthlySalary,
                active: worker.active,
                notes: worker.notes,
              }}
            />
          </div>
          <p className="text-2xl font-black text-[#283128]">
            {worker.workerType === 'DAILY' ? (
              worker.dailyWage ? (
                <>₹{worker.dailyWage.toLocaleString('en-IN')} <span className="text-xs font-normal text-[#65705F]">/ day</span></>
              ) : (
                <span className="text-sm font-bold text-[#65705F]">Per-day variable</span>
              )
            ) : worker.monthlySalary ? (
              <>₹{worker.monthlySalary.toLocaleString('en-IN')} <span className="text-xs font-normal text-[#65705F]">/ month</span></>
            ) : (
              <span className="text-sm font-bold text-[#65705F]">Not set</span>
            )}
          </p>
          <p className="text-xs text-[#65705F]">
            {worker.workerType === 'DAILY' ? 'Daily-wage laborer' : 'Monthly permanent staff'}
          </p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#3F6B3A] uppercase tracking-wider block">
            Total Payments Made
          </span>
          <p className="text-2xl font-black text-[#3F6B3A]">
            ₹{worker.totalPaid.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#65705F]">{worker.payments.length} additive payment records</p>
        </div>

        <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs space-y-1">
          <span className="text-[11px] font-bold text-[#65705F] uppercase tracking-wider block">
            Contact Information
          </span>
          {worker.phone ? (
            <p className="text-base font-bold text-[#3F6B3A] flex items-center gap-1.5 pt-1">
              <Phone className="w-4 h-4" />
              <a href={`tel:${worker.phone}`} className="hover:underline">
                {worker.phone}
              </a>
            </p>
          ) : (
            <p className="text-xs text-[#65705F]/60 pt-1">No phone number recorded</p>
          )}
          {worker.notes && (
            <p className="text-xs text-[#65705F] line-clamp-1 italic">{worker.notes}</p>
          )}
        </div>
      </div>

      {/* Breakdown by Payment Category */}
      <div className="grid grid-cols-3 gap-3 bg-[#F7F4EA] border border-[#DDD8C9] p-4 rounded-2xl">
        <div className="text-center">
          <span className="text-[10px] font-bold text-[#65705F] uppercase block">Daily Wages</span>
          <span className="text-base font-black text-[#283128]">
            ₹{worker.wagesPaid.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="text-center border-x border-[#DDD8C9]">
          <span className="text-[10px] font-bold text-[#65705F] uppercase block">Salaries</span>
          <span className="text-base font-black text-[#283128]">
            ₹{worker.salariesPaid.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="text-center">
          <span className="text-[10px] font-bold text-[#65705F] uppercase block">Advances</span>
          <span className="text-base font-black text-[#C8943D]">
            ₹{worker.advancesPaid.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Additive Payment History Table */}
      <div className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDD8C9] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#3F6B3A]" />
            <h2 className="text-lg font-bold text-[#283128]">Worker Payment History</h2>
          </div>
          <span className="text-xs font-bold text-[#65705F]">
            {worker.payments.length} Transaction{worker.payments.length === 1 ? '' : 's'}
          </span>
        </div>

        {worker.payments.length === 0 ? (
          <div className="p-8 text-center bg-[#F7F4EA] rounded-xl border border-[#DDD8C9] space-y-2">
            <Clock className="w-8 h-8 text-[#65705F] mx-auto" />
            <p className="text-sm font-bold text-[#283128]">No payments logged yet for this worker</p>
            <p className="text-xs text-[#65705F]">
              Click &quot;Record Payment&quot; above to log wages, monthly salary, or advances.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#DDD8C9]">
            <table className="w-full text-left text-xs sm:text-sm text-[#283128]">
              <thead className="bg-[#F7F4EA] text-[11px] font-bold text-[#65705F] uppercase tracking-wider border-b border-[#DDD8C9]">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Payment Type</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount Paid</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8C9]">
                {worker.payments.map((pmt: WorkerPaymentItem) => (
                  <tr key={pmt.id} className="hover:bg-[#F7F4EA]/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-[#283128]">
                      {new Date(pmt.paymentDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[11px] border uppercase ${
                          pmt.paymentType === 'WAGE'
                            ? 'bg-[#FAF4E6] text-[#C8943D] border-[#E8D5AC]'
                            : pmt.paymentType === 'SALARY'
                              ? 'bg-[#EBF2E8] text-[#3F6B3A] border-[#C6DCC3]'
                              : 'bg-[#FDF2F2] text-[#B94A4A] border-[#F4C7C7]'
                        }`}
                      >
                        {pmt.paymentType}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 bg-[#F7F4EA] text-[#283128] border border-[#DDD8C9] rounded font-bold text-[11px]">
                        {pmt.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-black text-[#3F6B3A] text-base">
                      ₹{pmt.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-[#65705F] text-xs">
                      {pmt.notes || <span className="text-[#65705F]/40">—</span>}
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
