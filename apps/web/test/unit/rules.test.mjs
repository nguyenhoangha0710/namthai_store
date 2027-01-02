import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isVariantFixed,
  listUnits,
  nextSkuStatuses,
  readQuantity,
} from '../../src/features/admin/rules.ts';
import { loginPath, pageAfterLogin } from '../../src/features/auth/next-page.ts';
import { formatMoment, formatVnd, parseVnd, vietnamDay } from '../../src/shared/format.ts';

test('login returns only to a page of this site', () => {
  assert.equal(loginPath('/gio-hang?a=1'), '/dang-nhap?next=%2Fgio-hang%3Fa%3D1');
  assert.equal(pageAfterLogin('/gio-hang', 'CUSTOMER'), '/gio-hang');
  for (const next of ['//evil.example', '/\\evil.example', 'https://evil.example', null]) {
    assert.equal(pageAfterLogin(next, 'CUSTOMER'), '/');
  }
  assert.equal(pageAfterLogin('/gio-hang', 'ADMIN'), '/quan-tri/phieu');
});

test('days and times follow Vietnam, whatever the device says', () => {
  const now = new Date('2026-12-31T17:30:00Z');
  assert.equal(vietnamDay(now), '2027-01-01');
  assert.equal(vietnamDay(now, -6), '2026-12-26');
  assert.equal(formatMoment('2026-12-31T17:30:00Z'), '00:30, 01/01/2027');
});

test('money reads back the way it is shown', () => {
  assert.equal(parseVnd(formatVnd(1_250_000)), 1_250_000);
  assert.equal(parseVnd('đồng'), undefined);
});

test('stock takes whole numbers from 1 only', () => {
  const read = (text) => readQuantity(text, 1_000_000);
  assert.equal(read(' 1.000 '), 1000);
  for (const text of ['', '0', '-3', '1,5', '2e3', '1000001']) assert.equal(read(text), undefined);
});

test('the SKU form offers only steps the server accepts', () => {
  assert.deepEqual(nextSkuStatuses(undefined, 'ACTIVE'), ['DRAFT', 'ACTIVE']);
  assert.deepEqual(nextSkuStatuses('ACTIVE', 'DRAFT'), ['DRAFT', 'ACTIVE', 'STOPPED']);
  assert.deepEqual(nextSkuStatuses('STOPPED', 'ACTIVE'), ['ACTIVE', 'STOPPED']);
});

test('names every line of a ticket', () => {
  const line = (quantity, code) => ({ quantity, code });
  assert.equal(listUnits([line(1, 'K')]), '1 K');
  assert.equal(listUnits([line(2, 'G41'), line(1, 'K'), line(3, 'T')]), '2 G41, 1 K và 3 T');
});

test('color and size are fixed once customers could choose the SKU', () => {
  assert.equal(isVariantFixed(undefined, 'ACTIVE'), false);
  assert.equal(isVariantFixed('DRAFT', 'ACTIVE'), false);
  assert.equal(isVariantFixed('ACTIVE', 'DRAFT'), false);
  assert.equal(isVariantFixed('ACTIVE', 'ACTIVE'), true);
  assert.equal(isVariantFixed('STOPPED', 'STOPPED'), true);
});
