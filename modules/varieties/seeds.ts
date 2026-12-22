import { db } from '@/lib/db'

export const STANDARD_VARIETIES = [
  {
    name: 'K6 (Kadiri-6)',
    code: 'K6',
    description: 'Spanish bunch variety, high drought tolerance, predominant in Rayalaseema',
    isDefault: true,
    sortOrder: 1,
  },
  {
    name: 'Kadiri-9 (K9)',
    code: 'K9',
    description: 'High oil and cracking yield, bold pods, widely grown across South India',
    isDefault: false,
    sortOrder: 2,
  },
  {
    name: 'TAG-24',
    code: 'TAG24',
    description: 'Semi-dwarf, early maturity, 75% shelling outturn, popular in irrigated belts',
    isDefault: false,
    sortOrder: 3,
  },
  {
    name: 'G-4 (Girnar-4)',
    code: 'G4',
    description: 'High-oleic groundnut variety, premium export grade',
    isDefault: false,
    sortOrder: 4,
  },
  {
    name: 'G-5 (Girnar-5)',
    code: 'G5',
    description: 'High-oleic companion variety, high resistance to stem rot',
    isDefault: false,
    sortOrder: 5,
  },
  {
    name: 'Dharani (TCGS-1043)',
    code: 'DHARANI',
    description: 'Released by RARS Tirupati, collar rot resistant, bold kernels',
    isDefault: false,
    sortOrder: 6,
  },
  {
    name: 'JL-24 (Phule Pragati)',
    code: 'JL24',
    description: 'Bold pod, attractive pink kernels, popular in North Karnataka & MH',
    isDefault: false,
    sortOrder: 7,
  },
  {
    name: 'TMV-2',
    code: 'TMV2',
    description: 'Traditional Spanish bunch, baseline mandi reference variety',
    isDefault: false,
    sortOrder: 8,
  },
  {
    name: 'Western / Bold',
    code: 'BOLD',
    description: 'Commercial mandi trade classification for bold pods',
    isDefault: false,
    sortOrder: 9,
  },
  {
    name: 'Java / Spanish',
    code: 'JAVA',
    description: 'Commercial mandi trade classification for round kernels',
    isDefault: false,
    sortOrder: 10,
  },
]

/**
 * Ensures default varieties exist for the specified tenant,
 * and automatically backfills any distinct historical varieties found in purchases or stock.
 */
export async function ensureDefaultVarieties(tenantId: string) {
  if (!tenantId || !tenantId.trim()) {
    throw new Error('tenantId is required to seed varieties.')
  }
  try {
    const existingCount = await db.variety.count({
      where: { tenantId },
    })

    if (existingCount === 0) {
      for (const item of STANDARD_VARIETIES) {
        await db.variety.create({
          data: {
            tenantId,
            name: item.name,
            code: item.code,
            description: item.description,
            isDefault: item.isDefault,
            isActive: true,
            sortOrder: item.sortOrder,
          },
        })
      }
    }

    // Historical sync: find any custom varieties previously typed into purchases/stocks for THIS tenant
    const [historicalPurchases, historicalStocks] = await Promise.all([
      db.purchase.findMany({
        where: { tenantId },
        select: { variety: true },
        distinct: ['variety'],
      }),
      db.stock.findMany({
        where: { tenantId },
        select: { variety: true },
        distinct: ['variety'],
      }),
    ])

    const historicalNames = new Set<string>()
    for (const p of historicalPurchases) {
      if (p.variety && p.variety.trim()) historicalNames.add(p.variety.trim())
    }
    for (const s of historicalStocks) {
      if (s.variety && s.variety.trim()) historicalNames.add(s.variety.trim())
    }

    if (historicalNames.size > 0) {
      const existingVarieties = await db.variety.findMany({
        where: { tenantId },
        select: { name: true },
      })
      const existingNameSet = new Set(existingVarieties.map((v) => v.name.toLowerCase().trim()))

      for (const hName of historicalNames) {
        if (!existingNameSet.has(hName.toLowerCase())) {
          await db.variety.create({
            data: {
              tenantId,
              name: hName,
              code: hName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toUpperCase() || null,
              description: 'Historical variety from previous purchases/stock',
              isDefault: false,
              isActive: true,
              sortOrder: 99,
            },
          })
          existingNameSet.add(hName.toLowerCase())
        }
      }
    }
  } catch (err) {
    console.error('Failed to ensure default varieties:', err)
  }
}

