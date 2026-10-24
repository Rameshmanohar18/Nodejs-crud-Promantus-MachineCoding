export function buildPageQuery({ page = 1, limit = 20, search, filter = {}, allowedSort = ['createdAt', 'name', 'price'], sort = '-createdAt' }) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const field = sort.startsWith('-') ? sort.slice(1) : sort;
  if (!allowedSort.includes(field)) throw Object.assign(new Error('Unsupported sort field'), { status: 400 });
  return { filter: { ...filter, ...(search ? { name: { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {}) }, page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit, sort: { [field]: sort.startsWith('-') ? -1 : 1 } };
}

export async function paginate(Model, options) {
  const query = buildPageQuery(options);
  const [data, total] = await Promise.all([Model.find(query.filter).sort(query.sort).skip(query.skip).limit(query.limit), Model.countDocuments(query.filter)]);
  return { data, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
}
