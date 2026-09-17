import { getContacts } from '@/modules/contacts/queries'
import { getStorageLocations } from '@/modules/inventory/queries'
import { getAvailableSaleStocks } from '@/modules/sales/queries'
import { getReferenceBagWeights } from '@/modules/settings/queries'
import { NewSaleForm } from './new-sale-form'

export const dynamic = 'force-dynamic'

export default async function NewSalePage() {
  const [allContacts, availableStocks, storageLocations, refWeights] = await Promise.all([
    getContacts({ contactType: 'ALL' }),
    getAvailableSaleStocks(),
    getStorageLocations(),
    getReferenceBagWeights(),
  ])

  // Sort so CUSTOMER and BOTH contacts come first in the selector
  const sortedCustomers = [...allContacts].sort((a, b) => {
    const aIsCustomer = a.contactType === 'CUSTOMER' || a.contactType === 'BOTH'
    const bIsCustomer = b.contactType === 'CUSTOMER' || b.contactType === 'BOTH'
    if (aIsCustomer && !bIsCustomer) return -1
    if (!aIsCustomer && bIsCustomer) return 1
    return a.name.localeCompare(b.name)
  })

  return (
    <NewSaleForm
      customers={sortedCustomers}
      availableStocks={availableStocks}
      storageLocations={storageLocations}
      rawRefWeight={refWeights.rawBagWeightKg}
      processedRefWeight={refWeights.processedBagWeightKg}
    />
  )
}
