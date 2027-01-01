import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { password, startApi } from '../support.mjs';

const EMAIL_IN_USE = { status: 409, body: { code: 'EMAIL_IN_USE' } };
const db = useTestSchema('identity_register');

test('AT-04: stores a customer and returns only id, email and role', options, async (t) => {
  const api = await startApi(t, db.url);
  const result = await api.register({ email: ' Nam@Example.com ', password });
  const [row, ...others] = await db.accounts();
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
    await db.query(`INSERT INTO accounts (email, email_key, password_hash, role) VALUES
    ('Khach@example.com', 'khach@example.com', 'old-1', 'CUSTOMER'),
    ('Admin@example.com', 'admin@example.com', 'old-2', 'ADMIN')`);
    const original = await db.accounts();
    const api = await startApi(t, db.url);
    for (const email of ['Khach@example.com', ' KHACH@EXAMPLE.COM ', 'admin@example.com']) {
      assert.deepEqual(await api.register({ email, password }), EMAIL_IN_USE);
    }
    assert.deepEqual(await db.accounts(), original);
  },
);

test('two simultaneous registrations of one email create one account', options, async (t) => {
  const api = await startApi(t, db.url);
  const results = await Promise.all([
    api.register({ email: 'nam@example.com', password }),
    api.register({ email: 'NAM@example.com', password }),
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
  assert.equal((await db.accounts()).length, 1);
});

test(
  'a storage failure other than a duplicate email answers 503 without details',
  options,
  async (t) => {
    await db.query('ALTER TABLE accounts RENAME TO accounts_hidden');
    t.after(() => db.query('ALTER TABLE accounts_hidden RENAME TO accounts'));
    const api = await startApi(t, db.url);
    const result = await api.register({ email: 'nam@example.com', password });
    assert.deepEqual(result, { status: 503, body: { code: 'TEMPORARILY_UNAVAILABLE' } });
  },
);

test('the database itself refuses an unknown role', options, async () => {
  const insert = `INSERT INTO accounts (email, email_key, password_hash, role)
    VALUES ('a@example.com', 'a@example.com', 'x', 'STAFF')`;
  await assert.rejects(db.query(insert), { constraint: 'accounts_role_check' });
});

test('every migration can be reverted and applied again', options, async () => {
  const tables = async () => {
    const rows = await db.query(
      `SELECT table_name AS name FROM information_schema.tables
       WHERE table_schema = current_schema() AND table_name <> 'migrations'`,
    );
    return rows.map(({ name }) => name).sort();
  };
  const all = await tables();
  while ((await tables()).length > 0) await db.source.undoLastMigration();
  assert.deepEqual(await tables(), []);
  await db.source.runMigrations();
  assert.deepEqual(await tables(), all);
  assert.deepEqual(await db.accounts(), []);
});
