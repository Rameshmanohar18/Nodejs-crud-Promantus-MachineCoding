import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCart, transitionOrder } from '../src/api/orders.js';
import { cursorFilter, encodeCursor } from '../src/production/safePatterns.js';

test('cart totals use integer cents and reject invalid quantities', () => {
  assert.equal(calculateCart([{ productId: 'p', quantity: 2, unitPrice: 1.25 }]).subtotalCents, 250);
  assert.throws(() => calculateCart([{ quantity: 0, unitPrice: 3 }]));
});

test('cancelled order cannot be paid later', () => {
  assert.throws(() => transitionOrder({ status: 'cancelled' }, 'paid'), { status: 409 });
});

test('cursor encodes the stable sort tuple', () => {
  const cursor = encodeCursor({ createdAt: new Date('2024-01-01'), _id: '64b000000000000000000000' });
  assert.equal(cursorFilter(cursor).$or.length, 2);
});
