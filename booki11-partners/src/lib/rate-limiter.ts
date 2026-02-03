/**
 * Rate Limiting Utility
 * 
 * Implements in-memory rate limiting to prevent brute force attacks
 * For production, consider using Redis or a distributed solution
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
  blockedUntil?: number;
}

// In-memory store for rate limiting
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now && (!entry.blockedUntil || entry.blockedUntil < now)) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  maxAttempts: number;      // Maximum attempts allowed
  windowMs: number;         // Time window in milliseconds
  blockDurationMs?: number; // Duration to block after exceeding limit
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetTime: number;
  blocked?: boolean;
  blockedUntil?: number;
}

/**
 * Check and update rate limit for a given identifier
 * 
 * @param identifier - Unique identifier (e.g., email, IP address)
 * @param config - Rate limit configuration
 * @returns RateLimitResult with current status
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  // Check if identifier is currently blocked
  if (entry?.blockedUntil && entry.blockedUntil > now) {
    return {
      success: false,
      remaining: 0,
      resetTime: entry.blockedUntil,
      blocked: true,
      blockedUntil: entry.blockedUntil,
    };
  }

  // If no entry or window expired, create/reset entry
  if (!entry || entry.resetTime < now) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetTime: now + config.windowMs,
    };
    rateLimitStore.set(identifier, newEntry);
    
    return {
      success: true,
      remaining: config.maxAttempts - 1,
      resetTime: newEntry.resetTime,
    };
  }

  // Increment attempt count
  entry.count++;

  // Check if limit exceeded
  if (entry.count > config.maxAttempts) {
    // Apply block if configured
    if (config.blockDurationMs) {
      entry.blockedUntil = now + config.blockDurationMs;
    }

    return {
      success: false,
      remaining: 0,
      resetTime: entry.resetTime,
      blocked: !!config.blockDurationMs,
      blockedUntil: entry.blockedUntil,
    };
  }

  return {
    success: true,
    remaining: config.maxAttempts - entry.count,
    resetTime: entry.resetTime,
  };
}

/**
 * Reset rate limit for an identifier (e.g., after successful authentication)
 */
export function resetRateLimit(identifier: string): void {
  rateLimitStore.delete(identifier);
}

/**
 * Get current rate limit status without incrementing
 */
export function getRateLimitStatus(identifier: string): RateLimitResult | null {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  if (!entry) {
    return null;
  }

  if (entry.blockedUntil && entry.blockedUntil > now) {
    return {
      success: false,
      remaining: 0,
      resetTime: entry.blockedUntil,
      blocked: true,
      blockedUntil: entry.blockedUntil,
    };
  }

  if (entry.resetTime < now) {
    rateLimitStore.delete(identifier);
    return null;
  }

  return {
    success: entry.count <= 10, // Assuming default max of 10
    remaining: 10 - entry.count,
    resetTime: entry.resetTime,
  };
}

// Predefined rate limit configurations
export const RateLimitPresets = {
  // Auth routes: 5 attempts per 15 minutes, block for 30 minutes
  AUTH: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 30 * 60 * 1000,
  } as RateLimitConfig,

  // OTP verification: 3 attempts per 10 minutes, block for 20 minutes
  OTP: {
    maxAttempts: 3,
    windowMs: 10 * 60 * 1000,
    blockDurationMs: 20 * 60 * 1000,
  } as RateLimitConfig,

  // OTP resend: 3 attempts per 1 hour
  OTP_RESEND: {
    maxAttempts: 3,
    windowMs: 60 * 60 * 1000,
    blockDurationMs: 60 * 60 * 1000,
  } as RateLimitConfig,

  // Password reset: 3 attempts per 1 hour
  PASSWORD_RESET: {
    maxAttempts: 3,
    windowMs: 60 * 60 * 1000,
    blockDurationMs: 60 * 60 * 1000,
  } as RateLimitConfig,

  // API: 100 requests per minute
  API: {
    maxAttempts: 100,
    windowMs: 60 * 1000,
  } as RateLimitConfig,
};

