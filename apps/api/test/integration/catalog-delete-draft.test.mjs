import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { startAdmin } from '../support.mjs';

const db = useTestSchema('catalog_delete_draft');
const NOT_UNUSED = [409, 'NOT_UNUSED_DRAFT'];
const remove = async (admin, path) => {
  const { status, body } = await admin.send('DELETE', path);
  return body ? [status, body.code] : status;
};
const count = async (table) => (await db.query(`SELECT FROM ${table}`)).length;

test('AT-18, AT-53: a draft product goes with everything but its codes', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product({ sportIds: [1] });
  const { skuId } = await admin.sku(productId, { code: 'G41', status: 'ACTIVE' });
  await admin.patchSku(skuId, { code: 'G41B' });
  await admin.patchProduct(productId, { images: [{ imageRef: '/images/a.jpg', skuId }] });
  assert.equal(await remove(admin, `/products/${productId}`), 204);
  assert.deepEqual(await remove(admin, `/products/${productId}`), [404, 'NOT_FOUND']);
  for (const table of ['products', 'product_sports', 'product_images', 'skus', 'inventory']) {
    assert.equal(await count(table), 0, table);
  }
  // BR-027: nobody can use the codes again.
  const next = await admin.product();
  for (const code of ['G41', 'G41B']) {
    const body = { code, priceVnd: 1 };
    const refused = await admin.send('POST', `/products/${next.productId}/skus`, body);
    assert.deepEqual([refused.status, refused.body.code], [409, 'SKU_CODE_TAKEN']);
  }
});

test('CAT-Q16: a draft SKU takes its own images and leaves the shared ones', options, async (t) => {
  const admin = await startAdmin(t, db);
  const product = await admin.onSale({}, [{ code: 'K' }]);
  const { skuId } = await admin.sku(product.productId, { code: 'L', size: 'L' });
  const shared = { imageRef: '/images/all.jpg', skuId: null };
  const images = [{ imageRef: '/images/l.jpg', skuId }, shared];
  await admin.patchProduct(product.productId, { images });
  assert.equal(await remove(admin, `/skus/${skuId}`), 204);
  assert.deepEqual(await admin.read(product.productId), { ...product, images: [shared] });
});

test('AT-19, AT-53: what was ever on sale stays', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId, skus } = await admin.onSale({}, [{ code: 'K' }]);
  const refuse = async () => {
    assert.deepEqual(await remove(admin, `/products/${productId}`), NOT_UNUSED);
    assert.deepEqual(await remove(admin, `/skus/${skus[0].skuId}`), NOT_UNUSED);
  };
  await refuse();
  await admin.patchProduct(productId, { status: 'STOPPED' });
  await refuse();
  await admin.patchSku(skus[0].skuId, { status: 'STOPPED' });
  await refuse();
  assert.equal((await admin.read(productId)).skus.length, 1);
});

test('AT-53: a draft that other records point at stays complete', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product({ sportIds: [1] });
  const { skuId } = await admin.sku(productId, { code: 'G41' });
  const before = await admin.read(productId);
  const refuse = async () => {
    assert.deepEqual(await remove(admin, `/skus/${skuId}`), NOT_UNUSED);
    assert.deepEqual(await remove(admin, `/products/${productId}`), NOT_UNUSED);
    assert.deepEqual(await admin.read(productId), before);
  };
  // A stand-in for the cart of UC-03.
  await db.query('CREATE TABLE reference (sku_id bigint REFERENCES skus (id))');
  await db.query('INSERT INTO reference VALUES ($1)', [skuId]);
  try {
    await refuse();
  } finally {
    await db.query('DROP TABLE reference');
  }
  // Goods that came and went still leave their history behind.
  await admin.adjust(skuId, 5);
  await admin.adjust(skuId, -5);
  await refuse();
  assert.equal(await count('stock_events'), 2);
});

test('deleting and opening one product at once: only one succeeds', options, async (t) => {
  const admin = await startAdmin(t, db);
  for (let round = 0; round < 8; round += 1) {
    const { productId } = await admin.product();
    await admin.sku(productId, { code: `D${round}`, status: 'ACTIVE' });
    const [deleted, opened] = await Promise.all([
      remove(admin, `/products/${productId}`),
      admin.patchProduct(productId, { status: 'ACTIVE' }),
    ]);
    if (opened.status === 200) assert.deepEqual(deleted, NOT_UNUSED);
    else assert.deepEqual([deleted, opened.status], [204, 404]);
  }
});
