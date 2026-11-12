import { Router } from "express";
import bcrypt from "bcryptjs";
import Joi from "joi";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { listUsers } from "../services/userQueries.js";
import { invalidateUserLists } from "../services/userCache.js";
import { restoreUserWithAudit, softDeleteUserWithAudit, updateUserWithAudit } from "../services/userMutations.js";
import { emitAdminEvent } from "../realtime/socket.js";
import { slidingWindowRateLimit } from "../middleware/slidingWindowRateLimit.js";
import csvRoutes from "./csvRoutes.js";

const createSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(8).max(128).required(),
});
const updateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }),
}).min(1);

const validate = (schema, body) => {
  const { error, value } = schema.validate(body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const invalid = new Error(error.details.map((item) => item.message).join("; "));
    invalid.statusCode = 400;
    throw invalid;
  }
  return value;
};

export const createUserRoutes = (io) => {
  const router = Router();
  router.use(authenticate);
  router.use("/csv", csvRoutes);
  const readLimiter = process.env.NODE_ENV === "test"
    ? (_req, _res, next) => next()
    : slidingWindowRateLimit({ limit: 100, windowMs: 60_000, keyPrefix: "user-reads" });

  router.get("/", readLimiter, async (req, res, next) => {
    try {
      res.json(await listUsers({ page: req.query.page, limit: req.query.limit, search: req.query.search }));
    } catch (error) { next(error); }
  });

  router.post("/", authorizeRole("Admin", "SuperAdmin"), async (req, res, next) => {
    try {
      const input = validate(createSchema, req.body);
      const user = await User.create({
        name: input.name,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 12),
      });
      await invalidateUserLists();
      if (process.env.NODE_ENV !== "test") {
        try {
          const { emailQueue } = await import("../queues/emailQueue.js");
          await emailQueue.add("welcome", { email: user.email, name: user.name }, {
            attempts: 5, backoff: { type: "exponential", delay: 1000 }, removeOnComplete: 1000,
          });
        } catch (queueError) {
          req.log?.error("welcome-email enqueue failed", { errorMessage: queueError.message, userId: user.id });
        }
      }
      emitAdminEvent(io, "user:created", { id: user.id, name: user.name, email: user.email });
      res.status(201).json({ id: user.id, name: user.name, email: user.email });
    } catch (error) { next(error); }
  });

  router.put("/:id", authorizeRole("Admin", "SuperAdmin"), async (req, res, next) => {
    try {
      const changes = validate(updateSchema, req.body);
      const user = await updateUserWithAudit({ userId: req.params.id, actorId: req.actor._id, changes });
      emitAdminEvent(io, "user:status_changed", { id: user.id, changes: Object.keys(changes) });
      res.json({ id: user.id, name: user.name, email: user.email });
    } catch (error) { next(error); }
  });

  router.delete("/:id", authorizeRole("Admin", "SuperAdmin"), async (req, res, next) => {
    try {
      const user = await softDeleteUserWithAudit({ userId: req.params.id, actorId: req.actor._id });
      emitAdminEvent(io, "user:status_changed", { id: user.id, isDeleted: true });
      res.json({ message: "User soft-deleted" });
    } catch (error) { next(error); }
  });

  router.patch("/:id/restore", authorizeRole("Admin", "SuperAdmin"), async (req, res, next) => {
    try {
      const restored = await restoreUserWithAudit({ userId: req.params.id, actorId: req.actor._id });
      emitAdminEvent(io, "user:status_changed", { id: restored.id, isDeleted: false });
      res.json({ message: "User restored" });
    } catch (error) { next(error); }
  });

  router.delete("/:id/hard-delete", authorizeRole("SuperAdmin"), async (req, res, next) => {
    try {
      const session = await User.startSession();
      try {
        await session.withTransaction(async () => {
          const user = await User.findOne({ _id: req.params.id, isDeleted: true }).session(session);
          if (!user) {
            const error = new Error("Deleted user not found");
            error.statusCode = 404;
            throw error;
          }
          await AuditLog.create([{ action: "USER_HARD_DELETED", performedBy: req.actor._id, targetUser: user._id }], { session });
          await User.deleteOne({ _id: user._id, isDeleted: true }, { session });
        });
      } finally { await session.endSession(); }
      await invalidateUserLists();
      res.json({ message: "User permanently deleted" });
    } catch (error) { next(error); }
  });

  return router;
};
