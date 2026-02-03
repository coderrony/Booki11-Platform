import { Request, Response, NextFunction } from 'express';
import redis from '../config/redis';

export function rateLimit({ keyPrefix, limit, windowSec }: { keyPrefix: string; limit: number; windowSec: number; }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as any).user?.id || req.ip;
      const key = `rl:${keyPrefix}:${userId}`;
      const ttl = windowSec;

      // Increment counter; if first hit, set expiry
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, ttl);
      }
      if (count > limit) {
        res.status(429).json({ success: false, message: 'Too many requests. Please slow down.' });
        return;
      }
      next();
    } catch (e) {
      next();
    }
  };
}


