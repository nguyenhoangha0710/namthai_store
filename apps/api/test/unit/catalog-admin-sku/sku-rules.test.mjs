import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  parseNewSku,
  parseSkuChanges,
} from '../../../dist/application/products/presentation/sku-input.js';
import {
  assertSkuTransition,
  InvalidCatalogStateError,
} from '../../../dist/modules/catalog/domain/sale-status.js';
import {
  skuCode,
  skuOption,
  skuPrice,
  toOptionKey,
} from '../../../dist/modules/catalog/domain/sku.js';

const invalid = (field) => (error) => error.field === field;
const STATUSES = ['DRAFT', 'ACTIVE', 'STOPPED'];

test('CAT-Q9, CAT-Q10: every pair of SKU statuses under every product status', () => {
  for (const productStatus of STATUSES) {
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        const change = () => assertSkuTransition(from, to, productStatus);
        const refused =
          (from === 'DRAFT' && to === 'STOPPED') ||
          (from !== 'DRAFT' && to === 'DRAFT' && productStatus !== 'DRAFT');
        const label = `${productStatus}: ${from} to ${to}`;
        if (refused) assert.throws(change, InvalidCatalogStateError, label);
        else assert.doesNotThrow(change, label);
      }
    }
  }
});

test('CAT-Q5: a code is trimmed, upper case and made of plain characters', () => {
  assert.equal(skuCode(' g41-a_1.b '), 'G41-A_1.B');
  assert.equal(skuCode('A'.repeat(50)).length, 50);
  for (const code of ['', '  ', 'G 41', '-G41', 'GIÀY', 'A'.repeat(51), 'G41\n2']) {
    assert.throws(() => skuCode(code), invalid('code'), JSON.stringify(code));
  }
});

test('CAT-Q7: the price is a whole number from 1 to one billion', () => {
  for (const price of [1, 1_000_000_000]) assert.equal(skuPrice(price), price);
  for (const price of [0, -1, 1.5, 1_000_000_001, NaN]) {
    assert.throws(() => skuPrice(price), invalid('priceVnd'), String(price));
  }
});

test('CAT-Q6: options may be absent but not blank, and compare without case', () => {
  assert.equal(skuOption(null, 'size'), null);
  assert.equal(skuOption(' 42 ', 'size'), '42');
  assert.throws(() => skuOption(' ', 'color'), invalid('color'));
  assert.throws(() => skuOption('x'.repeat(51), 'size'), invalid('size'));
  assert.equal(toOptionKey('TRẮNG'), toOptionKey('trắng'));
  assert.notEqual(toOptionKey('Trắng'), toOptionKey('Trang'));
  assert.equal(toOptionKey(null), '');
});

test('reads a new SKU with its defaults and a change with only what was sent', () => {
  assert.deepEqual(parseNewSku({ code: 'k', priceVnd: 20_000 }), {
    code: 'K',
    color: null,
    size: null,
    priceVnd: 20_000,
    status: 'DRAFT',
  });
  assert.deepEqual(parseSkuChanges({ size: null }), { size: null });
  assert.throws(() => parseNewSku({ code: 'K', priceVnd: '20000' }), invalid('priceVnd'));
  assert.throws(() => parseNewSku({ priceVnd: 1 }), invalid('code'));
  assert.throws(
    () => parseSkuChanges({}),
    (error) => error.getStatus() === 422,
  );
});
