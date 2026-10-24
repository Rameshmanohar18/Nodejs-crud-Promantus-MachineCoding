import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["Admin", "SuperAdmin"], default: "Admin" },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  avatar: { type: String, default: null },
}, { timestamps: true });

userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
userSchema.index({ isDeleted: 1, createdAt: -1 });

export default mongoose.models.User || mongoose.model("User", userSchema);
