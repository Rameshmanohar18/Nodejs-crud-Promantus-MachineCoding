import { Router } from "express";
import Joi from "joi";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import Admin from "../models/Admin.js";
import RefreshToken from "../models/RefreshToken.js";
import { slidingWindowRateLimit } from "../middleware/slidingWindowRateLimit.js";

const router = Router();
const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: Joi.string().required(),
});
const refreshSchema = Joi.object({ refreshToken: Joi.string().min(40).required() });
const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const issueAccessToken = (admin) => jwt.sign({ role: admin.role }, process.env.JWT_SECRET, {
  subject: admin.id, expiresIn: "15m", algorithm: "HS256",
});
const issueRefreshToken = async (admin) => {
  const token = randomBytes(48).toString("base64url");
  await RefreshToken.create({ tokenHash: hashToken(token), admin: admin._id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) });
  return token;
};

const loginLimiter = process.env.NODE_ENV === "test"
  ? (_req, _res, next) => next()
  : slidingWindowRateLimit({ limit: 5, windowMs: 10_000, keyPrefix: "login" });

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: error.details.map((item) => item.message).join("; ") });
    const admin = await Admin.findOne({ email: value.email }).select("+passwordHash");
    if (!admin || !(await bcrypt.compare(value.password, admin.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const [accessToken, refreshToken] = await Promise.all([issueAccessToken(admin), issueRefreshToken(admin)]);
    res.json({ accessToken, refreshToken, admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (error) { next(error); }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const { error, value } = refreshSchema.validate(req.body);
    if (error) return res.status(400).json({ message: "A valid refreshToken is required" });
    const stored = await RefreshToken.findOneAndDelete({
      tokenHash: hashToken(value.refreshToken), expiresAt: { $gt: new Date() },
    });
    if (!stored) {
      return res.status(401).json({ message: "Refresh token is invalid or expired" });
    }
    const admin = await Admin.findById(stored.admin);
    if (!admin) {
      await stored.deleteOne();
      return res.status(401).json({ message: "Admin account no longer exists" });
    }
    const replacement = await issueRefreshToken(admin);
    res.json({ accessToken: issueAccessToken(admin), refreshToken: replacement });
  } catch (error) { next(error); }
});

router.post("/logout", async (req, res, next) => {
  try {
    const { error, value } = refreshSchema.validate(req.body);
    if (error) return res.status(400).json({ message: "A valid refreshToken is required" });
    await RefreshToken.deleteOne({ tokenHash: hashToken(value.refreshToken) });
    res.status(204).end();
  } catch (error) { next(error); }
});
export default router;
