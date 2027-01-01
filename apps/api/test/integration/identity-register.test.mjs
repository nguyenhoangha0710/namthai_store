import assert from 'node:assert/strict';
import process from 'node:process';
import { after, before, beforeEach, test } from 'node:test';
import { URL } from 'node:url';
import pg from 'pg';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../../dist/database/options.js';
import { startApi } from '../support.mjs';

const baseUrl = process.env.NT_TEST_DATABASE_URL;
const options = { skip: baseUrl ? false : 'NT_TEST_DATABASE_URL is not set' };
const schema = `identity_register_${process.pid}`;
const password = 'correct horse battery';
const EMAIL_IN_USE = { status: 409, body: { code: 'EMAIL_IN_USE' } };
let admin;
let source;
let url;

// Everything runs in a throwaway schema, so existing tables are never touched.
if (baseUrl) {
  before(async () => {
    admin = new pg.Client(baseUrl);
    await admin.connect();
    await admin.query(`CREATE SCHEMA ${schema}`);
    await admin.query(`SET search_path TO ${schema}`);
    const scoped = new URL(baseUrl);
    scoped.searchParams.set('options', `-c search_path=${schema}`);
    url = scoped.href;
    source = await new DataSource(databaseOptions(url)).initialize();
    await source.runMigrations();
  });
  beforeEach(() => admin.query('TRUNCATE accounts'));
  after(async () => {
    await source?.destroy();
    await admin?.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await admin?.end();
  });
}

const rows = async () => (await admin.query('SELECT * FROM accounts ORDER BY id')).rows;

test('AT-04: stores a customer and returns only id, email and role', options, async (t) => {
  const api = await startApi(t, url);
  const result = await api.register({ email: ' Nam@Example.com ', password });
  const [row, ...others] = await rows();
  assert.equal(others.length, 0);
  assert.deepEqual(result, {
    status: 201,
    body: { accountId: Number(row.id), email: 'Nam@Example.com', role: 'CUSTOMER' },
  });
  assert.equal(typeof result.body.accountId, 'number');
  assert.equal(row.email_key, 'nam@example.com');
  assert.match(row.password_hash, /^\$argon2id\$/);
});

test(
  'AT-58: an email owned by a customer or admin is refused and left unchanged',
  options,
  async (t) => {
    await admin.query(`INSERT INTO accounts (email, email_key, password_hash, role) VALUES
    ('Khach@example.com', 'khach@example.com', 'old-1', 'CUSTOMER'),
    ('Admin@example.com', 'admin@example.com', 'old-2', 'ADMIN')`);
    const original = await rows();
    const api = await startApi(t, url);
    for (const email of ['Khach@example.com', ' KHACH@EXAMPLE.COM ', 'admin@example.com']) {
      assert.deepEqual(await api.register({ email, password }), EMAIL_IN_USE);
    }
    assert.deepEqual(await rows(), original);
  },
);

test('two simultaneous registrations of one email create one account', options, async (t) => {
  const api = await startApi(t, url);
  const results = await Promise.all([
    api.register({ email: 'nam@example.com', password }),
    api.register({ email: 'NAM@example.com', password }),
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
  assert.equal((await rows()).length, 1);
});

test(
  'a storage failure other than a duplicate email answers 503 without details',
  options,
  async (t) => {
    await admin.query('ALTER TABLE accounts RENAME TO accounts_hidden');
    t.after(() => admin.query('ALTER TABLE accounts_hidden RENAME TO accounts'));
    const api = await startApi(t, url);
    const result = await api.register({ email: 'nam@example.com', password });
    assert.deepEqual(result, { status: 503, body: { code: 'TEMPORARILY_UNAVAILABLE' } });
  },
);

test('the database itself refuses an unknown role', options, async () => {
  const insert = `INSERT INTO accounts (email, email_key, password_hash, role)
    VALUES ('a@example.com', 'a@example.com', 'x', 'STAFF')`;
  await assert.rejects(admin.query(insert), { constraint: 'accounts_role_check' });
});

test('the migration can be reverted and applied again', options, async () => {
  await source.undoLastMigration();
  assert.equal((await admin.query(`SELECT to_regclass('accounts') AS t`)).rows[0].t, null);
  await source.runMigrations();
  assert.deepEqual(await rows(), []);
});
