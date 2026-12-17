import test from 'node:test';
import assert from 'node:assert/strict';
import { donationIn, allocate, release, deliver, canMove, effectOf, StockError } from '../services/stock.js';

test('donation adds to available stock', () => assert.equal(donationIn(null, 20).available, 20));
test('allocate moves available to allocated', () => {
  const r = allocate({ available: 20, allocated: 0, delivered: 0 }, 8);
  assert.deepEqual(r, { available: 12, allocated: 8, delivered: 0 });
});
test('cannot allocate more than available', () =>
  assert.throws(() => allocate({ available: 5 }, 6, 'BLANKET'), StockError));
test('deliver moves allocated to delivered', () =>
  assert.deepEqual(deliver({ available: 12, allocated: 8, delivered: 0 }, 8), { available: 12, allocated: 0, delivered: 8 }));
test('release returns stock to available', () =>
  assert.deepEqual(release({ available: 12, allocated: 8, delivered: 0 }, 8), { available: 20, allocated: 0, delivered: 0 }));
test('cannot deliver more than allocated', () => assert.throws(() => deliver({ allocated: 2 }, 3), StockError));
test('finished deliveries cannot be reopened', () => {
  assert.equal(canMove('DELIVERED', 'PENDING'), false);
  assert.equal(canMove('PENDING', 'ASSIGNED'), true);
  assert.equal(canMove('IN_TRANSIT', 'DELIVERED'), true);
});
test('inventory effects only apply once', () => {
  assert.equal(effectOf('IN_TRANSIT', 'DELIVERED'), 'deliver');
  assert.equal(effectOf('ASSIGNED', 'CANCELLED'), 'release');
  assert.equal(effectOf('DELIVERED', 'CANCELLED'), null);
});
