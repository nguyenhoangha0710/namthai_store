import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URLSearchParams } from 'node:url';
import { TypeOrmUnitOfWork } from '../../dist/application/products/infrastructure/typeorm/typeorm-unit-of-work.js';
import { Transactions } from '../../dist/database/transactions.js';
import { options, useTestSchema } from '../database.mjs';
import { countQueries, startAdmin, startApi } from '../support.mjs';

const db = useTestSchema('catalog_public_read');

// Calls without a token, as a visitor does.
async function startShop(t) {
  const admin = await startAdmin(t, db);
  const get = (path) => admin.api.call('GET', path);
  const names = async (query) => {
    const { body } = await get(`/products?${new URLSearchParams(query)}`);
    assert.equal(body.total, body.items.length);
    return body.items.map(({ name }) => name);
  };
  return { admin, get, names };
}

test('AT-01: visitors see what is on sale and nothing else', options, async (t) => {
  const { admin, get, names } = await startShop(t);
  const shown = await admin.onSale({ name: 'Đang bán', sportIds: [1] }, [{ code: 'A' }]);
  await admin.onSale({ name: 'Môn khác', sportIds: [2] }, [{ code: 'B' }]);
  const draft = await admin.product({ name: 'Nháp', sportIds: [1] });
  const stopped = await admin.onSale({ name: 'Đã ngừng', sportIds: [1] }, [{ code: 'C' }]);
  await admin.patchProduct(stopped.productId, { status: 'STOPPED' });
  assert.deepEqual(await names({}), ['Đang bán', 'Môn khác']);
  assert.deepEqual(await names({ sportId: 1 }), ['Đang bán']);
  assert.equal((await get(`/products/${shown.productId}`)).status, 200);
  for (const id of [draft.productId, stopped.productId, 999]) {
    const { status, body } = await get(`/products/${id}`);
    assert.deepEqual([status, body], [404, { code: 'NOT_FOUND' }]);
  }
});

test('AT-02: each SKU shows its own price and stock', options, async (t) => {
  const { admin, get } = await startShop(t);
  const white = { color: 'Trắng' };
  const shoe = await admin.onSale({ name: 'Giày' }, [
    { ...white, code: 'G41', size: '41' },
    { ...white, code: 'G42', size: '42', priceVnd: 550_000 },
  ]);
  const hidden = await admin.sku(shoe.productId, { code: 'G43', size: '43' });
  const image = (skuId) => ({ imageRef: `/images/${skuId}.jpg`, skuId });
  const images = [hidden.skuId, null, shoe.skus[0].skuId].map(image);
  await admin.patchProduct(shoe.productId, { images });
  const tape = await admin.onSale({ name: 'Băng keo' }, [{ code: 'K', priceVnd: 20_000 }]);
  await db.query(`UPDATE inventory i SET on_hand = v.on_hand, reserved = v.reserved
    FROM (VALUES ('G41', 5, 0), ('G42', 1, 1), ('K', 8, 0)) AS v (code, on_hand, reserved)
    JOIN sku_codes c ON c.code = v.code WHERE i.sku_id = c.sku_id`);
  const { body } = await get(`/products/${shoe.productId}`);
  assert.deepEqual(body, {
    productId: shoe.productId,
    name: 'Giày',
    description: null,
    categoryId: 2,
    sportIds: [],
    images: images.slice(1),
    status: 'ACTIVE',
    skus: [
      {
        ...white,
        skuId: 1,
        code: 'G41',
        size: '41',
        priceVnd: 500_000,
        available: 5,
        sellable: true,
      },
      {
        ...white,
        skuId: 2,
        code: 'G42',
        size: '42',
        priceVnd: 550_000,
        available: 0,
        sellable: true,
      },
    ],
  });
  const [roll] = (await get(`/products/${tape.productId}`)).body.skus;
  assert.deepEqual([roll.size, roll.available], [null, 8]);
});

test('AT-25: finds names without accents, then everything again', options, async (t) => {
  const { admin, names } = await startShop(t);
  await admin.onSale({ name: 'Giày đá bóng' }, [{ code: 'A' }]);
  await admin.onSale({ name: 'Balo' }, [{ code: 'B' }]);
  for (const q of ['giay da bong', 'GIÀY', ' đá  bóng ']) {
    assert.deepEqual(await names({ q }), ['Giày đá bóng'], q);
  }
  for (const q of ['%', '_', "' OR 1=1 --", 'không có'])
    assert.deepEqual(await names({ q }), [], q);
  assert.deepEqual(await names({}), ['Giày đá bóng', 'Balo']);
});

