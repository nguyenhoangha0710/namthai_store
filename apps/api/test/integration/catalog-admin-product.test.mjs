import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { addAccount, ADMIN, countQueries, startAdmin, UNAUTHENTICATED } from '../support.mjs';

const db = useTestSchema('catalog_admin_product');
const invalid = (field) => ({ code: 'INVALID_INPUT', field });
const answer = async (pending) => {
  const { status, body } = await pending;
  return { status, body };
};

test('AT-18: creates a draft, lists it, reads it and renames it', options, async (t) => {
  const admin = await startAdmin(t, db);
  const images = [
    { imageRef: '/images/b.jpg', skuId: null },
    { imageRef: '/images/a.jpg', skuId: null },
  ];
  const fields = { name: ' Giày đá bóng ', description: 'Êm', categoryId: 2, sportIds: [4, 1] };
  const created = await admin.send('POST', '/products', { ...fields, images });
  const expected = {
    productId: 1,
    name: 'Giày đá bóng',
    description: 'Êm',
    categoryId: 2,
    sportIds: [1, 4],
    images,
    status: 'DRAFT',
    skus: [],
  };
  assert.equal(created.status, 201);
  assert.deepEqual(created.body, expected);
  assert.equal(created.headers.get('cache-control'), 'no-store');

  await admin.product({ name: 'Balo' });
  const renamed = { ...expected, name: 'Giày mới' };
  assert.deepEqual(await answer(admin.patchProduct(1, { name: 'Giày mới' })), {
    status: 200,
    body: renamed,
  });
  assert.deepEqual(await admin.read(1), renamed);
  const { body: list } = await admin.send('GET', '/products');
  assert.deepEqual([list.page, list.limit, list.total], [1, 20, 2]);
  assert.deepEqual(
    list.items.map(({ name }) => name),
    ['Balo', 'Giày mới'],
  );
  const { body: found } = await admin.send('GET', '/products?q=giay%20MOI&status=DRAFT');
  assert.deepEqual(found.items, [renamed]);
  assert.equal((await admin.send('GET', '/products?status=ACTIVE')).body.total, 0);
});

test('the list filters by a category and everything below it', options, async (t) => {
  const admin = await startAdmin(t, db);
  await admin.product({ name: 'Giày đá bóng', categoryId: 2 });
  await admin.product({ name: 'Giày cầu lông', categoryId: 3 });
  await admin.product({ name: 'Băng keo', categoryId: 17 });
  const names = async (query) =>
    (await admin.send('GET', `/products?${query}`)).body.items.map(({ name }) => name);
  assert.deepEqual(await names('categoryId=1'), ['Giày cầu lông', 'Giày đá bóng']);
  assert.deepEqual(await names('categoryId=1&q=da&status=DRAFT'), ['Giày đá bóng']);
  assert.deepEqual(await names('categoryId=999'), []);
  assert.deepEqual(await answer(admin.send('GET', '/products?categoryId=x')), {
    status: 422,
    body: invalid('categoryId'),
  });
});

test('lists that are sent replace the old ones', options, async (t) => {
  const admin = await startAdmin(t, db);
  const shared = { imageRef: '/images/a.jpg', skuId: null };
  const { productId } = await admin.product({ sportIds: [1, 2], images: [shared] });
  const { skuId } = await admin.sku(productId, { code: 'G41' });
  const images = [{ imageRef: 'https://cdn.example.com/41.jpg', skuId }, shared];
  const changed = await admin.patchProduct(productId, { sportIds: [3], images, description: null });
  assert.deepEqual([changed.body.sportIds, changed.body.images], [[3], images]);
  const { body } = await admin.patchProduct(productId, { sportIds: [], images: [] });
  assert.deepEqual([body.sportIds, body.images], [[], []]);
});

