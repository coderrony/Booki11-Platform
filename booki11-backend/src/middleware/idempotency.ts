import { Request, Response, NextFunction } from 'express';
import redis from '../config/redis';

// Uses Redis to enforce idempotency for a short window (default 60s)
export function idempotency({ keyPrefix, ttlSec = 60 }: { keyPrefix: string; ttlSec?: number; }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const keyHeader = req.header('Idempotency-Key') || req.header('X-Idempotency-Key');
      if (!keyHeader) return next();
      const userId = (req as any).user?.id || 'anon';
      const key = `idem:${keyPrefix}:${userId}:${keyHeader}`;
      // Use SETNX + EXPIRE to avoid TS overload issues
      const created = await redis.setnx(key, '1');
      if (created === 1) {
        await redis.expire(key, ttlSec);
      } else {
        res.status(409).json({ success: false, message: 'Duplicate request' });
        return;
      }
      next();
    } catch (e) {
      next();
    }
  };
}


