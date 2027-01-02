import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  changeColor,
  colorPictures,
  findSku,
  firstChoice,
  imagesFor,
  isSizeOffered,
  missingPart,
  rootOf,
  sizesOf,
} from '../../src/features/catalog/product-view.ts';

const sku = (skuId, color, size, values = {}) => ({
  ...{ skuId, color, size, code: `S${skuId}`, priceVnd: 1, available: 1, sellable: true },
  ...values,
});
const shoes = [
  sku(1, 'Trắng', '41'),
  sku(2, 'Trắng', '42', { available: 0 }),
  sku(3, 'Đen', '41'),
  sku(4, 'Đen', '43', { sellable: false }),
];

test('AT-02: asks for a size and never chooses one', () => {
  const white = shoes.slice(0, 2);
  assert.deepEqual(firstChoice(white), { color: 'Trắng' });
  assert.equal(missingPart(white, firstChoice(white)), 'size');
  assert.equal(missingPart(shoes, {}), 'màu và size');
  assert.equal(findSku(white, { color: 'Trắng', size: '42' }).skuId, 2);
});

test('goods without variants are ready at once', () => {
  const tape = [sku(9, null, null)];
  assert.equal(missingPart(tape, firstChoice(tape)), undefined);
  assert.equal(findSku(tape, {}).skuId, 9);
});

test('a new color keeps the size only when it comes in that size', () => {
  const choice = { color: 'Trắng', size: '42' };
  assert.deepEqual(changeColor(shoes, choice, 'Đen'), { color: 'Đen' });
  assert.deepEqual(changeColor(shoes, { ...choice, size: '41' }, 'Đen'), {
    color: 'Đen',
    size: '41',
  });
  assert.deepEqual(sizesOf(shoes, 'Đen'), ['41', '43']);
  assert.equal(isSizeOffered(shoes, '42', 'Trắng'), false);
  assert.equal(isSizeOffered(shoes, '43'), false);
});

test('pictures of the chosen color come before the shared ones', () => {
  const images = [
    { imageRef: '/images/a.jpg', skuId: null },
    { imageRef: '/images/trang.jpg', skuId: 1 },
    { imageRef: '/images/den.jpg', skuId: 3 },
  ];
  const product = { images, skus: shoes };
  assert.deepEqual(imagesFor(product, 'Đen'), ['/images/den.jpg', '/images/a.jpg']);
  assert.equal(imagesFor(product).length, 3);
  assert.deepEqual(colorPictures(product), ['/images/trang.jpg', '/images/den.jpg']);
  assert.deepEqual(colorPictures({ images: images.slice(0, 2), skus: shoes }), []);
});

test('finds the group of a category', () => {
  const categories = [
    { categoryId: 1, parentId: null, name: 'Giày' },
    { categoryId: 2, parentId: 1, name: 'Giày đá bóng' },
  ];
  assert.equal(rootOf(categories, 2).name, 'Giày');
  assert.equal(rootOf(categories, 9), undefined);
});
