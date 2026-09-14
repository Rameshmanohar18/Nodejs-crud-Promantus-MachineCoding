import User from "../Model/User.js";
import redis from "../Config/redis.js";

const CACHE_TTL = 60; // 60 seconds

/**
 * Escapes regex special characters to prevent ReDoS and regex injection.
 */
const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");

/**
 * Invalidate all cached user lists when user mutations happen (Create/Update/Delete/Restore)
 */
export const invalidateUserCache = async () => {
  if (!redis || redis.status !== "ready") return;
  try {
    const keys = await redis.keys("users:list:*");
    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch (err) {
    console.warn("Redis Cache Invalidation error:", err.message);
  }
};

// ─── Paginated + Searchable User List with Redis Caching ─────────────────────
// Supports: ?page=1&limit=5&search=john
export const getUsers = async (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query.limit, 10) || 5)); // Cap limit between 1 and 100
  const search = (query.search || "").trim();

  const cacheKey = `users:list:p${page}:l${limit}:s${search}`;

  // 1. Try reading from Redis
  if (redis && redis.status === "ready") {
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return {
          ...JSON.parse(cached),
          _source: "redis-cache",
        };
      }
    } catch (err) {
      // Fallback silently to DB
    }
  }

  // 2. Query MongoDB
  const filter = {
    isDeleted: false,
    ...(search && { name: { $regex: escapeRegex(search), $options: "i" } }),
  };

  const users = await User.find(filter)
    .select("-password")
    .skip((page - 1) * limit)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(filter);

  const result = {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit) || 1,
    users,
    _source: "mongodb",
  };

  // 3. Store in Redis
  if (redis && redis.status === "ready") {
    try {
      await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(result));
    } catch (err) {
      // Ignore cache write errors
    }
  }

  return result;
};
