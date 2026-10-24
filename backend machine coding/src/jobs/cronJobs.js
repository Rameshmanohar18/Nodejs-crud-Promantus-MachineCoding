import cron from "node-cron";
import mongoose from "mongoose";
import User from "../models/User.js";
import Admin from "../models/Admin.js";
import AuditLog from "../models/AuditLog.js";
import { listUsers } from "../services/userQueries.js";

export const startCronJobs = () => {
  const timezone = process.env.CRON_TIMEZONE || "UTC";
  const cleanup = cron.schedule("0 2 * * *", async () => {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const systemAdmin = await Admin.findOne({ role: "SuperAdmin" }).select("_id").lean();
    if (!systemAdmin) return console.warn("Nightly cleanup skipped: no SuperAdmin available for audit attribution");
    let purged = 0;
    while (true) {
      const session = await mongoose.startSession();
      let batchCount = 0;
      let batchDeleted = 0;
      try {
        await session.withTransaction(async () => {
          const candidates = await User.find({ isDeleted: true, deletedAt: { $lt: cutoff } })
            .select("_id").limit(500).session(session).lean();
          batchCount = candidates.length;
          if (!batchCount) return;
          const ids = candidates.map(({ _id }) => _id);
          await AuditLog.insertMany(ids.map((targetUser) => ({
            action: "USER_PURGED_BY_RETENTION_JOB", performedBy: systemAdmin._id, targetUser,
          })), { session });
          const result = await User.deleteMany({ _id: { $in: ids }, isDeleted: true, deletedAt: { $lt: cutoff } }, { session });
          batchDeleted = result.deletedCount;
        });
      } finally { await session.endSession(); }
      purged += batchDeleted;
      if (batchCount < 500) break;
    }
    console.info("Nightly retention cleanup complete", { purged });
  }, { timezone, name: "soft-delete-retention-cleanup" });

  const warmCache = cron.schedule("0 * * * *", async () => {
    await listUsers({ page: 1, limit: 20, search: "" });
  }, { timezone, name: "user-list-cache-warmup" });

  const weeklyDigest = cron.schedule("0 9 * * 1", async () => {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [newUsers, admins] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: since } }),
      Admin.countDocuments({}),
    ]);
    console.info("Weekly backend digest", { newUsers, admins, since });
  }, { timezone, name: "weekly-activity-digest" });

  return { stop: () => { cleanup.stop(); warmCache.stop(); weeklyDigest.stop(); } };
};
