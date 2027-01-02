import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ManageSkus } from '../../../dist/application/products/manage-skus.js';
import { SkuCodeTakenError } from '../../../dist/modules/catalog/application/ports/product-store.js';
import { CatalogNotFoundError } from '../../../dist/modules/catalog/application/product-editor.js';
import { InvalidCatalogStateError } from '../../../dist/modules/catalog/domain/sale-status.js';
import { editorOf, product, sku } from '../catalog-fakes.mjs';

const stopProduct = ['updateProduct', 1, { status: 'STOPPED' }];

test('stopping the last SKU on sale also stops the product', async () => {
  const { editor, calls } = editorOf(product({ skus: [sku(41), sku(42, 'STOPPED')] }));
  await editor.updateSku(41, { status: 'STOPPED' });
  assert.deepEqual(calls, [['updateSku', 41, { status: 'STOPPED' }], stopProduct]);
});

test('the product stays on sale while another SKU is, or when a hidden SKU changes', async () => {
  const two = editorOf(product({ skus: [sku(41), sku(42)] }));
  await two.editor.updateSku(41, { status: 'STOPPED' });
  const hidden = editorOf(product({ skus: [sku(41), sku(42, 'DRAFT')] }));
  await hidden.editor.updateSku(42, { priceVnd: 1 });
  const same = editorOf(product());
  await same.editor.updateSku(41, { priceVnd: 1 });
  for (const { calls } of [two, hidden, same]) {
    assert.ok(!calls.some(([name]) => name === 'updateProduct'));
  }
});

test('CAT-Q11: starting a SKU again does not start its product', async () => {
  const { editor, calls } = editorOf(product({ status: 'STOPPED', skus: [sku(41, 'STOPPED')] }));
  await editor.updateSku(41, { status: 'ACTIVE' });
  assert.deepEqual(calls, [['updateSku', 41, { status: 'ACTIVE' }]]);
});

test('sending the current code again is not a code change', async () => {
  const { editor, calls } = editorOf(product(), { usedCodes: ['G41'] });
  await editor.updateSku(41, { code: 'G41', priceVnd: 1 });
  assert.deepEqual(calls, [['updateSku', 41, { priceVnd: 1 }]]);
});

test('AT-52: a used code is refused before anything is written', async () => {
  const { editor, calls } = editorOf(product(), { usedCodes: ['OLD'] });
  await assert.rejects(editor.updateSku(41, { code: 'OLD' }), SkuCodeTakenError);
  await assert.rejects(editor.addSku(1, sku(1, 'DRAFT', { code: 'OLD' })), SkuCodeTakenError);
  assert.deepEqual(calls, []);
});

test('a new SKU cannot start as stopped, and needs a product', async () => {
  const { editor } = editorOf(product());
  await assert.rejects(editor.addSku(1, sku(1, 'STOPPED')), InvalidCatalogStateError);
  await assert.rejects(editor.addSku(2, sku(1)), CatalogNotFoundError);
});

test('a SKU deleted while waiting for the lock is not found', async () => {
  const { editor } = editorOf(product({ skus: [] }));
  await assert.rejects(editor.updateSku(41, { priceVnd: 1 }), CatalogNotFoundError);
});

test('AT-50: a new SKU gets an empty balance in the same unit of work', async () => {
  const calls = [];
  const scope = {
    catalog: { addSku: async () => (calls.push('sku'), 41) },
    stock: {
      open: async (id) => void calls.push(`balance ${id}`),
      available: async () => new Map([[41, 0]]),
    },
    products: { find: async () => product() },
  };
  let units = 0;
  const skus = new ManageSkus({ write: async (work) => ((units += 1), work(scope)) });
  const created = await skus.create(1, {});
  assert.deepEqual(calls, ['sku', 'balance 41']);
  assert.equal(units, 1);
  assert.deepEqual([created.skuId, created.productId, created.available], [41, 1, 0]);
});

test('CAT-Q18: a variant customers could choose keeps its color and size', async () => {
  for (const status of ['ACTIVE', 'STOPPED']) {
    const { editor, calls } = editorOf(product({ skus: [sku(41, status), sku(43)] }));
    await assert.rejects(editor.updateSku(41, { size: '42' }), InvalidCatalogStateError);
    await assert.rejects(editor.updateSku(41, { color: null }), InvalidCatalogStateError);
    assert.deepEqual(calls, []);
  }
});

test('CAT-Q18: the same variant, a draft SKU and a draft product are still editable', async () => {
  const same = editorOf(product());
  await same.editor.updateSku(41, { color: 'trắng', size: '41', priceVnd: 1 });
  const draftSku = editorOf(product({ skus: [sku(41), sku(42, 'DRAFT')] }));
  await draftSku.editor.updateSku(42, { size: '43' });
  const draftProduct = editorOf(product({ status: 'DRAFT' }));
  await draftProduct.editor.updateSku(41, { size: '43' });
  for (const { calls } of [same, draftSku, draftProduct]) assert.equal(calls.length, 1);
});
