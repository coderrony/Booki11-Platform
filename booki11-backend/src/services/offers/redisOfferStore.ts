import redis from '../../config/redis';
import { OfferRedisRecord } from '../../types/offers';

const NS = {
  offer: (offerId: string) => `offer:${offerId}`,
  offersByOption: (fixtureId: number, innings: number, optionKey: string) => `offers:${fixtureId}:${innings}:${optionKey}`,
  optionActive: (fixtureId: number, innings: number, optionKey: string) => `optionActive:${fixtureId}:${innings}:${optionKey}`,
};

export async function setActiveOption(fixtureId: number, innings: number, optionKey: string): Promise<void> {
  // ✅ OPTIMIZATION: Add TTL to prevent accumulation of old optionActive keys
  // Options typically active for max 3-4 hours per match
  // TTL: 12 hours (safe buffer for longest matches)
  const TTL_SECONDS = 12 * 60 * 60; // 12 hours
  await redis.set(NS.optionActive(fixtureId, innings, optionKey), '1', 'EX', TTL_SECONDS);
}

export async function clearActiveOption(fixtureId: number, innings: number, optionKey: string): Promise<void> {
  await redis.del(NS.optionActive(fixtureId, innings, optionKey));
}

export async function isOptionActive(fixtureId: number, innings: number, optionKey: string): Promise<boolean> {
  const v = await redis.get(NS.optionActive(fixtureId, innings, optionKey));
  return v === '1';
}

export async function writeOffer(record: OfferRedisRecord): Promise<void> {
  const key = NS.offer(record.offerId);
  const zkey = NS.offersByOption(record.fixtureId, record.innings, record.optionKey);
  
  // ✅ OPTIMIZATION: Set TTL on offer hash keys to prevent accumulation
  // Offers typically settled/cancelled within 6 hours max
  // TTL: 7 days (safe for audit trail and late settlements)
  const OFFER_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
  
  await redis.multi()
    .hmset(key, {
      offerId: record.offerId,
      userId: record.userId,
      fixtureId: String(record.fixtureId),
      innings: String(record.innings),
      optionKey: record.optionKey,
      optionName: record.optionName || '',
      side: record.side,
      expectedValue: record.expectedValue != null ? String(record.expectedValue) : '',
      amountOpen: String(record.amountOpen),
      amountTotal: String(record.amountTotal),
      createdAt: String(record.createdAt),
      publicId: record.publicId,
      oddsType: record.oddsType || 'positive',
      takeProfit: record.takeProfit != null ? String(record.takeProfit) : '0',
      expectedReturn: record.expectedReturn != null ? String(record.expectedReturn) : '0',
      localteamName: record.localteamName || '',
      visitorteamName: record.visitorteamName || '',
    })
    .expire(key, OFFER_TTL_SECONDS) // Add TTL
    .zadd(zkey, record.createdAt, record.offerId)
    .expire(zkey, OFFER_TTL_SECONDS) // Add TTL to sorted set too
    .exec();
}

export async function getOffer(offerId: string): Promise<OfferRedisRecord | null> {
  const key = NS.offer(offerId);
  const h = await redis.hgetall(key) as Record<string, string>;
  if (!h || Object.keys(h).length === 0) return null;
  return {
    offerId: h.offerId!,
    userId: h.userId!,
    fixtureId: Number(h.fixtureId),
    innings: Number(h.innings),
    optionKey: h.optionKey!,
    optionName: h.optionName || undefined,
    side: h.side!,
    expectedValue: h.expectedValue ? Number(h.expectedValue) : undefined,
    amountOpen: Number(h.amountOpen),
    amountTotal: Number(h.amountTotal),
    createdAt: Number(h.createdAt),
    publicId: h.publicId!,
    oddsType: h.oddsType || 'positive',
    takeProfit: h.takeProfit ? Number(h.takeProfit) : 0,
    expectedReturn: h.expectedReturn ? Number(h.expectedReturn) : 0,
    localteamName: h.localteamName || undefined,
    visitorteamName: h.visitorteamName || undefined,
  };
}

export async function removeOffer(record: OfferRedisRecord): Promise<void> {
  const key = NS.offer(record.offerId);
  const zkey = NS.offersByOption(record.fixtureId, record.innings, record.optionKey);
  await redis.multi().del(key).zrem(zkey, record.offerId).exec();
}

// Atomic accept using Lua: checks active, decrements amountOpen
const ACCEPT_LUA = `
local zkey = KEYS[1]
local hkey = KEYS[2]
local activeKey = KEYS[3]
local amountToAccept = tonumber(ARGV[1])

if redis.call('EXISTS', activeKey) == 0 then
  return 'ERR:OPTION_NOT_ACTIVE'
end

local amountOpen = tonumber(redis.call('HGET', hkey, 'amountOpen') or '0')
if amountOpen <= 0 then
  return 'ERR:OFFER_EMPTY'
end
if amountOpen < amountToAccept then
  return 'ERR:INSUFFICIENT_OPEN'
end
local newOpen = amountOpen - amountToAccept
redis.call('HSET', hkey, 'amountOpen', tostring(newOpen))
if newOpen == 0 then
  -- remove from book
  local offerId = redis.call('HGET', hkey, 'offerId')
  redis.call('ZREM', zkey, offerId)
end
return tostring(newOpen)
`;

export async function acceptInRedis(record: OfferRedisRecord, amountToAccept: number): Promise<{ newOpen: number } | { error: string }> {
  const zkey = NS.offersByOption(record.fixtureId, record.innings, record.optionKey);
  const hkey = NS.offer(record.offerId);
  const activeKey = NS.optionActive(record.fixtureId, record.innings, record.optionKey);
  const res: any = await redis.eval(ACCEPT_LUA, 3, zkey, hkey, activeKey, String(amountToAccept));
  if (typeof res === 'string') {
    if (res.startsWith('ERR:')) {
      return { error: res.slice(4) };
    }
    return { newOpen: Number(res) };
  }
  if (typeof res === 'number') {
    return { newOpen: Number(res) };
  }
  return { error: 'REDIS_UNKNOWN' };
}

export async function listOfferIdsByOption(fixtureId: number, innings: number, optionKey: string, limit = 100): Promise<string[]> {
  const zkey = NS.offersByOption(fixtureId, innings, optionKey);
  return await redis.zrange(zkey, 0, limit - 1);
}

export async function bulkRemoveByOption(fixtureId: number, innings: number, optionKey: string): Promise<string[]> {
  const zkey = NS.offersByOption(fixtureId, innings, optionKey);
  const ids = await redis.zrange(zkey, 0, -1);
  const multi = redis.multi();
  for (const id of ids) {
    multi.del(NS.offer(id));
  }
  multi.del(zkey);
  await multi.exec();
  return ids;
}

export const OfferKeys = NS;


