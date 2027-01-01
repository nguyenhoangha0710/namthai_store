import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BootstrapAdmin } from '../../../dist/modules/identity/application/bootstrap-admin.js';

function setup({ hasAdmin = false, added = true } = {}) {
  const stored = [];
  const accounts = {
    hasAdmin: async () => hasAdmin,
    addFirstAdmin: async (admin) => (stored.push(admin), added),
  };
  const hasher = { hash: async () => 'hashed' };
  return { stored, bootstrap: new BootstrapAdmin(accounts, hasher) };
}

test('IDN-Q5: creates an ADMIN with the shared email rules', async () => {
  const { stored, bootstrap } = setup();
  assert.equal(await bootstrap.execute(' Admin@Example.com ', 'a'.repeat(15)), 'created');
  assert.deepEqual(stored, [
    {
      email: 'Admin@Example.com',
      emailKey: 'admin@example.com',
      passwordHash: 'hashed',
      role: 'ADMIN',
    },
  ]);
});

test('IDN-Q2: accepts 15 to 128 code points and stores nothing outside that range', async () => {
  for (const [length, valid] of [
    [14, false],
    [15, true],
    [128, true],
    [129, false],
  ]) {
    const { stored, bootstrap } = setup();
    const run = bootstrap.execute('admin@example.com', '😀'.repeat(length));
    if (valid) assert.equal(await run, 'created', String(length));
    else await assert.rejects(run, { field: 'password' });
    assert.equal(stored.length, valid ? 1 : 0);
  }
});

test('IDN-Q16: an existing admin is skipped before the credentials are needed', async () => {
  const { stored, bootstrap } = setup({ hasAdmin: true });
  assert.equal(await bootstrap.execute(undefined, undefined), 'skipped');
  assert.deepEqual(stored, []);
});

test('reports skipped when another command creates the admin first', async () => {
  const { bootstrap } = setup({ added: false });
  assert.equal(await bootstrap.execute('admin@example.com', 'a'.repeat(15)), 'skipped');
});
