import fs from "node:fs";
import { pipeline } from "node:stream/promises";
import { Writable } from "node:stream";
import csvParser from "csv-parser";
import { format } from "fast-csv";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { invalidateUserLists } from "./userCache.js";

export const importUsersCsv = async (filePath, { batchSize = 500 } = {}) => {
  const stats = { inserted: 0, rejected: 0, errors: [] };
  let batch = [];
  const flush = async () => {
    if (!batch.length) return;
    const current = batch;
    batch = [];
    try {
      const inserted = await User.insertMany(current, { ordered: false });
      stats.inserted += inserted.length;
    } catch (error) {
      stats.inserted += error.insertedDocs?.length || 0;
      const failures = error.writeErrors || [];
      stats.rejected += failures.length;
      const remaining = Math.max(0, 20 - stats.errors.length);
      stats.errors.push(...failures.slice(0, remaining).map((item) => ({ row: item.index, message: item.errmsg })));
    }
  };
  const sink = new Writable({
    objectMode: true,
    write(row, _encoding, callback) {
      (async () => {
        const name = String(row.name || "").trim();
        const email = String(row.email || "").trim().toLowerCase();
        const password = String(row.password || "");
        if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
          stats.rejected += 1;
          return;
        }
        batch.push({ name, email, passwordHash: await bcrypt.hash(password, 10) });
        if (batch.length >= batchSize) await flush();
      })().then(() => callback(), callback);
    },
    final(callback) { flush().then(() => callback(), callback); },
  });
  try {
    await pipeline(fs.createReadStream(filePath), csvParser({ maxRowBytes: 1024 * 1024 }), sink);
  } finally {
    await fs.promises.rm(filePath, { force: true });
  }
  await invalidateUserLists();
  return stats;
};

export const exportUsersCsv = async (res) => {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="users.csv"');
  const safeCell = (value) => /^[=+\-@\t\r]/.test(String(value)) ? `'${value}` : value;
  const cursor = User.find({ isDeleted: false }).select("name email createdAt").lean().cursor().map((user) => ({
    ...user,
    name: safeCell(user.name),
    email: safeCell(user.email),
  }));
  await pipeline(cursor, format({ headers: true }), res);
};
