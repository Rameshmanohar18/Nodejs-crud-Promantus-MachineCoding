import { buildPageQuery } from './pagination.js';

export function buildProductQuery(params) {
  const query = buildPageQuery({ ...params, allowedSort: ['createdAt', 'name', 'price'], filter: {} });
  if (params.category) query.filter.category = params.category;
  if (params.minPrice != null || params.maxPrice != null) {
    query.filter.price = {};
    if (params.minPrice != null) query.filter.price.$gte = Math.max(0, Number(params.minPrice));
    if (params.maxPrice != null) query.filter.price.$lte = Math.max(0, Number(params.maxPrice));
  }
  return query;
}

export async function listProducts(Product, params) {
  const query = buildProductQuery(params);
  const [data, total] = await Promise.all([
    Product.find(query.filter).sort(query.sort).skip(query.skip).limit(query.limit),
    Product.countDocuments(query.filter),
  ]);
  return { data, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
}
