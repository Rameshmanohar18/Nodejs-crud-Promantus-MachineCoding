import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import { mkdirSync } from "node:fs";

const transports = [new winston.transports.Console()];
if (process.env.NODE_ENV !== "test") {
  mkdirSync("logs", { recursive: true });
  transports.push(new DailyRotateFile({
    filename: "logs/application-%DATE%.log", datePattern: "YYYY-MM-DD", maxFiles: "14d", zippedArchive: true,
  }));
  transports.push(new DailyRotateFile({
    filename: "logs/error-%DATE%.log", datePattern: "YYYY-MM-DD", level: "error", maxFiles: "30d", zippedArchive: true,
  }));
}

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "debug"),
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format((info) => {
      for (const secret of ["password", "passwordHash", "token", "authorization"]) delete info[secret];
      return info;
    })(),
    winston.format.json()
  ),
  transports,
});

export const httpLogger = (req, res, next) => {
  const startedAt = process.hrtime.bigint();
  res.once("finish", () => req.log.info("http request", {
    method: req.method,
    path: req.originalUrl,
    statusCode: res.statusCode,
    durationMs: Number(process.hrtime.bigint() - startedAt) / 1e6,
    ip: req.ip,
  }));
  next();
};
