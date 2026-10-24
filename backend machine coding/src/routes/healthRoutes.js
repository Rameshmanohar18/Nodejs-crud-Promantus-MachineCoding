import { Router } from "express";
import mongoose from "mongoose";
import { redis } from "../config/redis.js";

const router = Router();
router.get("/live", (_req, res) => res.status(200).json({ status: "live" }));
router.get("/ready", async (_req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  let redisReady = false;
  try { redisReady = (await redis.ping()) === "PONG"; } catch { /* report unavailable below */ }
  const ready = mongoReady && redisReady;
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "not-ready", checks: { mongodb: mongoReady, redis: redisReady } });
});
export default router;
