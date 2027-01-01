import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { addAccount, countQueries, startAdmin } from '../support.mjs';

const db = useTestSchema('inventory_view_stock');
const invalid = (field) => ({ code: 'INVALID_INPUT', field });
const codes = async (admin, query) =>
  (await admin.send('GET', `/inventory${query}`)).body.items.map(({ code }) => code);

test('AT-20, AT-50: a new SKU has nothing, then shows three numbers', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product({ name: 'Giày đá bóng' });
  const { skuId } = await admin.sku(productId, { code: 'G41', size: '41' });
  const label = { skuId, code: 'G41', productName: 'Giày đá bóng', color: null, size: '41' };
  const response = await admin.send('GET', `/inventory/${skuId}`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(response.body, { ...label, onHand: 0, reserved: 0, available: 0 });
  await db.query('UPDATE inventory SET on_hand = 5, reserved = 2');
  const stocked = { ...label, onHand: 5, reserved: 2, available: 3 };
  assert.deepEqual(await admin.balance(skuId), stocked);
  const { body } = await admin.send('GET', '/inventory');
  assert.deepEqual(body, { items: [stocked], page: 1, limit: 20, total: 1 });
});

test('finds SKUs by current code and by product name', options, async (t) => {
  const admin = await startAdmin(t, db);
  const shoes = await admin.product({ name: 'Giày đá bóng' });
  const old = await admin.sku(shoes.productId, { code: 'OLD', size: '41' });
  await admin.sku(shoes.productId, { code: 'G42', size: '42' });
  await admin.patchSku(old.skuId, { code: 'G41' });
  const tape = await admin.product({ name: 'Băng keo 100%' });
  await admin.sku(tape.productId, { code: 'K_G4' });
  assert.deepEqual(await codes(admin, '?code=g4'), ['G41', 'G42', 'K_G4']);
  assert.deepEqual(await codes(admin, '?code=G41'), ['G41']);
  assert.deepEqual(await codes(admin, '?code=old'), []);
  assert.deepEqual(await codes(admin, '?code=_'), ['K_G4']);
  assert.deepEqual(await codes(admin, '?q=giay%20DA'), ['G41', 'G42']);
  assert.deepEqual(await codes(admin, '?q=%25'), ['K_G4']);
  assert.deepEqual(await codes(admin, '?q=giay&code=42'), ['G42']);
  assert.deepEqual(await codes(admin, '?q=giay&code=k'), []);
});

test('lists every sale status by id, page by page', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.onSale({}, [
    { code: 'B', size: '1' },
    { code: 'A', size: '2' },
  ]);
  await admin.sku(productId, { code: 'C', size: '3' });
  await admin.patchSku(2, { status: 'STOPPED' });
  const pages = [];
  for (const page of [1, 2, 3]) {
    const { body } = await admin.send('GET', `/inventory?limit=2&page=${page}`);
    pages.push([body.total, ...body.items.map(({ code }) => code)]);
  }
  assert.deepEqual(pages, [[3, 'B', 'A'], [3, 'C'], [3]]);
  const one = await countQueries(() => codes(admin, '?limit=1'));
  assert.equal(await countQueries(() => codes(admin, '?limit=3')), one);
});

test('AT-22: names what is wrong and admits only admins', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const { skuId } = await admin.sku(productId, { code: 'G41' });
  for (const [query, field] of [
    ['code=%20', 'code'],
    ['code=a&code=b', 'code'],
    ['q=', 'q'],
    ['page=0', 'page'],
    ['limit=0', 'limit'],
    ['limit=101', 'limit'],
  ]) {
    const { status, body } = await admin.send('GET', `/inventory?${query}`);
    assert.deepEqual([status, body], [422, invalid(field)], query);
  }
  assert.equal((await admin.send('GET', '/inventory/abc')).status, 400);
  assert.equal((await admin.send('GET', `/inventory/${skuId + 1}`)).status, 404);
  await addAccount(db, 'khach@example.com');
  const { access } = await admin.api.open('khach@example.com');
  for (const path of ['/admin/inventory', `/admin/inventory/${skuId}`]) {
    const customer = await admin.api.call('GET', path, { token: access });
    assert.deepEqual([customer.status, customer.body], [403, { code: 'ADMIN_REQUIRED' }]);
    assert.equal((await admin.api.call('GET', path)).status, 401);
  }
});
