import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CatalogNotFoundError } from '../../../dist/modules/catalog/application/product-editor.js';
import { ProductRequiresActiveSkuError } from '../../../dist/modules/catalog/domain/sale-status.js';
import { editorOf, product, sku } from '../catalog-fakes.mjs';

test('writes exactly the fields that were sent', async () => {
  const { editor, calls } = editorOf(product());
  await editor.updateProduct(1, { name: 'Tên mới' });
  assert.deepEqual(calls, [['updateProduct', 1, { name: 'Tên mới' }]]);
});

test('a refused status writes nothing, not even the name sent with it', async () => {
  const { editor, calls } = editorOf(product({ status: 'DRAFT', skus: [sku(41, 'DRAFT')] }));
  const change = editor.updateProduct(1, { name: 'Tên mới', status: 'ACTIVE' });
  await assert.rejects(change, ProductRequiresActiveSkuError);
  assert.deepEqual(calls, []);
});

test('an unknown product is not found', async () => {
  const { editor } = editorOf(product());
  await assert.rejects(editor.updateProduct(2, { name: 'x' }), CatalogNotFoundError);
});
