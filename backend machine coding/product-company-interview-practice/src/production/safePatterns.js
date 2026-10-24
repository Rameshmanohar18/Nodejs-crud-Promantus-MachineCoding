import { randomUUID } from 'node:crypto';

// 31/35: persist the idempotency key with a unique database index; in-memory locks aren't sufficient.
export async function idempotentCreate(Model, key, payload, create) {
  const existing = await Model.findOne({ idempotencyKey: key });
  if (existing) return existing;
  try { return await create(payload, key); }
  catch (error) {
    if (error?.code !== 11000) throw error;
    return Model.findOne({ idempotencyKey: key });
  }
}

// 32: cursor-based stream; this avoids materializing a whole collection in process memory.
export async function streamCursor(cursor, transform, writable) {
  for await (const document of cursor) {
    if (!writable.write(transform(document))) await new Promise((resolve, reject) => {
      writable.once('drain', resolve); writable.once('error', reject);
    });
  }
  writable.end();
}

// 33: pair query shape and index; inspect the winning plan with explain('executionStats') in MongoDB.
export const invoiceListIndex = { tenantId: 1, status: 1, createdAt: -1, _id: -1 };

// 34: versioned cache keys make old values unreachable immediately after a write.
export async function cacheAside({ redis, key, ttlSeconds = 60, load, versionKey = `${key}:version` }) {
  const version = await redis.get(versionKey) ?? '0';
  const cacheKey = `${key}:v${version}`;
  const cached = await redis.get(cacheKey);
  if (cached !== null) return JSON.parse(cached);
  const value = await load();
  await redis.set(cacheKey, JSON.stringify(value), 'EX', ttlSeconds);
  return value;
}
export async function invalidateVersion(redis, versionKey) { await redis.incr(versionKey); }

// 35: use a durable processed-event record with a unique key around the side effect.
export async function oncePerEvent(ProcessedEvent, eventId, action) {
  try { await ProcessedEvent.create({ eventId, state: 'processing' }); }
  catch (error) { if (error?.code === 11000) return { duplicate: true }; throw error; }
  try {
    const result = await action();
    await ProcessedEvent.updateOne({ eventId }, { $set: { state: 'completed', completedAt: new Date() } });
    return { duplicate: false, result };
  } catch (error) {
    await ProcessedEvent.updateOne({ eventId }, { $set: { state: 'failed', error: error.message } });
    throw error;
  }
}

// 36: cancel slow outbound work and ensure the caller gets a bounded response time.
export async function withTimeout(operation, timeoutMs, parentSignal) {
  const controller = new AbortController();
  const abortFromParent = () => controller.abort(parentSignal.reason);
  parentSignal?.addEventListener('abort', abortFromParent, { once: true });
  const timer = setTimeout(() => controller.abort(new Error('Downstream request timed out')), timeoutMs);
  try { return await operation(controller.signal); }
  finally { clearTimeout(timer); parentSignal?.removeEventListener('abort', abortFromParent); }
}

// 37: stable keyset pagination; next cursor encodes the last (createdAt, _id) pair.
export function cursorFilter(cursor) {
  if (!cursor) return {};
  const { createdAt, id } = JSON.parse(Buffer.from(cursor, 'base64url').toString());
  return { $or: [{ createdAt: { $lt: new Date(createdAt) } }, { createdAt: new Date(createdAt), _id: { $lt: id } }] };
}
export function encodeCursor(document) {
  return Buffer.from(JSON.stringify({ createdAt: document.createdAt, id: String(document._id) })).toString('base64url');
}

// 38: call from server bootstrap and await all close operations before exiting.
export function registerGracefulShutdown({ server, workers = [], redis, mongoose, timeoutMs = 10_000 }) {
  let closing;
  const shutdown = () => closing ??= (async () => {
    const timeout = setTimeout(() => process.exitCode = 1, timeoutMs);
    timeout.unref();
    await Promise.allSettled(workers.map((worker) => worker.close()));
    await new Promise((resolve) => server.close(resolve));
    await Promise.allSettled([redis?.quit(), mongoose?.connection?.close()]);
    clearTimeout(timeout);
  })();
  process.once('SIGTERM', shutdown); process.once('SIGINT', shutdown);
  return shutdown;
}

// 39: a lightweight request context identifier; loggers should emit JSON with this ID.
export function requestId(req, res, next) {
  const id = req.get('x-request-id')?.slice(0, 100) || randomUUID();
  req.requestId = id; res.set('x-request-id', id); next();
}
