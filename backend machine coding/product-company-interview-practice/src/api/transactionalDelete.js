export async function deleteUserWithAudit({ User, AuditLog, connection }, userId, actorId) {
  const session = await connection.startSession();
  try {
    let deleted;
    await session.withTransaction(async () => {
      deleted = await User.findOneAndDelete({ _id: userId }, { session });
      if (!deleted) throw Object.assign(new Error('User not found'), { status: 404 });
      await AuditLog.create([{ actorId, action: 'USER_DELETED', subjectId: userId, snapshot: { email: deleted.email } }], { session });
    });
    return deleted;
  } finally { await session.endSession(); }
}