test('AT-22: every admin operation needs an admin', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const { skuId } = await admin.sku(productId, { code: 'G41' });
  const before = await admin.read(productId);
  await addAccount(db, 'khach@example.com');
  const { access } = await admin.api.open('khach@example.com');
  const operations = [
    ['GET', '/products'],
    ['GET', `/products/${productId}`],
    ['POST', '/products', { name: 'x', categoryId: 2 }],
    ['PATCH', `/products/${productId}`, { name: 'x' }],
    ['DELETE', `/products/${productId}`],
    ['POST', `/products/${productId}/skus`, { code: 'X', priceVnd: 1 }],
    ['PATCH', `/skus/${skuId}`, { priceVnd: 1 }],
    ['DELETE', `/skus/${skuId}`],
  ];
  for (const operation of operations) {
    const [method, path, body] = operation;
    const label = `${method} ${path}`;
    const anonymous = await admin.send(method, path, body, { token: undefined });
    assert.deepEqual([anonymous.status, anonymous.body], [401, UNAUTHENTICATED], label);
    const customer = await admin.send(method, path, body, { token: access });
    assert.deepEqual([customer.status, customer.body], [403, { code: 'ADMIN_REQUIRED' }], label);
    assert.equal(customer.headers.get('cache-control'), 'no-store', label);
  }
  assert.deepEqual(await admin.read(productId), before);
  assert.equal((await admin.send('GET', '/products')).body.total, 1);
});

test('refuses a broken request with the code of the contract', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const post = (body, options) => answer(admin.send('POST', '/products', body, options));
  const good = { name: 'Giày', categoryId: 2 };
  const unsigned = { headers: { 'x-nt-request': '0' } };
  const text = { headers: { 'content-type': 'text/plain' } };
  assert.deepEqual(await post(good, unsigned), { status: 403, body: { code: 'CSRF_REJECTED' } });
  assert.equal((await post('x', text)).status, 415);
  assert.deepEqual(await post('{'), { status: 400, body: { code: 'BAD_REQUEST' } });
  assert.equal((await post({ ...good, price: 1 })).status, 400);
  const cases = {
    name: { ...good, name: ' ' },
    categoryId: { ...good, categoryId: 999 },
    sportIds: { ...good, sportIds: [999] },
    images: { ...good, images: [{ imageRef: 'http://x.vn/a.jpg', skuId: null }] },
  };
  for (const [field, body] of Object.entries(cases)) {
    assert.deepEqual(await post(body), { status: 422, body: invalid(field) });
  }
  const foreign = await admin.product();
  const { skuId } = await admin.sku(foreign.productId, { code: 'K' });
  const images = [{ imageRef: '/images/a.jpg', skuId }];
  assert.deepEqual((await admin.patchProduct(productId, { images })).body, invalid('images'));
  assert.equal((await admin.patchProduct(productId, {})).status, 422);
  assert.equal((await admin.send('GET', '/products?limit=101')).status, 422);
  for (const [id, status] of [
    ['abc', 400],
    ['0', 400],
    ['999', 404],
    ['9'.repeat(30), 404],
  ]) {
    assert.equal((await admin.send('GET', `/products/${id}`)).status, status);
    assert.equal((await admin.patchProduct(id, { name: 'x' })).status, status);
  }
});

test('CAT-Q8, CAT-Q9: opens with one SKU on sale, then only stops', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product({ name: 'Cũ' });
  const draft = await admin.read(productId);
  const refused = await admin.patchProduct(productId, { name: 'Mới', status: 'ACTIVE' });
  assert.deepEqual([refused.status, refused.body.code], [409, 'PRODUCT_REQUIRES_ACTIVE_SKU']);
  assert.deepEqual(await admin.read(productId), draft);

  await admin.sku(productId, { code: 'K', status: 'ACTIVE' });
  const opened = await admin.patchProduct(productId, { status: 'ACTIVE' });
  assert.equal(opened.body.skus[0].sellable, true);
  const back = await admin.patchProduct(productId, { status: 'DRAFT' });
  assert.deepEqual([back.status, back.body.code], [409, 'INVALID_CATALOG_STATE']);
  const { body: stopped } = await admin.patchProduct(productId, { status: 'STOPPED' });
  assert.deepEqual([stopped.status, stopped.skus[0].status], ['STOPPED', 'ACTIVE']);
  assert.equal(stopped.skus[0].sellable, false);
});

