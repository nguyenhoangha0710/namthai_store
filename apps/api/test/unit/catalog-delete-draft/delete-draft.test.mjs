import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ManageProducts } from '../../../dist/application/products/manage-products.js';
import { ManageSkus } from '../../../dist/application/products/manage-skus.js';
import {
  CatalogNotFoundError,
  NotUnusedDraftError,
} from '../../../dist/modules/catalog/application/product-editor.js';
import { editorOf, product, sku } from '../catalog-fakes.mjs';

function unitOf(stored) {
  const { editor: catalog, calls } = editorOf(stored);
  const stock = { close: async (ids) => void calls.push(['close', ids]) };
  const unitOfWork = { write: async (work) => work({ catalog, stock }) };
  return { calls, products: new ManageProducts(unitOfWork), skus: new ManageSkus(unitOfWork) };
}

test('AT-53: a draft product goes with all of its SKUs, balances first', async () => {
  const { calls, products } = unitOf(
    product({ status: 'DRAFT', skus: [sku(41), sku(42, 'DRAFT')] }),
  );
  await products.delete(1);
  assert.deepEqual(calls, [
    ['close', [41, 42]],
    ['deleteProduct', 1],
  ]);
});

test('AT-19: a product that was ever on sale is refused and nothing is deleted', async () => {
  for (const status of ['ACTIVE', 'STOPPED']) {
    const { calls, products } = unitOf(product({ status }));
    await assert.rejects(products.delete(1), NotUnusedDraftError);
    assert.deepEqual(calls, []);
  }
});

test('only a draft SKU can be deleted, whatever its product is', async () => {
  const { calls, skus } = unitOf(
    product({ skus: [sku(41), sku(42, 'DRAFT'), sku(43, 'STOPPED')] }),
  );
  await assert.rejects(skus.delete(41), NotUnusedDraftError);
  await assert.rejects(skus.delete(43), NotUnusedDraftError);
  await skus.delete(42);
  assert.deepEqual(calls, [
    ['close', [42]],
    ['deleteSku', 42],
  ]);
});

test('a missing product or SKU is not found', async () => {
  const { products, skus } = unitOf(product());
  await assert.rejects(products.delete(2), CatalogNotFoundError);
  await assert.rejects(skus.delete(99), CatalogNotFoundError);
});
