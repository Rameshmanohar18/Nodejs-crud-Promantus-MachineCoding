export const authorizeRole = (...allowedRoles) => (req, res, next) => {
  if (!req.actor || !allowedRoles.includes(req.actor.role)) {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
};
