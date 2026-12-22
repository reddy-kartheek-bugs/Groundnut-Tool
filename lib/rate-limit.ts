/**
 * High-performance sliding-window in-memory rate limiter for authentication endpoints.
 * Baseline: 5 failed login attempts per 15 minutes per identifier (IP / email).
 */

interface RateLimitEntry {
  attempts: number
  resetAt: number
}

const windowMs = 15 * 60 * 1000 // 15 minutes
const maxAttempts = 5
const MAX_RATE_LIMIT_ENTRIES = 10_000

const rateLimitMap = new Map<string, RateLimitEntry>()

function pruneRateLimitMap(now: number) {
  if (rateLimitMap.size < MAX_RATE_LIMIT_ENTRIES) return
  for (const [k, v] of rateLimitMap.entries()) {
    if (now > v.resetAt) {
      rateLimitMap.delete(k)
    }
  }
  while (rateLimitMap.size >= MAX_RATE_LIMIT_ENTRIES) {
    const oldestKey = rateLimitMap.keys().next().value
    if (oldestKey === undefined) break
    rateLimitMap.delete(oldestKey)
  }
}

export interface RateLimitOptions {
  maxAttempts?: number
  windowMs?: number
  incrementOnCheck?: boolean
}

export function checkRateLimit(
  identifier: string,
  options?: RateLimitOptions
): { allowed: boolean; remainingAttempts: number; retryAfterSec?: number } {
  const now = Date.now()
  const max = options?.maxAttempts ?? maxAttempts
  const windowTime = options?.windowMs ?? windowMs
  const entry = rateLimitMap.get(identifier)

  if (!entry || now > entry.resetAt) {
    if (entry) {
      rateLimitMap.delete(identifier)
    }
    if (options?.incrementOnCheck) {
      pruneRateLimitMap(now)
      rateLimitMap.set(identifier, {
        attempts: 1,
        resetAt: now + windowTime,
      })
      return {
        allowed: true,
        remainingAttempts: max - 1,
      }
    }
    return {
      allowed: true,
      remainingAttempts: max,
    }
  }

  if (entry.attempts >= max) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000)
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSec,
    }
  }

  if (options?.incrementOnCheck) {
    entry.attempts += 1
  }

  return {
    allowed: true,
    remainingAttempts: max - entry.attempts,
  }
}

export function recordFailedAttempt(identifier: string) {
  const now = Date.now()
  const entry = rateLimitMap.get(identifier)

  if (!entry || now > entry.resetAt) {
    pruneRateLimitMap(now)
    rateLimitMap.set(identifier, {
      attempts: 1,
      resetAt: now + windowMs,
    })
  } else {
    entry.attempts += 1
  }
}

export function resetRateLimit(identifier: string) {
  rateLimitMap.delete(identifier)
}
