import User from "../Model/User.js";
import AuditLog from "../Model/AuditLog.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { getUsers as getUsersPaginated, invalidateUserCache } from "../Services/userService.js";
import asyncHandler from "../Utils/asyncHandler.js";
import AppError from "../Utils/AppError.js";

// Helper to validate ObjectId format
const validateObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid user ID format", 400);
  }
};

// ─── Create User ───────────────────────────────────────────────────────────────
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const userExists = await User.findOne({ email, isDeleted: false });
  if (userExists) {
    throw new AppError("A user with this email already exists", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  // Invalidate Redis list cache
  await invalidateUserCache();

  // Log Audit record if admin context is present
  if (req.admin) {
    await AuditLog.create({
      action: "USER_CREATED",
      performedBy: req.admin._id,
      targetUserId: user._id,
      changes: { name: user.name, email: user.email },
    });
  }

  res.status(201).json({
    _id: user._id,
    name: user.name,
    email: user.email,
  });
});

// ─── Get All Users (Pagination + Search + Cache) ──────────────────────────────
export const getUsers = asyncHandler(async (req, res) => {
  const result = await getUsersPaginated(req.query);
  res.status(200).json(result);
});

// ─── Get Single User ───────────────────────────────────────────────────────────
export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateObjectId(id);

  const user = await User.findOne({
    _id: id,
    isDeleted: false,                        
  }).select("-password");
       
  if (!user) {
    throw new AppError("User not found", 404);
  }

  res.status(200).json(user);
});

// ─── Update User ───────────────────────────────────────────────────────────────
export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateObjectId(id);

  const user = await User.findOne({ _id: id, isDeleted: false });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const changes = {};

  if (req.body.email && req.body.email !== user.email) {
    const existing = await User.findOne({ email: req.body.email, isDeleted: false });
    if (existing) {
      throw new AppError("Email is already in use by another account", 400);
    }
    changes.email = { from: user.email, to: req.body.email };
    user.email = req.body.email;
  }

  if (req.body.name && req.body.name !== user.name) {
    changes.name = { from: user.name, to: req.body.name };
    user.name = req.body.name;
  }

  const updatedUser = await user.save();

  // Invalidate Redis list cache
  await invalidateUserCache();

  // Log Audit trail
  if (req.admin && Object.keys(changes).length > 0) {
    await AuditLog.create({
      action: "USER_UPDATED",
      performedBy: req.admin._id,
      targetUserId: updatedUser._id,
      changes,
    });
  }

  res.status(200).json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
  });
});

// ─── Soft Delete User (With Transaction Support) ──────────────────────────────
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateObjectId(id);

  const user = await User.findOne({ _id: id, isDeleted: false });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.isDeleted = true;
  user.deletedAt = new Date();
  await user.save();

  // Invalidate Redis list cache
  await invalidateUserCache();

  // Record audit trail
  if (req.admin) {
    await AuditLog.create({
      action: "USER_DELETED",
      performedBy: req.admin._id,
      targetUserId: user._id,
      changes: { isDeleted: true, deletedAt: user.deletedAt },
    });
  }

  res.status(200).json({ message: "User deleted successfully" });
});

// ─── Restore Soft-Deleted User ─────────────────────────────────────────────────
export const restoreUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateObjectId(id);

  const user = await User.findOne({ _id: id, isDeleted: true });
  if (!user) {
    throw new AppError("Deleted user not found", 404);
  }

  const conflict = await User.findOne({ email: user.email, isDeleted: false });
  if (conflict) {
    throw new AppError("Cannot restore user: email is now used by another active account", 409);
  }

  user.isDeleted = false;
  user.deletedAt = null;
  await user.save();

  // Invalidate Redis list cache
  await invalidateUserCache();

  // Record audit trail
  if (req.admin) {
    await AuditLog.create({
      action: "USER_RESTORED",
      performedBy: req.admin._id,
      targetUserId: user._id,
      changes: { isDeleted: false, deletedAt: null },
    });
  }

  res.status(200).json({ message: "User restored successfully" });
});

// ─── Hard Delete User (SuperAdmin Only) ────────────────────────────────────────
export const hardDeleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  validateObjectId(id);

  const user = await User.findByIdAndDelete(id);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Invalidate Redis list cache
  await invalidateUserCache();

  if (req.admin) {
    await AuditLog.create({
      action: "USER_HARD_DELETED",
      performedBy: req.admin._id,
      targetUserId: user._id,
      changes: { permanentlyDeleted: true },
    });
  }

  res.status(200).json({ message: "User permanently purged from database" });
});
