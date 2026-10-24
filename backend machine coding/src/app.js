import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import path from "node:path";
import { requestIdMiddleware } from "./observability/requestId.js";
import { httpLogger } from "./observability/logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createUserRoutes } from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import avatarRoutes from "./routes/avatarRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

export const createApp = ({ io } = {}) => {
  const app = express();
  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);
  app.use(requestIdMiddleware);
  app.use(httpLogger);
  app.use(helmet());
  app.use(cors({ origin: process.env.WEB_ORIGIN?.split(",") || [], credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: "100kb" }));
  app.use("/uploads", express.static(path.resolve(process.env.UPLOAD_DIR || "uploads"), { dotfiles: "deny", index: false }));
  app.use("/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/admins", adminRoutes);
  app.use("/api/users", createUserRoutes(io));
  app.use("/api/avatar", avatarRoutes);
  app.use((req, res) => res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found`, requestId: req.id }));
  app.use(errorHandler);
  return app;
};

export default createApp();
