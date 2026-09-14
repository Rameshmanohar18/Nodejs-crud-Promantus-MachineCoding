import User from "../Model/User.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { getUsers as getUsersPaginated } from "../Services/userService.js";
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

  res.status(201).json({
    _id: user._id,
    name: user.name,
    email: user.email,
  });
});

// ─── Get All Users (Pagination + Search) ──────────────────────────────────────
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

  // If email is being changed, verify it isn't already taken by another active user
  if (req.body.email && req.body.email !== user.email) {
    const existing = await User.findOne({ email: req.body.email, isDeleted: false });
    if (existing) {
      throw new AppError("Email is already in use by another account", 400);
    }
    user.email = req.body.email;
  }

  if (req.body.name) {
    user.name = req.body.name;
  }

  const updatedUser = await user.save();

  res.status(200).json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
  });
});

// ─── Soft Delete User ──────────────────────────────────────────────────────────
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

  // Check if an active user already took this email while it was deleted
  const conflict = await User.findOne({ email: user.email, isDeleted: false });
  if (conflict) {
    throw new AppError("Cannot restore user: email is now used by another active account", 409);
  }

  user.isDeleted = false;
  user.deletedAt = null;
  await user.save();

  res.status(200).json({ message: "User restored successfully" });
});