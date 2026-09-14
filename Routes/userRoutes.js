import express from "express";
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  restoreUser,
  hardDeleteUser,
} from "../Controllers/userController.js";

import protectAdmin from "../Middleware/adminauthMiddleware.js";
import authorizeRoles from "../Middleware/roleMiddleware.js";
import validate from "../Middleware/validationMiddleware.js";
import { createUserSchema, updateUserSchema } from "../Validations/authValidation.js";

const router = express.Router();

// ─── Standard Admin Protected Routes ──────────────────────────────────────────
router.post(
  "/",
  protectAdmin,
  validate(createUserSchema),
  createUser
);

router.get("/", protectAdmin, getUsers);
router.get("/:id", protectAdmin, getUserById);
router.put("/:id", protectAdmin, validate(updateUserSchema), updateUser);
router.delete("/:id", protectAdmin, deleteUser); // Soft delete
router.patch("/:id/restore", protectAdmin, restoreUser);

// ─── SuperAdmin Exclusive Route (RBAC) ────────────────────────────────────────
router.delete(
  "/:id/hard-delete",
  protectAdmin,
  authorizeRoles("SuperAdmin"),
  hardDeleteUser
);

export default router;
