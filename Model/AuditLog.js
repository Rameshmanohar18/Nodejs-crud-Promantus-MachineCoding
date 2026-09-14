import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: ["USER_CREATED", "USER_UPDATED", "USER_DELETED", "USER_RESTORED", "USER_HARD_DELETED"],
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    changes: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for query performance when viewing audit logs for a specific user or admin
auditLogSchema.index({ targetUserId: 1, createdAt: -1 });
auditLogSchema.index({ performedBy: 1, createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