test('combines every filter and includes the categories below', options, async (t) => {
  const { admin, names } = await startShop(t);
  const football = { categoryId: 2, sportIds: [1] };
  await admin.onSale({ name: 'Giày A', ...football }, [
    { code: 'A1', size: '41', priceVnd: 300 },
    { code: 'A2', size: '42', priceVnd: 900 },
  ]);
  await admin.onSale({ name: 'Giày B', categoryId: 3, sportIds: [2] }, [
    { code: 'B', priceVnd: 300 },
  ]);
  const tape = await admin.onSale({ name: 'Băng keo', categoryId: 17, sportIds: [1, 2] }, [
    { code: 'C', priceVnd: 100 },
  ]);
  assert.deepEqual(await names({ categoryId: 1 }), ['Giày A', 'Giày B']);
  assert.deepEqual(await names({ categoryId: 2 }), ['Giày A']);
  assert.deepEqual(await names({ categoryId: 999 }), []);
  assert.deepEqual(await names({ sportId: '9'.repeat(25) }), []);
  assert.deepEqual(await names({ maxPrice: 299 }), ['Băng keo']);
  assert.deepEqual(await names({ maxPrice: 300 }), ['Giày A', 'Giày B', 'Băng keo']);
  assert.deepEqual(await names({ q: 'giay', sportId: 1, categoryId: 1, maxPrice: 300 }), [
    'Giày A',
  ]);
  assert.deepEqual(await names({ q: 'giay', sportId: 2, categoryId: 2 }), []);
  // A cheaper SKU that is not on sale must not match.
  await admin.sku(tape.productId, { code: 'C2', size: 'S', priceVnd: 1 });
  assert.deepEqual(await names({ maxPrice: 50 }), []);
});

test('ADR-007: pages are complete and take a fixed number of queries', options, async (t) => {
  const { admin, get } = await startShop(t);
  const add = (number) =>
    admin.onSale({ name: `Mẫu ${number}` }, [
      { code: `M${number}A`, size: 'A' },
      { code: `M${number}B`, size: 'B' },
    ]);
  await add(1);
  const one = await countQueries(() => get('/products'));
  for (let number = 2; number <= 20; number += 1) await add(number);
  assert.equal(await countQueries(() => get('/products')), one);
  const ids = [];
  for (const page of [1, 2, 3, 4]) {
    const { body } = await get(`/products?limit=6&page=${page}`);
    assert.equal(body.total, 20);
    ids.push(...body.items.map(({ productId }) => productId));
  }
  assert.deepEqual(
    ids,
    Array.from({ length: 20 }, (_, index) => index + 1),
  );
});

test('CAT-Q12: answers broken and unknown parameters', options, async (t) => {
  const { get } = await startShop(t);
  for (const [query, field] of [
    ['page=0', 'page'],
    ['limit=101', 'limit'],
    ['q=%20', 'q'],
    ['q=a&q=b', 'q'],
  ]) {
    const { status, body } = await get(`/products?${query}`);
    assert.deepEqual([status, body], [422, { code: 'INVALID_INPUT', field }]);
  }
  const { status, body } = await get('/products?utm_source=x');
  assert.deepEqual([status, body], [200, { items: [], page: 1, limit: 20, total: 0 }]);
  assert.equal((await get('/products/abc')).status, 400);
});

test('one read sees one moment, whatever others commit meanwhile', options, async (t) => {
  const { admin } = await startShop(t);
  const { productId, skus } = await admin.onSale({}, [{ code: 'K' }]);
  const unitOfWork = new TypeOrmUnitOfWork(new Transactions({ connect: async () => db.source }));
  await unitOfWork.read(async ({ products }) => {
    const before = await products.find(productId);
    await admin.patchSku(skus[0].skuId, { status: 'STOPPED' });
    assert.deepEqual(await products.find(productId), before);
  });
  assert.equal((await admin.read(productId)).status, 'STOPPED');
});

test('without a database every public read answers 503', async (t) => {
  const api = await startApi(t, 'postgres://nobody@127.0.0.1:1/none');
  for (const path of ['/catalog/filters', '/products', '/products/1']) {
    const { status, body } = await api.call('GET', path);
    assert.deepEqual([status, body], [503, { code: 'TEMPORARILY_UNAVAILABLE' }], path);
  }
});
