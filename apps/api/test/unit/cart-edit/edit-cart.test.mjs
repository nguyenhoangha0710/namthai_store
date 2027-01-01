import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  parseNewLine,
  parseQuantity,
} from '../../../dist/application/shopping/presentation/cart-input.js';
import { ShopSupply } from '../../../dist/application/shopping/shop-supply.js';
import {
  CartLineNotFoundError,
  EditCart,
} from '../../../dist/modules/cart/application/edit-cart.js';
import {
  InsufficientStockError,
  SkuUnavailableError,
} from '../../../dist/modules/cart/domain/cart-line.js';

const CUSTOMER = 7;
const invalid = (field) => (error) => error.field === field;

// Holds one cart. The supply is the same for every SKU.
function editing(quantities, { sellable = true, available = 5 } = {}) {
  const cart = new Map(Object.entries(quantities).map(([id, qty]) => [Number(id), qty]));
  const locks = [];
  const store = {
    openLocked: async () => void locks.push('open'),
    lock: async () => void locks.push('lock'),
    quantityOf: async (_, skuId) => {
      assert.equal(locks.length, 1, 'reads only under the lock');
      return cart.get(skuId) ?? 0;
    },
    save: async (_, { skuId, quantity }) => void cart.set(skuId, quantity),
    remove: async (_, skuId) => cart.delete(skuId),
  };
  const editor = new EditCart(store, { of: async () => ({ sellable, available }) });
  return { editor, cart };
}

test('AT-59: adds to what is there, up to what can be sold', async () => {
  const refused = editing({ 41: 3 });
  const add = (quantity) => ({ skuId: 41, quantity });
  await assert.rejects(refused.editor.add(CUSTOMER, add(3)), InsufficientStockError);
  assert.equal(refused.cart.get(41), 3);
  const accepted = editing({ 41: 3 });
  await accepted.editor.add(CUSTOMER, add(2));
  assert.equal(accepted.cart.get(41), 5);
});

test('AT-05: another SKU gets a line of its own', async () => {
  const { editor, cart } = editing({ 41: 2 });
  await editor.add(CUSTOMER, { skuId: 42, quantity: 1 });
  assert.deepEqual(
    [...cart],
    [
      [41, 2],
      [42, 1],
    ],
  );
});

test('CART-Q1: a line that is too long can only shrink to what is left', async () => {
  const line = (quantity) => ({ skuId: 41, quantity });
  const refused = editing({ 41: 5 }, { available: 3 });
  await assert.rejects(refused.editor.set(CUSTOMER, line(4)), InsufficientStockError);
  const accepted = editing({ 41: 5 }, { available: 3 });
  await accepted.editor.set(CUSTOMER, line(3));
  assert.equal(accepted.cart.get(41), 3);
});

test('a SKU that is not on sale can be removed but not bought', async () => {
  const stopped = () => editing({ 41: 1 }, { sellable: false });
  const line = { skuId: 41, quantity: 1 };
  await assert.rejects(stopped().editor.add(CUSTOMER, line), SkuUnavailableError);
  await assert.rejects(stopped().editor.set(CUSTOMER, line), SkuUnavailableError);
  const { editor, cart } = stopped();
  await editor.remove(CUSTOMER, 41);
  assert.equal(cart.size, 0);
});

test('a line that is gone cannot be changed or removed', async () => {
  const line = { skuId: 41, quantity: 1 };
  await assert.rejects(editing({}).editor.set(CUSTOMER, line), CartLineNotFoundError);
  await assert.rejects(editing({}).editor.remove(CUSTOMER, 41), CartLineNotFoundError);
});

test('CART-Q5: at most a thousand of one SKU, also when adding up', async () => {
  const { editor, cart } = editing({ 41: 999 }, { available: 5_000 });
  await assert.rejects(editor.add(CUSTOMER, { skuId: 41, quantity: 2 }), invalid('quantityToAdd'));
  assert.equal(cart.get(41), 999);
});

test('AT-06: reads whole quantities from one to a thousand', () => {
  assert.deepEqual(parseNewLine({ skuId: 41, quantityToAdd: 1 }), { skuId: 41, quantity: 1 });
  assert.equal(parseQuantity({ quantity: 1_000 }), 1_000);
  for (const quantity of [0, -1, 1.5, '2', null, undefined, 1_001]) {
    assert.throws(() => parseQuantity({ quantity }), invalid('quantity'), String(quantity));
    const line = { skuId: 41, quantityToAdd: quantity };
    assert.throws(() => parseNewLine(line), invalid('quantityToAdd'), String(quantity));
  }
  for (const skuId of [0, '41', undefined]) {
    assert.throws(() => parseNewLine({ skuId, quantityToAdd: 1 }), invalid('skuId'));
  }
  for (const body of [null, [], { quantity: 1, customerId: 9 }]) {
    assert.throws(
      () => parseQuantity(body),
      (error) => error.getStatus() === 400,
    );
  }
});

test('CART-Q2: an unknown SKU is simply not for sale', async () => {
  const supply = new ShopSupply(
    { findOffers: async () => new Map([[41, { sellable: true }]]) },
    { available: async () => new Map([[41, 5]]) },
  );
  assert.deepEqual(await supply.of(41), { sellable: true, available: 5 });
  assert.deepEqual(await supply.of(9), { sellable: false, available: 0 });
});
