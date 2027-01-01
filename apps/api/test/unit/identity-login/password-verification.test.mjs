import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Argon2PasswordHasher } from '../../../dist/modules/identity/infrastructure/argon2-password-hasher.js';

const hasher = new Argon2PasswordHasher();

test('accepts only the exact password', async () => {
  const hash = await hasher.hash('mật khẩu dài 😀');
  assert.equal(await hasher.verify('mật khẩu dài 😀', hash), true);
  assert.equal(await hasher.verify('mật khẩu dài 😀 ', hash), false);
  assert.equal(await hasher.verify('x', 'not a hash'), false);
});

test('IDN-Q10: the decoy uses the same cost as a real hash and matches nothing', async () => {
  const settings = (hash) => hash.split('$').slice(1, 4);
  assert.deepEqual(settings(hasher.decoyHash), settings(await hasher.hash('a')));
  assert.equal(await hasher.verify('', hasher.decoyHash), false);
});
