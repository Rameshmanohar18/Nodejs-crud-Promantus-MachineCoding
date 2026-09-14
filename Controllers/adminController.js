import Admin from "../Model/admin.js";
import RefreshToken from "../Model/RefreshToken.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../Services/authService.js";
import asyncHandler from "../Utils/asyncHandler.js";
import AppError from "../Utils/AppError.js";

// ─── Register Admin ────────────────────────────────────────────────────────────
export const registerAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const adminExists = await Admin.findOne({ email });
  if (adminExists) {
    throw new AppError("Admin with this email already exists", 400);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const admin = await Admin.create({
    name,
    email,
    password: hashedPassword,
    role: "Admin", // Force default Admin role for public registration
  });

  const accessToken = generateAccessToken(admin);
  const refreshToken = await generateRefreshToken(admin);

  res.status(201).json({
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    accessToken,
    refreshToken,
  });
});

// ─── Login Admin ───────────────────────────────────────────────────────────────
export const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const admin = await Admin.findOne({ email });

  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    throw new AppError("Invalid email or password", 401);
  }

  const accessToken = generateAccessToken(admin);
  const refreshToken = await generateRefreshToken(admin);

  res.json({
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    accessToken,
    refreshToken,
  });
});

// ─── Refresh Access Token ──────────────────────────────────────────────────────
export const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError("Refresh token is required", 400);
  }

  const stored = await RefreshToken.findOne({ token: refreshToken });
  if (!stored) {
    throw new AppError("Invalid refresh token", 403);
  }

  if (stored.expiresAt < new Date()) {
    await RefreshToken.deleteOne({ token: refreshToken });
    throw new AppError("Refresh token has expired, please log in again", 403);
  }

  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

  const admin = await Admin.findById(decoded.id);
  if (!admin) {
    throw new AppError("Admin not found", 403);
  }

  const newAccessToken = generateAccessToken(admin);

  res.json({ accessToken: newAccessToken });
});

// ─── Logout Admin ──────────────────────────────────────────────────────────────
export const logoutAdmin = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new AppError("Refresh token is required", 400);
  }

  await RefreshToken.deleteOne({ token: refreshToken });

  res.json({ message: "Logged out successfully" });
});
