import { createHash } from "node:crypto";
import { redis } from "../config/redis.js";

const TTL_SECONDS = 60;
const PREFIX = "machine-coding:users:list:";

export const makeUserListKey = ({ page, limit, search }) => {
  const query = JSON.stringify({ page, limit, search: search || "" });
  return `${PREFIX}${createHash("sha256").update(query).digest("hex")}`;
};

export const getCachedUserList = async (query) => {
  if (process.env.NODE_ENV === "test") return null;
  try {
    const value = await redis.get(makeUserListKey(query));
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.warn("User cache read failed; using MongoDB:", error.message);
    return null;
  }
};

export const cacheUserList = async (query, value) => {
  if (process.env.NODE_ENV === "test") return;
  try {
    await redis.set(makeUserListKey(query), JSON.stringify(value), "EX", TTL_SECONDS);
  } catch (error) {
    console.warn("User cache write failed:", error.message);
  }
};

export const invalidateUserLists = async () => {
  if (process.env.NODE_ENV === "test") return;
  try {
    let cursor = "0";
    do {
      const [nextCursor, keys] = await redis.scan(cursor, "MATCH", `${PREFIX}*`, "COUNT", 100);
      cursor = nextCursor;
      if (keys.length) await redis.del(...keys);
    } while (cursor !== "0");
  } catch (error) {
    console.warn("User cache invalidation failed:", error.message);
  }
};
