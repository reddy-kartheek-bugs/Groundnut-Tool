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

const rateLimitMap = new Map<string, RateLimitEntry>()

export function checkRateLimit(identifier: string): { allowed: boolean; remainingAttempts: number; retryAfterSec?: number } {
  const now = Date.now()
  const entry = rateLimitMap.get(identifier)

  if (!entry || now > entry.resetAt) {
    return {
      allowed: true,
      remainingAttempts: maxAttempts,
    }
  }

  if (entry.attempts >= maxAttempts) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000)
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSec,
    }
  }

  return {
    allowed: true,
    remainingAttempts: maxAttempts - entry.attempts,
  }
}

export function recordFailedAttempt(identifier: string) {
  const now = Date.now()
  const entry = rateLimitMap.get(identifier)

  if (!entry || now > entry.resetAt) {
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
