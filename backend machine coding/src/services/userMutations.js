import mongoose from "mongoose";
import User from "../models/User.js";
import AuditLog from "../models/AuditLog.js";
import { invalidateUserLists } from "./userCache.js";

export const updateUserWithAudit = async ({ userId, actorId, changes }) => {
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      updated = await User.findOneAndUpdate(
        { _id: userId, isDeleted: false },
        { $set: changes },
        { new: true, runValidators: true, session, projection: { passwordHash: 0 } }
      );
      if (!updated) {
        const error = new Error("Active user not found");
        error.statusCode = 404;
        throw error;
      }
      await AuditLog.create([{
        action: "USER_UPDATED",
        performedBy: actorId,
        targetUser: userId,
        metadata: { fields: Object.keys(changes) },
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  await invalidateUserLists();
  return updated;
};

export const softDeleteUserWithAudit = async ({ userId, actorId }) => {
  const session = await mongoose.startSession();
  let deleted;
  try {
    await session.withTransaction(async () => {
      deleted = await User.findOneAndUpdate(
        { _id: userId, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } },
        { new: true, session }
      );
      if (!deleted) {
        const error = new Error("Active user not found");
        error.statusCode = 404;
        throw error;
      }
      await AuditLog.create([{
        action: "USER_DELETED",
        performedBy: actorId,
        targetUser: userId,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  await invalidateUserLists();
  return deleted;
};

export const restoreUserWithAudit = async ({ userId, actorId }) => {
  const session = await mongoose.startSession();
  let restored;
  try {
    await session.withTransaction(async () => {
      restored = await User.findOneAndUpdate(
        { _id: userId, isDeleted: true },
        { $set: { isDeleted: false, deletedAt: null } },
        { new: true, runValidators: true, session }
      );
      if (!restored) {
        const error = new Error("Deleted user not found");
        error.statusCode = 404;
        throw error;
      }
      await AuditLog.create([{
        action: "USER_RESTORED",
        performedBy: actorId,
        targetUser: userId,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  await invalidateUserLists();
  return restored;
};
