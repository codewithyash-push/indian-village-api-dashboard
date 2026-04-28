const Redis = require('ioredis');
const { logger } = require('./logger');

let redis;

function getRedisClient() {
  if (!process.env.REDIS_URL) {
    return null;
  }

  if (!redis) {
    redis = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1
    });
  }

  return redis;
}

function secondsUntilNextUtcMidnight() {
  const now = new Date();
  const resetAt = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  return Math.max(Math.ceil((resetAt - now.getTime()) / 1000), 1);
}

async function consumeRateLimit(apiKey, dailyLimit) {
  const client = getRedisClient();
  if (!client) {
    return {
      allowed: true,
      limit: dailyLimit,
      remaining: dailyLimit,
      reset: null,
      degraded: true
    };
  }

  const redisKey = `rate_limit:${apiKey}:${new Date().toISOString().slice(0, 10)}`;

  try {
    if (client.status === 'wait' || client.status === 'end') {
      await client.connect();
    }

    const count = await client.incr(redisKey);
    let ttl = await client.ttl(redisKey);

    if (count === 1 || ttl < 0) {
      ttl = secondsUntilNextUtcMidnight();
      await client.expire(redisKey, ttl);
    }

    return {
      allowed: count <= dailyLimit,
      limit: dailyLimit,
      remaining: Math.max(dailyLimit - count, 0),
      reset: Math.floor(Date.now() / 1000) + ttl,
      degraded: false
    };
  } catch (error) {
    logger.error({ error: error.message }, 'Rate limiter unavailable, allowing request');
    return {
      allowed: true,
      limit: dailyLimit,
      remaining: dailyLimit,
      reset: null,
      degraded: true
    };
  }
}

module.exports = {
  consumeRateLimit
};
