import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  parsePurchase,
  parseRequestKey,
} from '../../../dist/application/ordering/presentation/ticket-input.js';
import {
  assertAgreed,
  PriceChangedError,
  purchase,
  SkusUnavailableError,
} from '../../../dist/modules/orders/domain/purchase.js';
import { InvalidFieldError } from '../../../dist/shared/text.js';

const line = (skuId, quantity = 1, expectedPrice = 500_000) => ({
  skuId,
  quantity,
  expectedPrice,
});
const offer = (priceVnd, sellable = true) => ({ priceVnd, sellable });

test('AT-65: names the field that is wrong', () => {
  const refused = [
    ['purchaseSource', 'GIFT', [line(1)]],
    ['items', 'CART', []],
    ['items', 'CART', undefined],
    ['items', 'BUY_NOW', [line(1), line(2)]],
    ['items[1].skuId', 'CART', [line(1, 1), line(1, 2)]],
    ['items[0].skuId', 'CART', [line('1')]],
    ['items[0].quantity', 'CART', [line(1, 0)]],
    ['items[0].quantity', 'CART', [line(1, 1.5)]],
    ['items[0].quantity', 'CART', [line(1, '1')]],
    ['items[1].expectedPrice', 'CART', [line(1), line(2, 1, -1)]],
    ['items[0].expectedPrice', 'CART', [line(1, 1, null)]],
  ];
  for (const [field, purchaseSource, items] of refused) {
    assert.throws(() => parsePurchase({ purchaseSource, items }), new InvalidFieldError(field));
  }
  const malformed = { purchaseSource: 'CART', items: [{ ...line(1), customerId: 2 }] };
  assert.throws(() => parsePurchase(malformed), { status: 400 });
});

test('ORD-Q4: at most 1.000 of a SKU and 100 lines', () => {
  const lines = (count) => Array.from({ length: count }, (_, index) => line(index + 1, 1_000));
  assert.equal(purchase('CART', lines(100)).lines.length, 100);
  assert.throws(() => purchase('CART', lines(101)), new InvalidFieldError('items'));
  assert.throws(
    () => purchase('CART', [line(1, 1_001)]),
    new InvalidFieldError('items[0].quantity'),
  );
});

test('ORD-Q1: a request key is visible ASCII without spaces', () => {
  for (const key of ['M1', '!~', 'x'.repeat(100)]) assert.equal(parseRequestKey(key), key);
  for (const key of [undefined, '', ' ', 'M 1', 'M1, M2', 'é', 'x'.repeat(101)]) {
    assert.throws(() => parseRequestKey(key), { status: 400 });
  }
});

test('AT-11, AT-34: every line must have the price the customer agreed to', () => {
  const asked = purchase('CART', [line(70, 1, 20_000), line(41, 2)]);
  assertAgreed(asked, new Map([41, 70].map((id) => [id, offer(id === 41 ? 500_000 : 20_000)])));
  for (const currentPrice of [550_000, 480_000]) {
    const offers = new Map([
      [41, offer(currentPrice)],
      [70, offer(20_000)],
    ]);
    assert.throws(
      () => assertAgreed(asked, offers),
      (error) => {
        assert.ok(error instanceof PriceChangedError);
        assert.deepEqual(error.changes, [{ skuId: 41, expectedPrice: 500_000, currentPrice }]);
        assert.equal(error.newTotalVnd, 2 * currentPrice + 20_000);
        return true;
      },
    );
  }
});

test('ORD-Q2, ORD-Q3: names all SKUs that are not for sale before any price', () => {
  const offers = new Map([
    [1, offer(1)],
    [2, offer(500_000, false)],
  ]);
  assert.throws(
    () => assertAgreed(purchase('CART', [line(3), line(2), line(1)]), offers),
    (error) => error instanceof SkusUnavailableError && String(error.skuIds) === '2,3',
  );
});
