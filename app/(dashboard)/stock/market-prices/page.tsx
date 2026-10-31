import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function StockMarketPricesRedirect() {
  redirect('/settings/market-prices')
}
