import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { startAdmin } from '../support.mjs';

const db = useTestSchema('catalog_admin_sku');
const codes = () =>
  db.query('SELECT code, sku_id, valid_from, valid_to FROM sku_codes ORDER BY valid_from');
const refusal = async (pending) => {
  const { status, body } = await pending;
  return [status, body.code];
};
const addSku = (admin, productId, fields) =>
  admin.send('POST', `/products/${productId}/skus`, { priceVnd: 1, ...fields });

test('AT-50: a new SKU has an empty balance', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const sku = await admin.sku(productId, { code: 'g41', color: 'Trắng', size: '41' });
  const expected = {
    skuId: 1,
    code: 'G41',
    color: 'Trắng',
    size: '41',
    priceVnd: 500_000,
    available: 0,
    sellable: false,
    status: 'DRAFT',
    productId,
  };
  assert.deepEqual(sku, expected);
  assert.deepEqual((await admin.read(productId)).skus, [expected]);
  assert.deepEqual(await db.query('SELECT * FROM inventory'), [
    { sku_id: '1', on_hand: 0, reserved: 0 },
  ]);
  assert.equal((await addSku(admin, 999, { code: 'X' })).status, 404);
});

test('a balance that cannot be stored gives the code back', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  await db.query('ALTER TABLE inventory ADD CONSTRAINT broken CHECK (false) NOT VALID');
  assert.equal((await addSku(admin, productId, { code: 'G41' })).status, 503);
  await db.query('ALTER TABLE inventory DROP CONSTRAINT broken');
  assert.deepEqual(await codes(), []);
  assert.deepEqual(await db.query('SELECT id FROM skus'), []);
  assert.equal((await addSku(admin, productId, { code: 'G41' })).status, 201);
});

test('AT-51, AT-52: codes change, keep their history and never come back', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const { skuId } = await admin.sku(productId, { code: 'G41', size: '41' });
  const other = await admin.sku(productId, { code: 'G42', size: '42' });
  await db.query('UPDATE inventory SET on_hand = 5, reserved = 1 WHERE sku_id = $1', [skuId]);
  for (const code of ['NT41', 'NT41B', 'NT41B']) {
    const { status, body } = await admin.patchSku(skuId, { code });
    assert.deepEqual([status, body.skuId, body.code, body.available], [200, skuId, code, 4]);
  }
  const history = (await codes()).filter(({ sku_id }) => Number(sku_id) === skuId);
  assert.deepEqual(
    history.map(({ code, valid_to }) => [code, valid_to === null]),
    [
      ['G41', false],
      ['NT41', false],
      ['NT41B', true],
    ],
  );
  assert.deepEqual(history[0].valid_to, history[1].valid_from);

  const before = await codes();
  const taken = [409, 'SKU_CODE_TAKEN'];
  assert.deepEqual(await refusal(admin.patchSku(skuId, { code: 'G41' })), taken);
  assert.deepEqual(await refusal(admin.patchSku(other.skuId, { code: 'NT41' })), taken);
  assert.deepEqual(await refusal(addSku(admin, productId, { code: 'nt41b' })), taken);
  // A used code is reported before the same size.
  assert.deepEqual(await refusal(addSku(admin, productId, { code: 'G41', size: '41' })), taken);
  assert.deepEqual(await codes(), before);
  assert.equal((await admin.read(productId)).skus.length, 2);
});

test('the database keeps the code history even without the API', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  await admin.sku(productId, { code: 'A1' });
  await admin.patchSku(1, { code: 'A2' });
  for (const sql of [
    `DELETE FROM sku_codes WHERE code = 'A1'`,
    `UPDATE sku_codes SET code = 'A3' WHERE code = 'A1'`,
    `UPDATE sku_codes SET valid_to = NULL WHERE code = 'A1'`,
  ]) {
    await assert.rejects(db.query(sql), /history is permanent/, sql);
  }
});

test('two requests at once: one code and one variant win once', options, async (t) => {
  const admin = await startAdmin(t, db);
  const [first, second] = [await admin.product(), await admin.product()];
  const race = async (...requests) =>
    (await Promise.all(requests))
      .map(({ status, body }) => (status === 409 ? body.code : status))
      .sort();
  for (let round = 0; round < 5; round += 1) {
    const code = `R${round}`;
    const sameCode = [first, second].map(({ productId }) =>
      addSku(admin, productId, { code, size: code }),
    );
    assert.deepEqual(await race(...sameCode), [201, 'SKU_CODE_TAKEN']);
    const sameSize = ['X', 'Y'].map((letter) =>
      addSku(admin, first.productId, { code: `${letter}${round}`, size: `v${round}` }),
    );
    assert.deepEqual(await race(...sameSize), [201, 'VARIANT_EXISTS']);
  }
});

