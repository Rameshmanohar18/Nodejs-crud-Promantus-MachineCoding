import { randomUUID } from "node:crypto";
import { redis } from "../config/redis.js";

const SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local cutoff = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local windowMs = tonumber(ARGV[4])
redis.call('ZREMRANGEBYSCORE', key, 0, cutoff)
redis.call('ZADD', key, now, ARGV[5])
local count = redis.call('ZCARD', key)
redis.call('PEXPIRE', key, windowMs)
local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
local retry = 0
if count > limit and oldest[2] then retry = math.max(1, math.ceil((tonumber(oldest[2]) + windowMs - now) / 1000)) end
return { count, retry }
`;

export const slidingWindowRateLimit = ({ limit = 5, windowMs = 10_000, keyPrefix = "rate" } = {}) => async (req, res, next) => {
  try {
    const identity = req.actor?.id || req.ip;
    const now = Date.now();
    const [count, retryAfter] = await redis.eval(
      SCRIPT, 1, `${keyPrefix}:${identity}`, now, now - windowMs, limit, windowMs, `${now}:${randomUUID()}`
    );
    res.setHeader("RateLimit-Limit", limit);
    res.setHeader("RateLimit-Remaining", Math.max(0, limit - Number(count)));
    if (Number(count) > limit) {
      res.setHeader("Retry-After", Number(retryAfter));
      return res.status(429).json({ message: "Too many requests" });
    }
    next();
  } catch (error) {
    next(error);
  }
};
