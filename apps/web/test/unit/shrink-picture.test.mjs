import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitInside } from '../../src/features/admin/shrink-picture.ts';

test('a photo fits inside the longest side and keeps its shape', () => {
  assert.deepEqual(fitInside(4032, 3024), { width: 1400, height: 1050 });
  assert.deepEqual(fitInside(3024, 4032), { width: 1050, height: 1400 });
  assert.deepEqual(fitInside(9000, 2), { width: 1400, height: 1 });
});

test('a small picture keeps its size', () => {
  assert.deepEqual(fitInside(720, 720), { width: 720, height: 720 });
});
