import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export function issueAccessToken(user, secret = process.env.JWT_ACCESS_SECRET) {
  return jwt.sign({ sub: String(user._id), role: user.role, tenantId: user.tenantId }, secret, { expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' });
}
export function newRefreshToken() { return randomBytes(48).toString('base64url'); }
export function hashToken(token) { return createHash('sha256').update(token).digest('hex'); }
export async function rotateRefreshToken(RefreshSession, presentedToken, user) {
  const replacement = newRefreshToken();
  const updated = await RefreshSession.findOneAndUpdate(
    { tokenHash: hashToken(presentedToken), userId: user._id, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { revokedAt: new Date(), replacedByHash: hashToken(replacement) } }, { new: true },
  );
  if (!updated) throw Object.assign(new Error('Refresh token is invalid, expired, or already used'), { status: 401 });
  await RefreshSession.create({ userId: user._id, tokenHash: hashToken(replacement), expiresAt: new Date(Date.now() + 7 * 86_400_000), revokedAt: null });
  return { accessToken: issueAccessToken(user), refreshToken: replacement };
}
export async function revokeRefreshToken(RefreshSession, token) {
  return RefreshSession.updateOne({ tokenHash: hashToken(token), revokedAt: null }, { $set: { revokedAt: new Date() } });
}
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 12) throw new TypeError('Password must contain at least 12 characters');
  return bcrypt.hash(password, 12);
}
