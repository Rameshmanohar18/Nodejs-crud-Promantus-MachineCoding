import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../src/models/Admin.js";

const { MONGO_URI, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD, SUPERADMIN_NAME = "Super Admin" } = process.env;
if (!MONGO_URI || !SUPERADMIN_EMAIL || !SUPERADMIN_PASSWORD) {
  throw new Error("Set MONGO_URI, SUPERADMIN_EMAIL, and SUPERADMIN_PASSWORD before seeding");
}
if (SUPERADMIN_PASSWORD.length < 12) throw new Error("SUPERADMIN_PASSWORD must be at least 12 characters");

await mongoose.connect(MONGO_URI);
try {
  const email = SUPERADMIN_EMAIL.trim().toLowerCase();
  const existing = await Admin.findOne({ email });
  if (existing) {
    console.info("SuperAdmin already exists; no changes made.");
  } else {
    await Admin.create({
      name: SUPERADMIN_NAME,
      email,
      passwordHash: await bcrypt.hash(SUPERADMIN_PASSWORD, 12),
      role: "SuperAdmin",
    });
    console.info("SuperAdmin account created.");
  }
} finally {
  await mongoose.disconnect();
}
