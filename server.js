import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import connectDb from "./DB/connection.js";
import setupSwagger from "./Config/Swagger.js";
import requestId from "./Middleware/requestIdMiddleware.js";
import errorHandler from "./Middleware/errorMiddleware.js";
import AppError from "./Utils/AppError.js";
import createAdminRoutes from "./Routes/adminRoutes.js";
import userRoutes from "./Routes/userRoutes.js";

dotenv.config();

// ─── Environment Variable Validation ───────────────────────────────────────────
const requiredEnvVars = ["MONGO_URI", "JWT_SECRET", "JWT_REFRESH_SECRET"];
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error(`❌ FATAL ERROR: Missing required environment variables: ${missingEnvVars.join(", ")}`);
  process.exit(1);
}

const app = express();

// ─── Security Middleware ───────────────────────────────────────────────────────
app.use(helmet());                        // Secure HTTP headers
app.use(cors());                          // Cross-Origin Resource Sharing

// ─── Performance Middleware ────────────────────────────────────────────────────
app.use(compression());                   // Gzip compress all responses

// ─── Request ID ────────────────────────────────────────────────────────────────
app.use(requestId);                       // Attach X-Request-Id to every request

// ─── Rate Limiters ─────────────────────────────────────────────────────────────
const noopLimiter = (_req, _res, next) => next();

const globalLimiter = process.env.NODE_ENV === "test" ? noopLimiter : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: "Too many requests, please try again after 15 minutes" },
});
app.use(globalLimiter);

const authLimiter = process.env.NODE_ENV === "test" ? noopLimiter : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: "Too many login attempts, please try again after 15 minutes" },
});

// ─── Request Logging ───────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));                 // METHOD /path STATUS ms
}

// ─── Body Parser ───────────────────────────────────────────────────────────────
app.use(express.json());

// ─── Database ──────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  connectDb();
}

// ─── Swagger Docs ──────────────────────────────────────────────────────────────
setupSwagger(app);

// ─── Health Routes ─────────────────────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.send("Hello Welcome to the Backend of Admin CRUD Operations");
});

app.get("/check", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// ─── API Routes ────────────────────────────────────────────────────────────────
app.use("/api/admin", createAdminRoutes(authLimiter));
app.use("/api/users", userRoutes);

// ─── 404 Handler for Undefined Routes ──────────────────────────────────────────
app.use((req, _res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server`, 404));
});

// ─── Centralized Error Handler ────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
let server;

if (process.env.NODE_ENV !== "test") {
  server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

// ─── Graceful Shutdown ─────────────────────────────────────────────────────────
const shutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  
  server.close(async () => {
    console.log("HTTP server closed.");
    try {
      await mongoose.connection.close();
      console.log("MongoDB connection closed.");
      process.exit(0);
    } catch (err) {
      console.error("Error closing MongoDB connection:", err);
      process.exit(1);
    }
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// ─── Unhandled Promise Rejection Guard ────────────────────────────────────────
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  server.close(() => process.exit(1));
});

export default app;
