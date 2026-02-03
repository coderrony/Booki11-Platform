import Redis from 'ioredis';

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  connectTimeout: 15000, // Increased from 10000ms to 15000ms
  commandTimeout: 10000, // Increased from 5000ms to 10000ms
  retryStrategy(times: number) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
};

export const redis = new Redis(redisConfig);

redis.on('error', (error) => {
});

redis.on('connect', () => {
});

redis.on('ready', () => {
});

redis.on('reconnecting', () => {
});

export default redis;
