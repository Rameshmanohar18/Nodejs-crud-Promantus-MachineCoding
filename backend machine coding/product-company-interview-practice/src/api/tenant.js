// Always include tenantId in every read/write predicate; never trust a tenant ID from request body.
export function tenantScope(req) {
  if (!req.user?.tenantId) throw Object.assign(new Error('Tenant context required'), { status: 403 });
  return { tenantId: req.user.tenantId };
}

export async function findTenantDocument(Model, req, id, extra = {}) {
  return Model.findOne({ _id: id, ...tenantScope(req), ...extra });
}
