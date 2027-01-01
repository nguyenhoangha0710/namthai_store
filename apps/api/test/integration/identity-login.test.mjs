import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { addAccount, refreshOf, startApi, UNAUTHENTICATED } from '../support.mjs';

const db = useTestSchema('identity_login');
const wrongPassword = (email) => ({ body: { email, password: 'wrong' } });

test('AT-04: a registered customer signs in after one wrong password', options, async (t) => {
  const api = await startApi(t, db.url);
  api.setTime('2027-01-01T09:00:00Z');
  const { body: account } = await api.register({
    email: ' Nam@Example.com ',
    password: 'correct horse battery',
  });

  const refused = await api.login('', wrongPassword('nam@example.com'));
  assert.deepEqual([refused.status, refused.body], [401, UNAUTHENTICATED]);
  assert.equal(refused.headers.get('www-authenticate'), 'Session realm="nt-store"');
  assert.equal(refused.headers.get('cache-control'), 'no-store');
  assert.equal(refused.headers.get('set-cookie'), null);
  assert.deepEqual(await db.sessions(), []);

  const { status, body, headers } = await api.login('NAM@example.com');
  const { accessToken, ...rest } = body;
  assert.equal(status, 200);
  assert.match(accessToken, /^[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.deepEqual(rest, {
    account,
    tokenType: 'Bearer',
    accessExpiresAt: '2027-01-01T09:10:00.000Z',
    sessionExpiresAt: '2027-01-08T09:00:00.000Z',
  });
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.match(
    headers.get('set-cookie'),
    /^__Host-nt_refresh=[\w-]{43}; Secure; HttpOnly; SameSite=Lax; Path=\/; Max-Age=604800$/,
  );
});

test('an admin cookie lasts 8 hours and only hashes are stored', options, async (t) => {
  await addAccount(db, 'admin@example.com', 'ADMIN');
  const api = await startApi(t, db.url);
  const response = await api.login('admin@example.com');
  assert.match(response.headers.get('set-cookie'), /; Max-Age=28800$/);
  const [token] = await db.tokens();
  assert.equal(token.token_hash.length, 32);
  assert.ok(!token.token_hash.toString('latin1').includes(refreshOf(response)));
});

test('an unknown email answers exactly like a wrong password', options, async (t) => {
  await addAccount(db, 'nam@example.com');
  const api = await startApi(t, db.url);
  const answers = [];
  for (const email of ['nam@example.com', 'nobody@example.com']) {
    const { status, body, headers } = await api.login('', wrongPassword(email));
    const { date, ...others } = Object.fromEntries(headers);
    assert.ok(date);
    answers.push({ status, body, others });
  }
  assert.deepEqual(answers[0], answers[1]);
});

test('AT-73: each sign-in without a cookie opens its own session', options, async (t) => {
  await addAccount(db, 'nam@example.com');
  const api = await startApi(t, db.url);
  const devices = [await api.open('nam@example.com'), await api.open('nam@example.com')];
  for (const { access } of devices) assert.equal((await api.me(access)).status, 200);
  assert.equal(new Set((await db.sessions()).map(({ sid }) => sid)).size, 2);
});

test(
  'IDN-Q11: only a successful sign-in replaces the session of the browser',
  options,
  async (t) => {
    await addAccount(db, 'a@example.com');
    await addAccount(db, 'b@example.com');
    const api = await startApi(t, db.url);
    const a = await api.open('a@example.com');
    const other = await api.open('a@example.com');

    await api.login('', { ...wrongPassword('b@example.com'), cookie: a.refresh });
    assert.equal((await api.me(a.access)).status, 200);

    const b = await api.login('b@example.com', { cookie: a.refresh });
    assert.equal(b.status, 200);
    assert.equal((await api.me(a.access)).status, 401);
    assert.equal((await api.me(other.access)).status, 200);
    assert.equal((await api.me(b.body.accessToken)).body.email, 'b@example.com');
  },
);

test('a failed write keeps the old session and answers 503', options, async (t) => {
  await addAccount(db, 'nam@example.com');
  const api = await startApi(t, db.url);
  const old = await api.open('nam@example.com');
  await db.query('ALTER TABLE refresh_tokens ADD CONSTRAINT broken CHECK (false) NOT VALID');
  t.after(() => db.query('ALTER TABLE refresh_tokens DROP CONSTRAINT IF EXISTS broken'));
  const { status, body, headers } = await api.login('nam@example.com', { cookie: old.refresh });
  assert.deepEqual([status, body], [503, { code: 'TEMPORARILY_UNAVAILABLE' }]);
  assert.equal(headers.get('set-cookie'), null);
  assert.equal((await db.sessions()).length, 1);
  assert.equal((await api.me(old.access)).status, 200);
});

test('IDN-Q6: the right password is refused after five wrong ones', options, async (t) => {
  await addAccount(db, 'nam@example.com');
  const api = await startApi(t, db.url);
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await api.login('', wrongPassword(' NAM@example.com'))).status, 401);
  }
  const { status, body } = await api.login('nam@example.com');
  assert.deepEqual([status, body], [429, { code: 'RATE_LIMITED' }]);
});
