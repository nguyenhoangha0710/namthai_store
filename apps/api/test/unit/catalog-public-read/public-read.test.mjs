import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BrowseShop } from '../../../dist/application/products/browse-products.js';
import {
  parseAdminFilter,
  parsePublicFilter,
} from '../../../dist/application/products/presentation/product-query.js';
import { parsePage } from '../../../dist/http/query-fields.js';
import { toPublicPage } from '../../../dist/application/products/presentation/product-views.js';
import { IdPipe } from '../../../dist/http/request-fields.js';
import { CatalogNotFoundError } from '../../../dist/modules/catalog/application/product-editor.js';
import { publicProduct } from '../../../dist/modules/catalog/domain/product.js';
import { product, sku } from '../catalog-fakes.mjs';

const invalid = (field) => (error) => error.field === field;

test('customers see only SKUs on sale and the images that belong to them', () => {
  const image = (skuId) => ({ imageRef: `/images/${skuId}.jpg`, skuId });
  const shown = publicProduct(
    product({
      skus: [sku(41), sku(42, 'DRAFT'), sku(43, 'STOPPED')],
      images: [image(42), image(null), image(41), image(43)],
    }),
  );
  assert.deepEqual(
    shown.skus.map(({ skuId }) => skuId),
    [41],
  );
  assert.deepEqual(shown.images, [image(null), image(41)]);
});

test('AT-01: a product that is not on sale is hidden', () => {
  assert.equal(publicProduct(product({ status: 'DRAFT' })), null);
  assert.equal(publicProduct(product({ status: 'STOPPED' })), null);
  assert.equal(publicProduct(product({ skus: [sku(41, 'STOPPED')] })), null);
});

test('AT-02: each SKU keeps its own price and stock, and nothing internal leaks', async () => {
  const stored = product({
    skus: [sku(41), sku(42, 'ACTIVE', { priceVnd: 550_000 }), sku(43, 'DRAFT')],
  });
  const asked = [];
  const scope = {
    products: {
      find: async (id) => (id === 1 ? stored : null),
      findPublicPage: async () => ({ products: [stored], total: 1 }),
    },
    stock: {
      available: async (ids) => (asked.push(ids), new Map([[41, 5]])),
    },
  };
  const shop = new BrowseShop({ read: async (work) => work(scope) });
  const page = toPublicPage(await shop.list({}, { page: 1, limit: 20 }));
  const common = { color: 'Trắng', sellable: true };
  assert.deepEqual(page.items[0].skus, [
    { skuId: 41, code: 'G41', size: '41', priceVnd: 500_000, available: 5, ...common },
    { skuId: 42, code: 'G42', size: '42', priceVnd: 550_000, available: 0, ...common },
  ]);
  assert.deepEqual(asked, [[41, 42]]);
  await assert.rejects(shop.get(2), CatalogNotFoundError);
});

test('reads every filter and ignores what it does not know', () => {
  const query = { q: ' GIÀY ', sportId: '1', categoryId: '2', maxPrice: '0', utm_source: 'tiktok' };
  assert.deepEqual(parsePublicFilter(query), {
    nameKey: 'giay',
    sportId: 1,
    categoryId: 2,
    maxPrice: 0,
  });
  assert.deepEqual(parsePublicFilter({}), {});
  assert.deepEqual(parseAdminFilter({ status: 'DRAFT', categoryId: '3' }), {
    status: 'DRAFT',
    categoryId: 3,
  });
  assert.deepEqual(parsePage({}), { page: 1, limit: 20 });
  assert.deepEqual(parsePage({ page: '3', limit: '100' }), { page: 3, limit: 100 });
});

test('CAT-Q12: names the parameter that is wrong', () => {
  const bad = { q: [' ', '', ['a', 'b'], 'a\0'], sportId: ['0', 'x', '1.5'], maxPrice: ['-1', ''] };
  for (const [field, values] of Object.entries(bad)) {
    for (const value of values) {
      assert.throws(
        () => parsePublicFilter({ [field]: value }),
        invalid(field),
        `${field}=${value}`,
      );
    }
  }
  assert.throws(() => parseAdminFilter({ status: 'SOLD' }), invalid('status'));
  assert.throws(() => parseAdminFilter({ categoryId: '0' }), invalid('categoryId'));
  for (const query of [{ page: '0' }, { page: '9'.repeat(20) }]) {
    assert.throws(() => parsePage(query), invalid('page'));
  }
  for (const limit of ['0', '101', 'x'])
    assert.throws(() => parsePage({ limit }), invalid('limit'));
});

test('a path id must be a positive whole number', () => {
  const pipe = new IdPipe();
  assert.equal(pipe.transform('7'), 7);
  assert.equal(pipe.transform('9'.repeat(30)), Number.MAX_SAFE_INTEGER);
  for (const id of ['0', '-1', 'abc', '1.5', '1e3', ' 1']) {
    assert.throws(
      () => pipe.transform(id),
      (error) => error.getStatus() === 400,
      id,
    );
  }
});
