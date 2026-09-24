import { en } from '../messages/en'
import { te } from '../messages/te'

console.log('Testing FarmSaaS Bilingual Localization...')

let totalKeys = 0
let missingInTe = 0
let missingInEn = 0

const enModules = Object.keys(en) as (keyof typeof en)[]
const teModules = Object.keys(te) as (keyof typeof te)[]

console.log(`Found ${enModules.length} English modules and ${teModules.length} Telugu modules.`)

for (const mod of enModules) {
  const enKeys = Object.keys(en[mod])
  const teKeys = Object.keys(te[mod] || {})
  totalKeys += enKeys.length

  for (const k of enKeys) {
    if (!(k in (te[mod] || {}))) {
      console.warn(`[MISSING IN TE] Module: ${mod}, Key: ${k}`)
      missingInTe++
    }
  }

  for (const k of teKeys) {
    if (!(k in en[mod])) {
      console.warn(`[MISSING IN EN] Module: ${mod}, Key: ${k}`)
      missingInEn++
    }
  }
}

console.log(`Total verified keys: ${totalKeys}`)
console.log(`Missing in Telugu: ${missingInTe}`)
console.log(`Missing in English: ${missingInEn}`)

if (missingInTe === 0 && missingInEn === 0) {
  console.log('SUCCESS: Perfect 100% key parity between English and Telugu!')
} else {
  console.log('FAIL: Parity mismatch detected.')
  process.exit(1)
}