test('a failure after the product row leaves nothing behind', options, async (t) => {
  const admin = await startAdmin(t, db);
  await db.query('ALTER TABLE product_images RENAME TO hidden_images');
  t.after(() => db.query('ALTER TABLE IF EXISTS hidden_images RENAME TO product_images'));
  const images = [{ imageRef: '/images/a.jpg', skuId: null }];
  const body = { name: 'Giày', categoryId: 2, images };
  assert.equal((await admin.send('POST', '/products', body)).status, 503);
  assert.deepEqual(await db.query('SELECT id FROM products'), []);
});

test('ADR-007: 20 products take as many queries as one', options, async (t) => {
  const admin = await startAdmin(t, db);
  const add = async (number) => {
    const images = [1, 2].map((n) => ({ imageRef: `/images/${n}.jpg`, skuId: null }));
    const { productId } = await admin.product({ name: `Mẫu ${number}`, images, sportIds: [1, 2] });
    for (const size of ['41', '42']) {
      await admin.sku(productId, { code: `M${number}-${size}`, size });
    }
  };
  const list = (query = '') => admin.send('GET', `/products${query}`);
  await add(1);
  const one = await countQueries(() => list());
  for (let number = 2; number <= 21; number += 1) await add(number);
  const many = await countQueries(async () => {
    const { body } = await list();
    assert.equal(body.total, 21);
    assert.equal(new Set(body.items.map(({ productId }) => productId)).size, 20);
    assert.ok(body.items.every(({ skus, images }) => skus.length === 2 && images.length === 2));
  });
  assert.ok(one > 0);
  assert.equal(many, one);
  assert.deepEqual(
    (await list('?page=2')).body.items.map(({ productId }) => productId),
    [1],
  );
  const beyond = (await list('?page=9')).body;
  assert.deepEqual([beyond.items, beyond.total], [[], 21]);
});

// The JWT lasts 10 minutes, so the session is renewed without counting as activity (IDN-Q3).
async function callAt(admin, minute, headers) {
  const at = new Date(Date.parse('2027-01-01T09:00:00Z') + minute * 60_000);
  admin.api.setTime(at.toISOString());
  const { body, headers: answer } = await admin.api.refresh(admin.refresh);
  const cookie = answer.get('set-cookie');
  if (cookie) admin.refresh = /=([\w-]{43});/.exec(cookie)[1];
  const call = admin.send('GET', '/products', undefined, { token: body.accessToken, headers });
  return (await call).status;
}

async function startAtNine(t) {
  const admin = await startAdmin(t, db);
  admin.api.setTime('2027-01-01T09:00:00Z');
  admin.refresh = (await admin.api.open(ADMIN)).refresh;
  return admin;
}

test('IDN-Q15: a call at minute 29 keeps the session open at minute 58', options, async (t) => {
  const admin = await startAtNine(t);
  assert.equal(await callAt(admin, 29), 200);
  assert.equal(await callAt(admin, 58), 200);
  assert.equal(await callAt(admin, 88), 401);
});

test('CAT-Q13: a background call does not keep the session open', options, async (t) => {
  const admin = await startAtNine(t);
  assert.equal(await callAt(admin, 29, { 'x-nt-background': '1' }), 200);
  assert.equal(await callAt(admin, 58), 401);
});

test('eight hours end the session of a busy admin', options, async (t) => {
  const admin = await startAtNine(t);
  for (let minute = 29; minute < 480; minute += 29) {
    assert.equal(await callAt(admin, minute), 200, `minute ${minute}`);
  }
  assert.equal(await callAt(admin, 479), 200);
  const activity = async () => (await db.sessions()).at(-1).last_activity_at.toISOString();
  const last = await activity();
  assert.equal(await callAt(admin, 480), 401);
  assert.equal(await activity(), last);
});
