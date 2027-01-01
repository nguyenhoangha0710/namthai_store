import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  parseNewProduct,
  parseProductChanges,
} from '../../../dist/application/products/presentation/product-input.js';

const status = (code) => (error) => error.getStatus?.() === code;
const invalid = (field) => (error) => error.field === field;
const base = { name: 'Giày', categoryId: 2 };

test('missing lists are empty and a missing description is null', () => {
  const product = { ...base, description: null, sportIds: [], images: [] };
  assert.deepEqual(parseNewProduct(base), product);
  assert.deepEqual(parseNewProduct({ ...base, status: 'DRAFT' }), product);
});

test('a new product refuses another status and images of a SKU', () => {
  assert.throws(() => parseNewProduct({ ...base, status: 'ACTIVE' }), invalid('status'));
  const images = [{ imageRef: '/images/a.jpg', skuId: 1 }];
  assert.throws(() => parseNewProduct({ ...base, images }), invalid('images'));
});

test('a change keeps only what was sent, null and empty lists included', () => {
  assert.deepEqual(parseProductChanges({ description: null, sportIds: [] }), {
    description: null,
    sportIds: [],
  });
  assert.throws(() => parseProductChanges({}), status(422));
});

test('a body that is not an object or has an unknown field is a bad request', () => {
  for (const body of [null, undefined, [], 'x', { ...base, price: 1 }, { ...base, productId: 1 }]) {
    assert.throws(() => parseNewProduct(body), status(400));
  }
});

test('names the first field that is wrong', () => {
  const cases = {
    name: { categoryId: 2 },
    description: { ...base, description: 5 },
    categoryId: { ...base, categoryId: '2' },
    sportIds: { ...base, sportIds: [1.5] },
    images: { ...base, images: ['/images/a.jpg'] },
  };
  for (const [field, body] of Object.entries(cases)) {
    assert.throws(() => parseNewProduct(body), invalid(field), field);
  }
  const missingSku = { ...base, images: [{ imageRef: '/images/a.jpg' }] };
  assert.throws(() => parseNewProduct(missingSku), invalid('images'));
  assert.throws(() => parseProductChanges({ name: null }), invalid('name'));
  assert.throws(() => parseProductChanges({ status: 'SOLD' }), invalid('status'));
});
