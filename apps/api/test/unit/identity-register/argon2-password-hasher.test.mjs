import assert from 'node:assert/strict';
import { argon2Sync } from 'node:crypto';
import { test } from 'node:test';
import { Buffer } from 'node:buffer';
import { Argon2PasswordHasher } from '../../../dist/modules/identity/infrastructure/argon2-password-hasher.js';

test('stores a salted Argon2id hash that can be recomputed from its own settings', async () => {
  const hasher = new Argon2PasswordHasher();
  const message = 'mật khẩu dài 😀';
  const [first, second] = [await hasher.hash(message), await hasher.hash(message)];
  assert.notEqual(first, second);

  const [, algorithm, version, settings, salt, key] = first.split('$');
  assert.deepEqual([algorithm, version, settings], ['argon2id', 'v=19', 'm=19456,t=2,p=1']);
  const expected = argon2Sync('argon2id', {
    message,
    nonce: Buffer.from(salt, 'base64'),
    memory: 19_456,
    passes: 2,
    parallelism: 1,
    tagLength: 32,
  });
  assert.deepEqual(Buffer.from(key, 'base64'), expected);
});
