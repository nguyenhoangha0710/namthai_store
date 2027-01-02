import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findChanges, purchaseReducer, totalOf } from '../../src/features/checkout/purchase.ts';

const items = [
  { skuId: 1, name: 'Giày', code: 'G41', color: null, size: '41', quantity: 2, expectedPrice: 500 },
  { skuId: 2, name: 'Keo', code: 'K', color: null, size: null, quantity: 1, expectedPrice: 200 },
];
const run = (...events) => events.reduce(purchaseReducer, undefined);
const start = { type: 'start', order: { source: 'CART', items }, changes: [] };
const confirm = { type: 'confirm', key: 'first' };

test('a repeat sends the same key and body', () => {
  const sent = run(start, confirm);
  const again = run(start, confirm, { type: 'answer-lost' }, { type: 'retry' });
  assert.equal(again.step, 'sending');
  assert.deepEqual(again.attempt, sent.attempt);
  assert.deepEqual(sent.attempt, {
    key: 'first',
    body: {
      purchaseSource: 'CART',
      items: [
        { skuId: 1, quantity: 2, expectedPrice: 500 },
        { skuId: 2, quantity: 1, expectedPrice: 200 },
      ],
    },
  });
});

test('an attempt without an answer cannot be replaced or confirmed again', () => {
  const unknown = run(start, confirm, { type: 'answer-lost' });
  assert.equal(purchaseReducer(unknown, start), unknown);
  assert.equal(purchaseReducer(unknown, { type: 'confirm', key: 'second' }), unknown);
});

test('a new price needs a new agreement and a new key', () => {
  const changes = [{ skuId: 1, expectedPrice: 500, currentPrice: 550 }];
  const asked = run(start, confirm, { type: 'price-changed', changes });
  assert.deepEqual([asked.step, asked.changes, totalOf(asked.items)], ['review', changes, 1200]);
  const agreed = purchaseReducer(asked, { type: 'confirm', key: 'second' });
  assert.equal(agreed.attempt.key, 'second');
  assert.equal(agreed.attempt.body.items[0].expectedPrice, 550);
  assert.equal(totalOf(agreed.items), 1300);
});

test('finds prices that moved since the customer looked', () => {
  const now = [
    { skuId: 1, priceVnd: 550 },
    { skuId: 2, priceVnd: 200 },
  ];
  assert.deepEqual(findChanges(items, now), [{ skuId: 1, expectedPrice: 500, currentPrice: 550 }]);
  assert.deepEqual(findChanges(items, []), []);
});
