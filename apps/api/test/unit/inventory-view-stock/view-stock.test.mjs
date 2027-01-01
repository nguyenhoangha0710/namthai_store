import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSkuFilter } from '../../../dist/application/stock/presentation/stock-input.js';
import {
  toBalance,
  toBalancePage,
} from '../../../dist/application/stock/presentation/stock-views.js';
import { ViewStock } from '../../../dist/application/stock/view-stock.js';
import { StockNotFoundError } from '../../../dist/modules/inventory/application/adjust-inventory.js';

const label = (skuId) => ({
  skuId,
  code: `G${skuId}`,
  productName: 'Giày đá bóng',
  color: null,
  size: String(skuId),
});

function viewing(labels, balances) {
  const asked = [];
  const scope = {
    skus: {
      find: async (id) => labels.find(({ skuId }) => skuId === id) ?? null,
      findPage: async () => ({ skus: labels, total: 9 }),
    },
    stock: { balances: async (ids) => (asked.push(ids), new Map(balances)) },
  };
  return { stock: new ViewStock({ read: async (work) => work(scope) }), asked };
}

test('AT-20: shows on hand, reserved and available apart from each other', async () => {
  const { stock } = viewing([label(41)], [[41, { onHand: 5, reserved: 2 }]]);
  const expected = { ...label(41), onHand: 5, reserved: 2, available: 3 };
  assert.deepEqual(toBalance(await stock.get(41)), expected);
  await assert.rejects(stock.get(42), StockNotFoundError);
});

test('a page keeps its order and asks Inventory once', async () => {
  const { stock, asked } = viewing([label(42), label(41)], [[41, { onHand: 1, reserved: 0 }]]);
  const page = toBalancePage(await stock.list({}, { page: 2, limit: 2 }));
  assert.deepEqual([page.page, page.limit, page.total], [2, 2, 9]);
  assert.deepEqual(
    page.items.map(({ skuId, available }) => [skuId, available]),
    [
      [42, 0],
      [41, 1],
    ],
  );
  assert.deepEqual(asked, [[42, 41]]);
});

test('INV-Q1, INV-Q3: reads a part of a code and a product name', () => {
  const query = { code: ' g4 ', q: ' GIÀY  Đá ', utm_source: 'x' };
  assert.deepEqual(parseSkuFilter(query), { codePart: 'G4', nameKey: 'giay da' });
  assert.deepEqual(parseSkuFilter({}), {});
  for (const field of ['code', 'q']) {
    for (const value of ['', ' ', 'a\0', ['a', 'b']]) {
      assert.throws(
        () => parseSkuFilter({ [field]: value }),
        (error) => error.field === field,
      );
    }
  }
});
