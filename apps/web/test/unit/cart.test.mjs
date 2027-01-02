import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  problemOf,
  setQuantity,
  summarize,
  toggle,
  toPurchaseItem,
} from '../../src/features/cart/selection.ts';

const line = (skuId, values = {}) => ({
  ...{ skuId, productId: 1, name: 'Giày', code: `G${skuId}`, color: null, size: null },
  ...{ quantity: 2, priceVnd: 500_000, available: 5, sellable: true },
  ...values,
});

test('ticks keep the quantity and price the customer saw', () => {
  const ticked = toggle([], line(1));
  const cart = [line(1, { quantity: 4, priceVnd: 550_000 }), line(2)];
  assert.deepEqual(ticked, [toPurchaseItem(line(1))]);
  assert.deepEqual(summarize(ticked, cart), {
    ...{ lineCount: 1, unitCount: 2, totalVnd: 1_100_000, blocked: false },
  });
  assert.equal(setQuantity(ticked, 1, 3)[0].quantity, 3);
  assert.deepEqual(toggle(ticked, line(1)), []);
});

test('goods that cannot be bought block the order', () => {
  assert.equal(problemOf(line(1, { sellable: false }), 1), 'stopped');
  assert.equal(problemOf(line(1, { available: 0 }), 1), 'sold-out');
  assert.equal(problemOf(line(1, { available: 1 }), 2), 'short');
  assert.equal(problemOf(line(1), 5), undefined);
  assert.equal(summarize(toggle([], line(1)), [line(1, { available: 1 })]).blocked, true);
});
