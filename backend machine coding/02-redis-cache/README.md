# 02 — Redis cache-aside

The user list checks Redis first, caches MongoDB results for 60 seconds, and falls back to MongoDB when Redis fails. Keys hash normalized query parameters so raw search text is not exposed in Redis key names. Mutations invalidate matching keys with `SCAN` instead of blocking Redis with `KEYS`.

Code: `src/services/userCache.js` and `src/services/userQueries.js`.
