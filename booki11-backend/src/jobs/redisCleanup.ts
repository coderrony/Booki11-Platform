/**
 * Redis Cleanup Job
 * Removes stale/unnecessary data to optimize Redis memory
 * 
 * ✅ PRODUCTION OPTIMIZED: Uses SCAN instead of KEYS to avoid blocking Redis
 */

import redis from '../config/redis';
import logger from '../utils/logger';

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Helper function to scan Redis keys without blocking
 * Uses SCAN instead of KEYS for production safety
 */
async function scanKeys(pattern: string): Promise<string[]> {
  const keys: string[] = [];
  let cursor = '0';
  
  do {
    try {
      // SCAN returns [cursor, [keys]]
      const result = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = result[0];
      const foundKeys = result[1];
      if (foundKeys && foundKeys.length > 0) {
        keys.push(...foundKeys);
      }
    } catch (error) {
      break;
    }
  } while (cursor !== '0');
  
  return keys;
}

export function startRedisCleanup(): void {
  
  const cleanup = async () => {
    try {
      
      let totalCleaned = 0;
      
      // ✅ 1. Clean old settled bets from Redis (older than 7 days)
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      // Clean old offers (by creation time)
      // ✅ Using SCAN instead of KEYS for production safety
      const offerKeys = await scanKeys('offer:*');
      let oldOffers = 0;
      
      for (const key of offerKeys) {
        try {
          const createdAt = await redis.hget(key, 'createdAt');
          if (createdAt && Number(createdAt) < sevenDaysAgo) {
            await redis.del(key);
            oldOffers++;
          }
        } catch (e) {
          // Skip errors
        }
      }
      
      if (oldOffers > 0) {
        totalCleaned += oldOffers;
      }
      
      // ✅ 2. Clean old runs data (older than 7 days)
      // ✅ Using SCAN instead of KEYS for production safety
      const runsKeys = await scanKeys('runs:*');
      let oldRuns = 0;
      
      for (const key of runsKeys) {
        try {
          const data = await redis.get(key);
          if (data) {
            const parsed = JSON.parse(data);
            if (parsed.timestamp && parsed.timestamp < sevenDaysAgo) {
              await redis.del(key);
              oldRuns++;
            }
          }
        } catch (e) {
          // Skip errors
        }
      }
      
      if (oldRuns > 0) {
        totalCleaned += oldRuns;
      }
      
      // ✅ 3. Clean expired optionActive keys (shouldn't exist due to TTL, but double check)
      // ✅ Using SCAN instead of KEYS for production safety
      const optionActiveKeys = await scanKeys('optionActive:*');
      let expiredOptions = 0;
      
      for (const key of optionActiveKeys) {
        try {
          const ttl = await redis.ttl(key);
          if (ttl === -1) {
            // No TTL set - add one
            await redis.expire(key, 12 * 60 * 60); // 12 hours
            expiredOptions++;
          }
        } catch (e) {
          // Skip errors
        }
      }
      
      if (expiredOptions > 0) {
      }
      
      // ✅ 4. Clean old SportMonks cache (older than 1 day)
      // ✅ Using SCAN instead of KEYS for production safety
      const sportmonksKeys = await scanKeys('sportmonks:*');
      let oldCache = 0;
      
      for (const key of sportmonksKeys) {
        try {
          const ttl = await redis.ttl(key);
          if (ttl === -1 || ttl > 86400) {
            // Either no TTL or too long - delete
            await redis.del(key);
            oldCache++;
          }
        } catch (e) {
          // Skip errors
        }
      }
      
      if (oldCache > 0) {
        totalCleaned += oldCache;
      }
      
      // ✅ Summary
      
      // ✅ Log current Redis key counts using SCAN
      const counts = {
        offers: (await scanKeys('offer:*')).length,
        offersByOption: (await scanKeys('offers:*')).length,
        optionActive: (await scanKeys('optionActive:*')).length,
        runs: (await scanKeys('runs:*')).length,
        inningsScore: (await scanKeys('innings_score:*')).length,
        sportmonks: (await scanKeys('sportmonks:*')).length
      };
      
      
    } catch (error: any) {
    }
  };
  
  // Run immediately on start
  cleanup();
  
  // Then run every hour
  setInterval(cleanup, CLEANUP_INTERVAL_MS);
  
}

