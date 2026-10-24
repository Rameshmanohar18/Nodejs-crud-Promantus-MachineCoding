# 08 — Redis sliding-window limiter

The login endpoint uses an atomic Redis Lua script over a sorted set, with a 5 requests / 10 seconds example policy and `Retry-After` response. Redis errors flow to the error handler so an unavailable limiter does not silently allow login attempts.

Code: `src/middleware/slidingWindowRateLimit.js` and `src/routes/authRoutes.js`.
