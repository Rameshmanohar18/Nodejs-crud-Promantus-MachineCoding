import Redis from "ioredis";

export const redisConnection = {
  host: process.env.REDIS_HOST || "127.0.0.1",
  port: Number(process.env.REDIS_PORT) || 6379,
  ...(process.env.REDIS_PASSWORD ? { password: process.env.REDIS_PASSWORD } : {}),
  maxRetriesPerRequest: null,
  retryStrategy: (times) => times > 5 ? null : Math.min(times * 200, 1000),
};

export const redis = new Redis({ ...redisConnection, maxRetriesPerRequest: 1, lazyConnect: true });
redis.on("error", (err) => {
  // Gracefully handle connection error when Redis server is offline
});

export const connectRedis = async () => {
  try {
    if (redis.status === "wait") await redis.connect();
    return redis;
  } catch (err) {
    return null;
  }
};
