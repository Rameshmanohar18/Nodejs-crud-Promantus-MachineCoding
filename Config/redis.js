import Redis from "ioredis";

/**
 * Redis client initialization with safe fallback.
 * If Redis server is not running locally, operations will gracefully failover
 * without crashing the Node.js application.
 */
let redis = null;

try {
  redis = new Redis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => {
      if (times > 3) {
        return null; // Stop retrying after 3 attempts
      }
      return Math.min(times * 100, 1000);
    },
    lazyConnect: true,
  });

  redis.connect().catch((err) => {
    console.warn("⚠️  Redis not reachable (caching disabled):", err.message);
  });

  redis.on("connect", () => {
    console.log("🟢 Redis Connected successfully");
  });

  redis.on("error", (err) => {
    // Keep error output minimal so console isn't flooded if Redis isn't running
    if (err.code !== "ECONNREFUSED") {
      console.error("🔴 Redis Error:", err.message);
    }
  });
} catch (error) {
  console.warn("⚠️  Redis initialization skipped:", error.message);
}

export default redis;
