process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-secret-long-enough-for-hmac-signing";
process.env.MONGO_URI = "mongodb://127.0.0.1:27017/not-used";

import { beforeAll, afterAll, beforeEach } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../../src/models/Admin.js";
import User from "../../src/models/User.js";
import AuditLog from "../../src/models/AuditLog.js";
import RefreshToken from "../../src/models/RefreshToken.js";

let replicaSet;
globalThis.testAdminToken = "";

beforeAll(async () => {
  replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replicaSet.getUri());
  await Promise.all([Admin.init(), User.init(), AuditLog.init(), RefreshToken.init()]);
}, 60_000);

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
  const admin = await Admin.create({
    name: "Test Super Admin",
    email: "superadmin@test.local",
    passwordHash: await bcrypt.hash("test-password-123", 4),
    role: "SuperAdmin",
  });
  globalThis.testAdminToken = jwt.sign({ role: admin.role }, process.env.JWT_SECRET, {
    subject: admin.id, expiresIn: "10m", algorithm: "HS256",
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await replicaSet?.stop();
});
