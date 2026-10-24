import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    isDeleted: { type: Boolean, default: false },   // Soft delete flag
    deletedAt: { type: Date, default: null },        // Timestamp of deletion
  },
  { timestamps: true }
);

// ─── Indexes for query performance ────────────────────────────────────────────
// Enforce unique email ONLY among active (non-deleted) users:
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

// Speeds up search by name
userSchema.index({ name: 1 });

// Speeds up all queries that filter active users
userSchema.index({ isDeleted: 1 });

// Compound index: most queries filter by isDeleted + sort by createdAt
userSchema.index({ isDeleted: 1, createdAt: -1 });

export default mongoose.model("User", userSchema);
