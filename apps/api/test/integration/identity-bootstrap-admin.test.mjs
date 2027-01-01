import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import process from 'node:process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { options, useTestSchema } from '../database.mjs';
import { addAccount, password, startApi } from '../support.mjs';

const db = useTestSchema('identity_bootstrap_admin');
const command = fileURLToPath(new globalThis.URL('../../dist/bootstrap-admin.js', import.meta.url));

// Runs the real command in its own process, as the operator does.
function bootstrap(email, secret, databaseUrl = db.url) {
  const env = { PATH: process.env.PATH };
  if (databaseUrl) env.NT_DATABASE_URL = databaseUrl;
  if (email) env.NT_ADMIN_EMAIL = email;
  if (secret) env.NT_ADMIN_PASSWORD = secret;
  return new Promise((resolve) => {
    execFile(process.execPath, [command], { env }, (error, stdout, stderr) => {
      const output = stdout + stderr;
      for (const value of [email, secret, databaseUrl]) {
        assert.ok(!value || !output.includes(value), 'the output must not reveal its input');
      }
      resolve({ code: error?.code ?? 0, output });
    });
  });
}

test('AT-49: creates the first admin, who can sign in', options, async (t) => {
  const { code, output } = await bootstrap('Admin@example.com', password);
  assert.equal(code, 0, output);
  const [admin, ...others] = await db.accounts();
  assert.equal(others.length, 0);
  assert.equal(admin.role, 'ADMIN');
  assert.match(admin.password_hash, /^\$argon2id\$/);
  const api = await startApi(t, db.url);
  const { status, body } = await api.login('admin@example.com');
  assert.deepEqual([status, body.account.role], [200, 'ADMIN']);
});

test('IDN-Q5: a second run changes nothing, with or without credentials', options, async () => {
  await bootstrap('admin@example.com', password);
  const original = await db.accounts();
  assert.equal((await bootstrap('other@example.com', 'another long password')).code, 0);
  assert.equal((await bootstrap()).code, 0);
  assert.deepEqual(await db.accounts(), original);
});

test('IDN-Q5: refuses an email that belongs to a customer', options, async () => {
  await addAccount(db, 'nam@example.com');
  const original = await db.accounts();
  const { code, output } = await bootstrap('NAM@example.com', password);
  assert.equal(code, 1);
  assert.match(output, /already belongs to a customer/);
  assert.deepEqual(await db.accounts(), original);
});

test('two simultaneous commands create one admin', options, async () => {
  const runs = await Promise.all([
    bootstrap('first@example.com', password),
    bootstrap('second@example.com', password),
  ]);
  assert.deepEqual(
    runs.map(({ code }) => code),
    [0, 0],
  );
  assert.equal((await db.accounts()).length, 1);
});

test('fails with a hint when input, tables or the database are missing', options, async () => {
  assert.match((await bootstrap(undefined, password)).output, /NT_ADMIN_EMAIL/);
  assert.match((await bootstrap('admin@example.com', 'short pass')).output, /NT_ADMIN_PASSWORD/);
  await db.query('ALTER TABLE accounts RENAME TO accounts_hidden');
  const withoutTable = await bootstrap('admin@example.com', password);
  await db.query('ALTER TABLE accounts_hidden RENAME TO accounts');
  const unreachable = 'postgres://user:hidden-secret@127.0.0.1:1/none';
  const withoutDatabase = await bootstrap('admin@example.com', password, unreachable);
  for (const { code, output } of [withoutTable, withoutDatabase]) {
    assert.equal(code, 1);
    assert.match(output, /migration:run/);
  }
  assert.deepEqual(await db.accounts(), []);
});
