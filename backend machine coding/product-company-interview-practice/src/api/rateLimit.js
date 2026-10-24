// Atomic Redis fixed window. Lua keeps INCR and expiry initialization indivisible under concurrency.
export const fixedWindowScript = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('PTTL', KEYS[1])
return { count, ttl }
`;

export function createLoginRateLimiter(redis, { limit = 5, windowMs = 10_000 } = {}) {
  return async (req, res, next) => {
    const key = `login:${req.ip}`;
    const [count, ttl] = await redis.eval(fixedWindowScript, 1, key, windowMs);
    if (count > limit) {
      res.set('Retry-After', String(Math.max(1, Math.ceil(ttl / 1000))));
      return res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many login attempts' } });
    }
    next();
  };
}
