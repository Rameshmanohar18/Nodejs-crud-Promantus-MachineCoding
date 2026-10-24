import express from "express";
import { timingSafeEqual } from "node:crypto";
import {
  registerAdmin,
  loginAdmin,
  refreshToken,
  logoutAdmin,
} from "../Controllers/adminController.js";
import protectAdmin from "../Middleware/adminauthMiddleware.js";
import validate from "../Middleware/validationMiddleware.js";
import AppError from "../Utils/AppError.js";
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
} from "../Validations/authValidation.js";

/**
 * adminRoutes accepts authLimiter from server.js so the strict
 * rate limit (5 req/15min) applies only to login & register.
 */
const createAdminRoutes = (authLimiter) => {
  const router = express.Router();

  // ─── Public Routes (strict rate limited) ────────────────────────────────────
  router.post(
    "/register",
    authLimiter,
    (req, _res, next) => {
      const setupKey = process.env.ADMIN_REGISTRATION_KEY;
      const expected = Buffer.from(setupKey || "");
      const supplied = Buffer.from(req.get("x-admin-setup-key") || "");
      if (
        expected.length === 0 ||
        supplied.length !== expected.length ||
        !timingSafeEqual(supplied, expected)
      ) {
        return next(new AppError("Admin registration is not authorized", 403));
      }
      next();
    },
    validate(registerSchema),
    registerAdmin
  );
  router.post("/login", authLimiter, validate(loginSchema), loginAdmin);
  router.post("/refresh-token", validate(refreshTokenSchema), refreshToken);
  router.post("/logout", validate(logoutSchema), logoutAdmin);

  // ─── Protected Routes ────────────────────────────────────────────────────────
  router.get("/profile", protectAdmin, (req, res) => {
    res.json({
      message: "Admin Profile",
      admin: {
        _id: req.admin._id,
        name: req.admin.name,
        email: req.admin.email,
        role: req.admin.role,
      },
    });
  });

  return router;
};

export default createAdminRoutes;
