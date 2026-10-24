import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["Admin", "SuperAdmin"],
      default: "Admin",
    },
  },
  { timestamps: true },
);

// ─── Index for login query performance ────────────────────────────────────────
// adminSchema.index({ email: 1 });

export default mongoose.model("Admin", adminSchema);
