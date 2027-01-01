import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  productDescription,
  productImages,
  productName,
  productSports,
} from '../../../dist/modules/catalog/domain/product.js';
import {
  assertProductTransition,
  InvalidCatalogStateError,
  ProductRequiresActiveSkuError,
} from '../../../dist/modules/catalog/domain/sale-status.js';
import { toSearchKey } from '../../../dist/modules/catalog/domain/text.js';

const invalid = (field) => (error) => error.field === field;

test('CAT-Q9: every pair of product statuses', () => {
  const pairs = {
    'DRAFT>ACTIVE': ProductRequiresActiveSkuError,
    'DRAFT>STOPPED': InvalidCatalogStateError,
    'ACTIVE>DRAFT': InvalidCatalogStateError,
    'STOPPED>ACTIVE': ProductRequiresActiveSkuError,
    'STOPPED>DRAFT': InvalidCatalogStateError,
    'DRAFT>DRAFT': null,
    'ACTIVE>ACTIVE': null,
    'STOPPED>STOPPED': null,
    'ACTIVE>STOPPED': null,
  };
  for (const [pair, errorWithoutSku] of Object.entries(pairs)) {
    const [from, to] = pair.split('>');
    const change = (hasActiveSku) => () => assertProductTransition(from, to, hasActiveSku);
    if (errorWithoutSku) assert.throws(change(false), errorWithoutSku, pair);
    else assert.doesNotThrow(change(false), pair);
    if (errorWithoutSku === InvalidCatalogStateError) {
      assert.throws(change(true), InvalidCatalogStateError, pair);
    } else assert.doesNotThrow(change(true), pair);
  }
});

test('CAT-Q6: trims text and limits its length in characters', () => {
  assert.equal(productName('  Giày  '), 'Giày');
  assert.equal(productName('Giày'.normalize('NFD')), 'Giày'.normalize('NFC'));
  assert.equal(productName('👟'.repeat(200)).length, 400);
  for (const name of ['', ' \n ', 'a'.repeat(201), 'a\nb', 'a\0b', '\ud800']) {
    assert.throws(() => productName(name), invalid('name'), JSON.stringify(name));
  }
  assert.equal(productDescription(null), null);
  assert.equal(productDescription('  '), null);
  assert.equal(productDescription('dòng 1\ndòng 2'), 'dòng 1\ndòng 2');
  assert.equal(productDescription('a'.repeat(5_000)).length, 5_000);
  for (const text of ['a'.repeat(5_001), 'a\0b']) {
    assert.throws(() => productDescription(text), invalid('description'));
  }
});

test('CAT-Q2: accepts web paths and https addresses, at most 20', () => {
  const image = (imageRef) => ({ imageRef, skuId: null });
  const good = ['/images/giay.jpg', 'https://cdn.example.com/a.jpg?w=1'].map(image);
  assert.deepEqual(productImages(good), good);
  const bad = [
    'http://cdn.example.com/a.jpg',
    'javascript:alert(1)',
    'giay.jpg',
    '/other/a.jpg',
    '//evil.example/a.jpg',
    'https://',
    '/images/a b.jpg',
    `/images/${'a'.repeat(500)}`,
    '',
  ];
  for (const ref of bad) assert.throws(() => productImages([image(ref)]), invalid('images'), ref);
  const many = Array.from({ length: 21 }, (_, index) => image(`/images/${index}.jpg`));
  assert.equal(productImages(many.slice(1)).length, 20);
  assert.throws(() => productImages(many), invalid('images'));
});

test('a sport appears once', () => {
  assert.deepEqual(productSports([2, 1]), [2, 1]);
  assert.throws(() => productSports([1, 1]), invalid('sportIds'));
});

test('CAT-Q4: the search key ignores case, accents and repeated spaces', () => {
  assert.equal(toSearchKey('  Giày   ĐÁ Bóng '), 'giay da bong');
  assert.equal(toSearchKey('Giày đá bóng'.normalize('NFD')), 'giay da bong');
  assert.equal(toSearchKey('100%_A'), '100%_a');
});
