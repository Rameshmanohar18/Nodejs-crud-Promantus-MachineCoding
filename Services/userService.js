import User from "../Model/User.js";

/**
 * Escapes regex special characters to prevent ReDoS and regex injection.
 */
const escapeRegex = (text) => text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");

// ─── Paginated + Searchable User List ─────────────────────────────────────────
// Supports: ?page=1&limit=5&search=john
export const getUsers = async (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query.limit, 10) || 5)); // Cap limit between 1 and 100
  const search = (query.search || "").trim();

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

  return {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit) || 1,
    users,
  };
};
