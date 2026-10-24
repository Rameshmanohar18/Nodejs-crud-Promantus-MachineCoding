import User from "../models/User.js";
import { cacheUserList, getCachedUserList } from "./userCache.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listUsers = async ({ page = 1, limit = 20, search = "" } = {}) => {
  const query = {
    page: Math.min(1_000_000, Math.max(1, Number(page) || 1)),
    limit: Math.min(100, Math.max(1, Number(limit) || 20)),
    search: String(search).trim().slice(0, 100),
  };
  const cached = await getCachedUserList(query);
  if (cached) return { ...cached, source: "redis" };

  const filter = { isDeleted: false };
  if (query.search) filter.name = { $regex: escapeRegex(query.search), $options: "i" };
  const [users, total] = await Promise.all([
    User.find(filter).select("name email avatar createdAt updatedAt").sort({ createdAt: -1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
    User.countDocuments(filter),
  ]);
  const result = { users, total, page: query.page, limit: query.limit, pages: Math.ceil(total / query.limit) };
  await cacheUserList(query, result);
  return { ...result, source: "mongodb" };
};
