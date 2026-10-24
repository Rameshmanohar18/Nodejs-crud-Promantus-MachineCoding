import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true, immutable: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true, immutable: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {}, immutable: true },
}, { timestamps: true, strict: true });

export default mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
