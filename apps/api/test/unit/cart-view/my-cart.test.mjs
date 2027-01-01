import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MyCart } from '../../../dist/application/shopping/my-cart.js';
import { toCart } from '../../../dist/application/shopping/presentation/cart-view.js';
import {
  AuthorizeCustomer,
  CustomerRequiredError,
} from '../../../dist/modules/identity/application/authorize-customer.js';

const offer = (skuId, priceVnd, sellable = true) => ({
  skuId,
  productId: 1,
  code: `G${skuId}`,
  name: 'Giày đá bóng',
  color: null,
  size: String(skuId),
  priceVnd,
  sellable,
  imageRef: null,
});

function cartOf(lines, offers, available) {
  const asked = [];
  const scope = {
    carts: { lines: async (customerId) => (asked.push(customerId), lines) },
    offers: { findOffers: async () => new Map(offers.map((item) => [item.skuId, item])) },
    stock: { available: async () => new Map(available) },
  };
  return { asked, cart: new MyCart({ read: async (work) => work(scope) }) };
}

test('CART-Q6: prices every line now, also one that cannot be bought', async () => {
  const lines = [
    { skuId: 42, quantity: 1 },
    { skuId: 41, quantity: 2 },
  ];
  const offers = [offer(41, 500_000), offer(42, 20_000, false)];
  const { cart, asked } = cartOf(lines, offers, [[41, 1]]);
  assert.deepEqual(toCart(await cart.get(7)), {
    items: [
      { ...offers[1], available: 0, quantity: 1 },
      { ...offers[0], available: 1, quantity: 2 },
    ],
    totalVnd: 1_020_000,
  });
  assert.deepEqual(asked, [7]);
});

test('an empty cart costs nothing', async () => {
  assert.deepEqual(toCart(await cartOf([], [], []).cart.get(7)), { items: [], totalVnd: 0 });
});

test('BR-020: only a customer has a cart', async () => {
  const as = (role) => new AuthorizeCustomer({ execute: async () => ({ accountId: 1, role }) });
  assert.equal((await as('CUSTOMER').execute('token')).accountId, 1);
  await assert.rejects(as('ADMIN').execute('token'), CustomerRequiredError);
});
