export interface VarietyItem {
  id: string
  tenantId: string | null
  name: string
  code: string | null
  description: string | null
  isDefault: boolean
  isActive: boolean
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

export interface VarietyUsageStats {
  varietyName: string
  totalPurchasedKg: number
  totalPurchasesCount: number
  currentStockKg: number
  currentStockBags: number
}

