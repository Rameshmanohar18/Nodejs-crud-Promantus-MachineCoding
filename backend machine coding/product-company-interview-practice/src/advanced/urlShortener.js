import { randomBytes } from 'node:crypto';

export function makeShortCode(bytes = 6) { return randomBytes(bytes).toString('base64url'); }

export async function createShortUrl(Url, { originalUrl, ownerId, expiresAt }) {
  const parsed = new URL(originalUrl);
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new TypeError('Only http and https URLs are supported');
  return Url.create({ originalUrl: parsed.href, shortCode: makeShortCode(), ownerId, expiresAt });
}

export async function recordClickAndResolve(Url, shortCode) {
  const result = await Url.findOneAndUpdate(
    { shortCode, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
    { $inc: { clicks: 1 } }, { new: true, projection: { originalUrl: 1 } },
  );
  return result?.originalUrl ?? null;
}
