import "dotenv/config";
import { Worker } from "bullmq";
import nodemailer from "nodemailer";
import { redisConnection } from "../config/redis.js";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "localhost",
  port: Number(process.env.SMTP_PORT) || 1025,
  secure: process.env.SMTP_SECURE === "true",
  ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } } : {}),
});

const worker = new Worker("welcome-email", async (job) => {
  const { email, name } = job.data;
  await transporter.sendMail({
    from: process.env.SMTP_FROM || "backend@example.local",
    to: email,
    subject: "Welcome",
    text: `Welcome, ${name}!`,
  });
}, { connection: redisConnection, concurrency: 5 });

worker.on("failed", (job, error) => console.error(`Email job ${job?.id} failed:`, error));

const stop = async () => {
  await worker.close();
  await transporter.close();
  process.exit(0);
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
