import jwt from 'jsonwebtoken';

export function requireAuth(secret = process.env.JWT_ACCESS_SECRET) {
  return (req, res, next) => {
    const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Bearer token required' } });
    try { req.user = jwt.verify(token, secret); next(); }
    catch { res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Invalid or expired token' } }); }
  };
}

export function allowRoles(...roles) {
  return (req, res, next) => roles.includes(req.user?.role)
    ? next()
    : res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
}

export function validateEmployee(body) {
  const errors = [];
  if (typeof body.name !== 'string' || body.name.trim().length < 2) errors.push('name must contain at least 2 characters');
  if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) errors.push('valid email is required');
  if (typeof body.department !== 'string' || !body.department.trim()) errors.push('department is required');
  return errors;
}
