import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { startAdmin, startCustomer } from '../support.mjs';

const db = useTestSchema('cart_edit');
const quantities = ({ items }) => items.map(({ code, quantity }) => [code, quantity]);
const conflict = (code, skuId) => [409, { code, skuIds: [skuId] }];
const answer = async (pending) => {
  const { status, body } = await pending;
  return [status, body];
};

async function startShop(t, skus) {
  const admin = await startAdmin(t, db);
  const ids = await admin.stocked(skus);
  return { admin, ids, nam: await startCustomer(db, admin.api) };
}

test('AT-05: adds up one SKU and keeps another apart', options, async (t) => {
  const { admin, ids, nam } = await startShop(t, [
    ['G41', 5],
    ['G42', 1],
  ]);
  await nam.add(ids[0]);
  await nam.add(ids[0]);
  const { status, body } = await nam.add(ids[1]);
  assert.equal(status, 200);
  assert.deepEqual(quantities(body), [
    ['G41', 2],
    ['G42', 1],
  ]);
  assert.equal(body.totalVnd, 1_500_000);
  assert.deepEqual(await nam.cart(), body);
  for (const [index, onHand] of [5, 1].entries()) {
    const { available, reserved } = await admin.balance(ids[index]);
    assert.deepEqual([available, reserved], [onHand, 0]);
  }
});

test('AT-06, AT-59: refuses what cannot be sold and keeps the cart', options, async (t) => {
  const { admin, ids, nam } = await startShop(t, [['G41', 5]]);
  const [skuId] = ids;
  await nam.add(skuId, 3);
  const before = await nam.cart();
  assert.deepEqual(await answer(nam.add(skuId, 3)), conflict('INSUFFICIENT_STOCK', skuId));
  assert.deepEqual(await answer(nam.set(skuId, 6)), conflict('INSUFFICIENT_STOCK', skuId));
  for (const quantity of [0, -1, 1.5, 1_001]) {
    const invalid = (field) => [422, { code: 'INVALID_INPUT', field }];
    assert.deepEqual(await answer(nam.set(skuId, quantity)), invalid('quantity'));
    assert.deepEqual(await answer(nam.add(skuId, quantity)), invalid('quantityToAdd'));
  }
  const extra = { quantity: 1, priceVnd: 1 };
  assert.equal((await nam.call('PUT', `/items/${skuId}`, extra)).status, 400);
  assert.equal((await nam.set('abc', 1)).status, 400);
  const evil = { origin: 'https://evil.example' };
  const foreign = await nam.call('DELETE', `/items/${skuId}`, undefined, { headers: evil });
  assert.equal(foreign.body.code, 'CSRF_REJECTED');
  assert.deepEqual(await nam.cart(), before);

  assert.deepEqual(quantities((await nam.add(skuId, 2)).body), [['G41', 5]]);
  assert.equal((await nam.set(skuId, 1)).body.totalVnd, 500_000);
  assert.deepEqual(await answer(nam.remove(skuId)), [200, { items: [], totalVnd: 0 }]);
  assert.deepEqual(await answer(nam.remove(skuId)), [404, { code: 'NOT_FOUND' }]);
  assert.equal((await nam.set(skuId, 1)).status, 404);
  assert.equal((await admin.balance(skuId)).reserved, 0);
});

test('goods that customers reserved cannot be added', options, async (t) => {
  const { ids, nam } = await startShop(t, [['G41', 5]]);
  await db.query('UPDATE inventory SET reserved = 3');
  assert.equal((await nam.add(ids[0], 3)).body.code, 'INSUFFICIENT_STOCK');
  assert.equal((await nam.add(ids[0], 2)).status, 200);
});

test('CART-Q2: drafts, stopped and unknown SKUs all look the same', options, async (t) => {
  const { admin, ids, nam } = await startShop(t, [
    ['G41', 5],
    ['G42', 5],
  ]);
  const draft = await admin.sku(1, { code: 'NEW', size: 'new' });
  await nam.add(ids[0]);
  await admin.patchSku(ids[0], { status: 'STOPPED' });
  for (const skuId of [ids[0], draft.skuId, 999]) {
    assert.deepEqual(await answer(nam.add(skuId)), conflict('SKU_UNAVAILABLE', skuId));
  }
  assert.deepEqual(await answer(nam.set(ids[0], 1)), conflict('SKU_UNAVAILABLE', ids[0]));
  await admin.patchProduct(1, { status: 'STOPPED' });
  assert.deepEqual(await answer(nam.add(ids[1])), conflict('SKU_UNAVAILABLE', ids[1]));
  assert.equal((await nam.remove(ids[0])).status, 200);
});

test('CART-Q4: keeps the order of adding', options, async (t) => {
  const { ids, nam } = await startShop(t, [
    ['A', 5],
    ['B', 5],
    ['C', 5],
  ]);
  for (const index of [2, 0, 1]) await nam.add(ids[index]);
  const codes = ({ body }) => body.items.map(({ code }) => code);
  assert.deepEqual(codes(await nam.set(ids[2], 4)), ['C', 'A', 'B']);
  await nam.remove(ids[2]);
  assert.deepEqual(codes(await nam.add(ids[2])), ['A', 'B', 'C']);
});

test('two devices change one cart at once', options, async (t) => {
  const { ids, nam } = await startShop(t, [
    ['G41', 5],
    ['G42', 5],
  ]);
  for (let round = 0; round < 8; round += 1) {
    await db.query('TRUNCATE carts, cart_items');
    const same = await Promise.all([nam.add(ids[0], 3), nam.add(ids[0], 3)]);
    assert.deepEqual(same.map(({ status }) => status).sort(), [200, 409]);
    assert.deepEqual(quantities(await nam.cart()), [['G41', 3]]);

    await db.query('TRUNCATE carts, cart_items');
    const apart = await Promise.all([nam.add(ids[0]), nam.add(ids[1]), nam.add(ids[0])]);
    assert.deepEqual(new Set(apart.map(({ status }) => status)), new Set([200]));
    assert.deepEqual(quantities(await nam.cart()).sort(), [
      ['G41', 2],
      ['G42', 1],
    ]);
  }
});

test('NFR-04: a storage failure leaves the cart as it was', options, async (t) => {
  const { ids, nam } = await startShop(t, [['G41', 5]]);
  await db.query('ALTER TABLE cart_items ADD CONSTRAINT broken CHECK (qty < 2)');
  try {
    assert.deepEqual(await answer(nam.add(ids[0], 2)), [503, { code: 'TEMPORARILY_UNAVAILABLE' }]);
  } finally {
    await db.query('ALTER TABLE cart_items DROP CONSTRAINT broken');
  }
  assert.equal((await db.query('SELECT FROM carts')).length, 0);
});
