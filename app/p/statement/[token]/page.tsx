import { notFound } from 'next/navigation'
import { getPublicStatementData } from '@/modules/contacts/share'
import { StatementPassbookView } from './statement-passbook-view'

export const dynamic = 'force-dynamic'

interface StatementPageProps {
  params: Promise<{
    token: string
  }>
}

export default async function StatementPage({ params }: StatementPageProps) {
  const { token } = await params
  const data = await getPublicStatementData(token)

  if (!data) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-[#F7F4EA] py-6 sm:py-10 px-3 sm:px-6 flex flex-col justify-between">
      <main className="max-w-4xl mx-auto w-full">
        <StatementPassbookView data={data} />
      </main>

      <footer className="max-w-4xl mx-auto w-full text-center pt-8 pb-4 text-xs text-[#65705F]">
        <p>Groundnut SaaS Digital Statement &bull; Powered by Antigravity</p>
      </footer>
    </div>
  )
}

