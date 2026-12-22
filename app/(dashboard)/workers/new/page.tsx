import Link from 'next/link'
import { ArrowLeft, HardHat } from 'lucide-react'
import { getTenantContext } from '@/lib/tenant'
import { getTranslations } from '@/lib/i18n/server'
import { NewWorkerForm } from './new-worker-form'

export const dynamic = 'force-dynamic'

export default async function NewWorkerPage() {
  await getTenantContext()
  const { t } = await getTranslations()

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex items-center gap-3 border-b border-[#DDD8C9] pb-4">
        <Link
          href="/workers"
          className="p-2 bg-[#FFFDF7] border border-[#DDD8C9] hover:bg-[#F7F4EA] text-[#283128] rounded-xl transition-colors cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#283128] tracking-tight flex items-center gap-2">
            <HardHat className="w-6 h-6 text-[#3F6B3A]" />
            <span>{t('workers.addNewWorker')}</span>
          </h1>
          <p className="text-xs text-[#65705F] mt-0.5">
            {t('workers.addNewWorkerDesc')}
          </p>
        </div>
      </div>

      <NewWorkerForm />
    </div>
  )
}

