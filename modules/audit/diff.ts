import { FieldDiff } from './types'
import { Prisma } from '@prisma/client'

export const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'token',
  'secret',
  'jwt_secret',
  'privatekey',
  'private_key',
  'p256dh',
  'auth',
  'apikey',
  'api_key',
  'sessiontoken',
  'session_token',
])

export const DEFAULT_IGNORE_KEYS = new Set([
  'id',
  'createdat',
  'created_at',
  'updatedat',
  'updated_at',
  'tokenversion',
  'token_version',
])

export function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase()
  if (SENSITIVE_KEYS.has(lower)) return true
  if (
    lower.includes('password') ||
    lower.includes('secret') ||
    lower.includes('token') ||
    lower.includes('privatekey') ||
    lower.includes('private_key') ||
    lower.includes('apikey') ||
    lower.includes('api_key') ||
    lower.includes('p256dh')
  ) {
    return true
  }
  return false
}

/**
 * Recursively cleanses an object by completely omitting any sensitive keys
 * such as passwords, hashes, private keys, secrets, or tokens.
 * Also safely converts Dates and Prisma Decimals into JSON-serializable primitives.
 */
export function stripSensitiveFields(data: unknown): unknown {
  if (data === null || data === undefined) {
    return data
  }

  if (typeof data !== 'object') {
    if (typeof data === 'function') {
      return undefined
    }
    return data
  }

  if (data instanceof Date) {
    return data.toISOString()
  }

  // Handle Prisma Decimal or any Decimal.js object
  if (
    Prisma.Decimal.isDecimal(data) ||
    (typeof (data as { toNumber?: unknown }).toNumber === 'function' &&
      typeof (data as { toFixed?: unknown }).toFixed === 'function')
  ) {
    const num = (data as { toNumber: () => number }).toNumber()
    return Number.isFinite(num) ? num : (data as { toString: () => string }).toString()
  }

  if (Array.isArray(data)) {
    return data.map((item) => stripSensitiveFields(item))
  }

  const cleaned: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (key === 'constructor' || typeof value === 'function' || typeof value === 'symbol') {
      continue
    }
    if (isSensitiveKey(key)) {
      continue
    } else if (typeof value === 'object' && value !== null) {
      cleaned[key] = stripSensitiveFields(value)
    } else {
      cleaned[key] = value
    }
  }

  return cleaned
}

/**
 * Calculates field-level diffs between two objects.
 */
export function diffObjects(
  before: unknown,
  after: unknown,
  ignoreKeys: string[] = []
): FieldDiff[] {
  if (!before && !after) return []

  const cleanBefore = (before ? (stripSensitiveFields(before) as Record<string, unknown>) : {}) || {}
  const cleanAfter = (after ? (stripSensitiveFields(after) as Record<string, unknown>) : {}) || {}

  const ignoreSet = new Set(
    [...Array.from(DEFAULT_IGNORE_KEYS), ...ignoreKeys.map((k) => k.toLowerCase())]
  )

  const allKeys = new Set([...Object.keys(cleanBefore), ...Object.keys(cleanAfter)])
  const diffs: FieldDiff[] = []

  for (const key of allKeys) {
    if (ignoreSet.has(key.toLowerCase()) || isSensitiveKey(key)) {
      continue
    }

    const valBefore = cleanBefore[key]
    const valAfter = cleanAfter[key]

    // Normalize for comparison
    const strBefore = valBefore === undefined ? null : JSON.stringify(valBefore)
    const strAfter = valAfter === undefined ? null : JSON.stringify(valAfter)

    if (strBefore !== strAfter) {
      diffs.push({
        field: key,
        oldValue: valBefore === undefined ? null : valBefore,
        newValue: valAfter === undefined ? null : valAfter,
      })
    }
  }

  return diffs
}
