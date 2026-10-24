import AppError from "../Utils/AppError.js";

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return next(new AppError("Forbidden", 403));
    }
    next();
  };
};

export default authorizeRoles;
