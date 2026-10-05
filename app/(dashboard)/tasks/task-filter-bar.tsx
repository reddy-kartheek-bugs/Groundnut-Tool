'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Search, Filter } from 'lucide-react'
import CustomSelect from '@/components/ui/custom-select'

interface TaskFilterBarProps {
  activeView: string
  initialSearch?: string
  initialType?: string
  translations: {
    searchTasksPlaceholder: string
    allTypes: string
    typePaymentCollection: string
    typeSupplierPayment: string
    typeDeliveryOption: string
    typeProcurementOption: string
    typeProcessingOption: string
    typeGeneral: string
    filterBtn: string
    clearBtn: string
  }
}

export default function TaskFilterBar({
  activeView,
  initialSearch = '',
  initialType = 'ALL',
  translations,
}: TaskFilterBarProps) {
  const [type, setType] = useState(initialType)

  return (
    <form method="get" className="bg-[#FFFDF7] border border-[#DDD8C9] rounded-2xl p-4 shadow-xs">
      <input type="hidden" name="view" value={activeView} />
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        {/* Search */}
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#65705F]" />
          <input
            name="search"
            type="text"
            placeholder={translations.searchTasksPlaceholder}
            defaultValue={initialSearch}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#DDD8C9] bg-white text-xs text-[#283128] focus:outline-none focus:border-[#3F6B3A]"
          />
        </div>

        {/* Type Filter */}
        <div>
          <CustomSelect
            name="type"
            value={type}
            onChange={setType}
            size="sm"
            searchable={false}
            options={[
              { id: 'ALL', label: translations.allTypes },
              { id: 'COLLECT_PAYMENT', label: translations.typePaymentCollection },
              { id: 'PAY_SUPPLIER', label: translations.typeSupplierPayment },
              { id: 'DELIVERY', label: translations.typeDeliveryOption },
              { id: 'PROCUREMENT', label: translations.typeProcurementOption },
              { id: 'PROCESSING', label: translations.typeProcessingOption },
              { id: 'OTHER', label: translations.typeGeneral },
            ]}
          />
        </div>

        {/* Submit Filter Button */}
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="w-full py-2 bg-[#F7F4EA] hover:bg-[#EBF2E8] border border-[#DDD8C9] hover:border-[#3F6B3A] text-xs font-bold text-[#283128] rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-[#3F6B3A]" />
            <span>{translations.filterBtn}</span>
          </button>
          {(initialSearch || (initialType && initialType !== 'ALL')) && (
            <Link
              href={`/tasks?view=${activeView}`}
              className="px-3 py-2 bg-[#FAF4E6] text-xs font-bold text-[#C8943D] border border-[#E8D5AC] rounded-xl hover:bg-[#F3E7C9] transition-all"
              title={translations.clearBtn}
            >
              {translations.clearBtn}
            </Link>
          )}
        </div>
      </div>
    </form>
  )
}
