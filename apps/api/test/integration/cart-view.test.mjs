import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { countQueries, startAdmin, startCustomer, UNAUTHENTICATED } from '../support.mjs';

const db = useTestSchema('cart_view');
const EMPTY = { items: [], totalVnd: 0 };

test('a new customer has an empty cart and no record of it', options, async (t) => {
  const { api } = await startAdmin(t, db);
  const nam = await startCustomer(db, api);
  const { status, body, headers } = await nam.call('GET', '');
  assert.deepEqual([status, body], [200, EMPTY]);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.equal((await db.query('SELECT FROM carts')).length, 0);
});

test('AT-26, AT-38: the cart belongs to the account, not to the device', options, async (t) => {
  const admin = await startAdmin(t, db);
  const [skuId] = await admin.stocked([['G41', 5]]);
  const nam = await startCustomer(db, admin.api);
  const { body: cart } = await nam.add(skuId, 2);
  await admin.api.logout(nam.session.refresh);
  const old = await nam.call('GET', '');
  assert.deepEqual([old.status, old.body], [401, UNAUTHENTICATED]);

  const other = await startCustomer(db, admin.api, 'binh@example.com');
  assert.deepEqual(await other.cart(), EMPTY);
  for (const answer of [await other.set(skuId, 1), await other.remove(skuId)]) {
    assert.deepEqual([answer.status, answer.body], [404, { code: 'NOT_FOUND' }]);
  }
  const { access: token } = await admin.api.open('nam@example.com');
  assert.deepEqual((await admin.api.call('GET', '/cart', { token })).body, cart);
  assert.equal((await admin.balance(skuId)).reserved, 0);
});

test('shows what the shop says now and keeps the quantities', options, async (t) => {
  const admin = await startAdmin(t, db);
  const [first, second] = await admin.stocked(
    [
      ['G41', 5],
      ['G42', 2],
    ],
    { name: 'Giày' },
  );
  const nam = await startCustomer(db, admin.api);
  await nam.add(second, 2);
  await nam.add(first, 3);
  const images = [
    { imageRef: '/images/all.jpg', skuId: null },
    { imageRef: '/images/42.jpg', skuId: second },
  ];
  await admin.patchProduct(1, { name: 'Giày mới', images });
  await admin.patchSku(first, { code: 'NT41', priceVnd: 550_000 });
  await admin.adjust(first, -4);
  await admin.patchSku(second, { status: 'STOPPED' });
  const common = { productId: 1, name: 'Giày mới', color: null };
  const expected = {
    items: [
      {
        ...common,
        skuId: second,
        code: 'G42',
        size: 'G42',
        imageRef: '/images/42.jpg',
        priceVnd: 500_000,
        available: 2,
        sellable: false,
        quantity: 2,
      },
      {
        ...common,
        skuId: first,
        code: 'NT41',
        size: 'G41',
        imageRef: '/images/all.jpg',
        priceVnd: 550_000,
        available: 1,
        sellable: true,
        quantity: 3,
      },
    ],
    totalVnd: 2_650_000,
  };
  assert.deepEqual(await nam.cart(), expected);

  await admin.patchProduct(1, { status: 'STOPPED', images: [] });
  const { items } = await nam.cart();
  assert.deepEqual(
    items.map(({ sellable, imageRef, quantity }) => [sellable, imageRef, quantity]),
    [
      [false, null, 2],
      [false, null, 3],
    ],
  );
});

test('AT-37: only a signed in customer has a cart', options, async (t) => {
  const admin = await startAdmin(t, db);
  const [skuId] = await admin.stocked([['G41', 5]]);
  for (const [method, path, body] of [
    ['GET', '/cart'],
    ['POST', '/cart/items', { skuId, quantityToAdd: 1 }],
    ['PUT', `/cart/items/${skuId}`, { quantity: 1 }],
    ['DELETE', `/cart/items/${skuId}`],
  ]) {
    const asAdmin = await admin.api.call(method, path, { token: admin.token, body });
    assert.deepEqual([asAdmin.status, asAdmin.body], [403, { code: 'CUSTOMER_REQUIRED' }], method);
    const visitor = await admin.api.call(method, path, { body });
    assert.deepEqual([visitor.status, visitor.body], [401, UNAUTHENTICATED], method);
    assert.equal(visitor.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await db.query('SELECT FROM carts')).length, 0);
});

test('a longer cart needs no more queries', options, async (t) => {
  const admin = await startAdmin(t, db);
  const ids = await admin.stocked([
    ['A', 1],
    ['B', 1],
    ['C', 1],
  ]);
  const nam = await startCustomer(db, admin.api);
  await nam.add(ids[0]);
  const one = await countQueries(nam.cart);
  await nam.add(ids[1]);
  await nam.add(ids[2]);
  assert.equal(await countQueries(nam.cart), one);
});
