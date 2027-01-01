import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertValidRegistration,
  createAccount,
  toEmailKey,
} from '../../../dist/modules/identity/domain/account.js';

const email = 'nam@example.com';
const password = 'a'.repeat(15);
const rejects = (field, ...input) =>
  assert.throws(() => assertValidRegistration(...input), { field });

test('IDN-Q1: the key ignores case and outer spaces but keeps dots and +tag', () => {
  assert.equal(toEmailKey(' Nam@Example.com '), 'nam@example.com');
  assert.equal(toEmailKey('n.am+shop@example.com'), 'n.am+shop@example.com');
});

test('AT-04: a new account is a CUSTOMER and keeps the letter case of its email', () => {
  assert.deepEqual(createAccount(' Nam@Example.com ', 'hash', 'CUSTOMER'), {
    email: 'Nam@Example.com',
    emailKey: 'nam@example.com',
    passwordHash: 'hash',
    role: 'CUSTOMER',
  });
});

test('email must look like name@domain.tld with at most 254 characters after trimming', () => {
  const longest = `${'a'.repeat(242)}@example.com`;
  assert.equal(longest.length, 254);
  for (const valid of [email, ` ${longest} `, 'a+b@mail.example.vn']) {
    assert.doesNotThrow(() => assertValidRegistration(valid, password), valid);
  }
  const invalid = [
    '',
    ' ',
    'nam',
    'nam@example',
    '@example.com',
    'nam@.com',
    'nam@example.',
    `a${longest}`,
  ];
  for (const value of [...invalid, 'n am@example.com', 'a@b@example.com', 'nam\0@example.com']) {
    rejects('email', value, password);
  }
});

test('IDN-Q2: password length is 15 to 128 code points and spaces count', () => {
  for (const valid of [
    password,
    ' '.repeat(15),
    'a'.repeat(128),
    '😀'.repeat(15),
    '😀'.repeat(128),
  ]) {
    assert.doesNotThrow(() => assertValidRegistration(email, valid));
  }
  for (const invalid of ['a'.repeat(14), 'a'.repeat(129), '😀'.repeat(14), '😀'.repeat(129)]) {
    rejects('password', email, invalid);
  }
});

test('email is reported before password when both are invalid', () => {
  rejects('email', 'nam', 'short');
});
