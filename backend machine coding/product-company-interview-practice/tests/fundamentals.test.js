import test from 'node:test';
import assert from 'node:assert/strict';
import { deepClone, TTLCache } from '../src/fundamentals/data.js';
import { promiseAll, runWithConcurrency } from '../src/fundamentals/async.js';
import { transitionOrder } from '../src/api/orders.js';
import { cursorFilter } from '../src/production/safePatterns.js';

test('promiseAll preserves input order and assimilates values', async () => {
  assert.deepEqual(await promiseAll([Promise.resolve(2), 1]), [2, 1]);
});

test('concurrency runner preserves result order while limiting active work', async () => {
  let active = 0; let peak = 0;
  const tasks = Array.from({ length: 7 }, (_, value) => async () => {
    active += 1; peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 2)); active -= 1; return value;
  });
  assert.deepEqual(await runWithConcurrency(tasks, 2), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(peak, 2);
});

test('TTL cache expires lazily', async () => {
  const cache = new TTLCache().set('x', 3, 5);
  assert.equal(cache.get('x'), 3);
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(cache.get('x'), undefined);
});

test('deep clone preserves cycles and map values', () => {
  const source = { map: new Map([['x', { n: 1 }]]) }; source.self = source;
  const copy = deepClone(source);
  assert.notEqual(copy, source); assert.equal(copy.self, copy);
  assert.deepEqual(copy.map.get('x'), { n: 1 });
});

test('order state machine rejects invalid transitions', () => {
  assert.throws(() => transitionOrder({ status: 'cancelled' }, 'paid'), { status: 409 });
});

test('keyset filter applies an exclusive tuple boundary', () => {
  const filter = cursorFilter(Buffer.from(JSON.stringify({ createdAt: '2025-01-01', id: 'abc' })).toString('base64url'));
  assert.equal(filter.$or.length, 2);
});
