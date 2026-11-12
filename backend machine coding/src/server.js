import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectRedis, redis } from "./config/redis.js";
import { attachSocketServer } from "./realtime/socket.js";
import { startCronJobs } from "./jobs/cronJobs.js";
import { logger } from "./observability/logger.js";
import { emailQueue } from "./queues/emailQueue.js";

const required = ["MONGO_URI", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);

await mongoose.connect(process.env.MONGO_URI);
try {
  await connectRedis();
} catch (error) {
  logger.warn("Redis unavailable, running without cache", { error: error.message });
}
const server = http.createServer();
const io = attachSocketServer(server);
const app = createApp({ io });
server.on("request", app);
const cronJobs = startCronJobs();
let cpuBaseline = process.cpuUsage();
let tickBaseline = process.hrtime.bigint();
const metricsTimer = setInterval(() => {
  const now = process.hrtime.bigint();
  const elapsedMicros = Number(now - tickBaseline) / 1_000;
  const cpu = process.cpuUsage(cpuBaseline);
  cpuBaseline = process.cpuUsage();
  tickBaseline = now;
  io.to("admin-room").emit("system:metrics", {
    timestamp: new Date().toISOString(),
    memory: process.memoryUsage(),
    cpuPercent: elapsedMicros ? ((cpu.user + cpu.system) / elapsedMicros) * 100 : 0,
  });
}, 5_000);
metricsTimer.unref();

const port = Number(process.env.PORT) || 3001;
server.listen(port, () => logger.info("backend machine coding API listening", { port }));

let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("shutting down", { signal });
  cronJobs.stop();
  clearInterval(metricsTimer);
  try {
    await new Promise((resolve) => io.close(resolve));
    await emailQueue.close();
    await mongoose.disconnect();
    if (redis.status === "ready") await redis.quit();
    process.exit(0);
  } catch (error) {
    logger.error("shutdown failed", { errorMessage: error.message, stack: error.stack });
    process.exit(1);
  }
};
process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
  logger.error("unhandled promise rejection", { reason: String(reason) });
  shutdown("unhandledRejection");
});