test('CAT-Q6: one variant per product, without size and in any case', options, async (t) => {
  const admin = await startAdmin(t, db);
  const [first, second] = [await admin.product(), await admin.product()];
  await admin.sku(first.productId, { code: 'A', color: 'Trắng' });
  const exists = [409, 'VARIANT_EXISTS'];
  const same = { code: 'B', color: 'TRẮNG' };
  assert.deepEqual(await refusal(addSku(admin, first.productId, same)), exists);
  const { skuId } = await admin.sku(first.productId, { code: 'B', color: 'Đen' });
  assert.deepEqual(await refusal(admin.patchSku(skuId, { color: 'trắng' })), exists);
  await admin.sku(second.productId, { code: 'C', color: 'Trắng' });
  const { body } = await admin.patchSku(skuId, { color: null, size: 'M', priceVnd: 7 });
  assert.deepEqual([body.color, body.size, body.priceVnd, body.code], [null, 'M', 7, 'B']);
});

test('CAT-Q18: a SKU on sale refuses another color or size', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { skus } = await admin.onSale({}, [{ code: 'G41', size: '41' }]);
  const [{ skuId }] = skus;
  const refused = [409, 'INVALID_CATALOG_STATE'];
  assert.deepEqual(await refusal(admin.patchSku(skuId, { size: '42', priceVnd: 7 })), refused);
  assert.deepEqual(await refusal(admin.patchSku(skuId, { color: 'Đen' })), refused);
  const { body } = await admin.patchSku(skuId, { size: '41', priceVnd: 7 });
  assert.deepEqual([body.size, body.priceVnd], ['41', 7]);
});

test('two admins stop the last two SKUs at once and the product stops', options, async (t) => {
  const admin = await startAdmin(t, db);
  for (let round = 0; round < 5; round += 1) {
    const skus = ['41', '42'].map((size) => ({ code: `S${round}-${size}`, size }));
    const product = await admin.onSale({}, skus);
    const stops = product.skus.map(({ skuId }) => admin.patchSku(skuId, { status: 'STOPPED' }));
    assert.deepEqual(
      (await Promise.all(stops)).map(({ status }) => status),
      [200, 200],
    );
    const { status, skus: stopped } = await admin.read(product.productId);
    assert.deepEqual([status, ...stopped.map((sku) => sku.status)], Array(3).fill('STOPPED'));

    const { body } = await admin.patchSku(product.skus[0].skuId, { status: 'ACTIVE' });
    assert.deepEqual([body.status, body.sellable], ['ACTIVE', false]);
    assert.equal((await admin.read(product.productId)).status, 'STOPPED');
  }
});

test('CAT-Q10: a SKU returns to draft only while its product is a draft', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const { skuId } = await admin.sku(productId, { code: 'K', status: 'ACTIVE' });
  for (const status of ['DRAFT', 'ACTIVE']) {
    assert.equal((await admin.patchSku(skuId, { status })).status, 200);
  }
  await admin.patchProduct(productId, { status: 'ACTIVE' });
  const invalidState = [409, 'INVALID_CATALOG_STATE'];
  assert.deepEqual(await refusal(admin.patchSku(skuId, { status: 'DRAFT' })), invalidState);
  const stopped = { code: 'L', size: 'L', status: 'STOPPED' };
  assert.deepEqual(await refusal(addSku(admin, productId, stopped)), invalidState);
});

test('names the field that breaks a rule', options, async (t) => {
  const admin = await startAdmin(t, db);
  const { productId } = await admin.product();
  const cases = [
    ['priceVnd', { code: 'A', priceVnd: 0 }],
    ['priceVnd', { code: 'A', priceVnd: 1.5 }],
    ['priceVnd', { code: 'A', priceVnd: 'x' }],
    ['code', { code: 'G 41' }],
    ['color', { code: 'A', color: '' }],
  ];
  for (const [field, body] of cases) {
    const response = await addSku(admin, productId, body);
    assert.deepEqual([response.status, response.body.field], [422, field]);
  }
  assert.equal((await admin.patchSku(999, { priceVnd: 1 })).status, 404);
  assert.equal((await admin.patchSku('x', { priceVnd: 1 })).status, 400);
});
