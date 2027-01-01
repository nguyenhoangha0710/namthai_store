import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, useTestSchema } from '../database.mjs';
import { addAccount, refreshOf, startApi, UNAUTHENTICATED } from '../support.mjs';

const db = useTestSchema('identity_lifecycle');
const CUSTOMER = 'nam@example.com';
const ADMIN = 'admin@example.com';
const DAY_1 = '2027-01-01T09:00:00Z';

async function setup(t, { email = CUSTOMER, role } = {}) {
  await addAccount(db, email, role);
  const api = await startApi(t, db.url);
  api.setTime(DAY_1);
  return api;
}

const statuses = async (...calls) => (await Promise.all(calls)).map(({ status }) => status);
const setActivity = (time) => db.query('UPDATE sessions SET last_activity_at = $1', [time]);

test('GET /me returns only the account, and only for a Bearer token', options, async (t) => {
  const api = await setup(t);
  const { access, refresh, response } = await api.open(CUSTOMER);
  const me = await api.me(access);
  assert.deepEqual([me.status, me.body], [200, response.body.account]);
  assert.equal(me.headers.get('cache-control'), 'no-store');

  const withCookie = await api.me(undefined, { cookie: refresh });
  assert.deepEqual([withCookie.status, withCookie.body], [401, UNAUTHENTICATED]);
  assert.equal(withCookie.headers.get('www-authenticate'), 'Bearer realm="nt-store"');
  const basic = await api.me(undefined, { headers: { authorization: `Basic ${access}` } });
  assert.equal(basic.status, 401);
});

test('GET /me reads the current role from the database', options, async (t) => {
  const api = await setup(t, { email: ADMIN, role: 'ADMIN' });
  const { access } = await api.open(ADMIN);
  assert.equal((await api.me(access)).body.role, 'ADMIN');
});

test('a refresh keeps the session and its deadline', options, async (t) => {
  const api = await setup(t);
  const { refresh } = await api.open(CUSTOMER);
  const [before] = await db.sessions();
  api.setTime('2027-01-01T09:10:00Z');
  const { status, body, headers } = await api.refresh(refresh);
  assert.equal(status, 200);
  assert.equal(body.accessExpiresAt, '2027-01-01T09:20:00.000Z');
  assert.equal(body.sessionExpiresAt, '2027-01-08T09:00:00.000Z');
  assert.match(headers.get('set-cookie'), /; Max-Age=604200$/);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.deepEqual(await db.sessions(), [before]);
  assert.equal((await api.me(body.accessToken)).status, 200);
});

test('AT-74: a customer session ends exactly after 168 hours', options, async (t) => {
  const api = await setup(t);
  const { refresh } = await api.open(CUSTOMER);
  api.setTime('2027-01-08T08:59:59.999Z');
  const last = await api.refresh(refresh);
  assert.equal(last.status, 200);
  assert.equal(last.body.sessionExpiresAt, '2027-01-08T09:00:00.000Z');
  api.setTime('2027-01-08T09:00:00Z');
  const ended = [api.refresh(refreshOf(last)), api.me(last.body.accessToken)];
  assert.deepEqual(await statuses(...ended), [401, 401]);
});

test('AT-75: refresh and /me do not postpone the admin idle limit', options, async (t) => {
  const api = await setup(t, { email: ADMIN, role: 'ADMIN' });
  const { refresh } = await api.open(ADMIN);
  await setActivity('2027-01-01T09:20:00Z');
  api.setTime('2027-01-01T09:40:00Z');
  const second = await api.refresh(refresh);
  assert.equal((await api.me(second.body.accessToken)).status, 200);

  api.setTime('2027-01-01T09:49:59Z');
  const third = await api.refresh(refreshOf(second));
  assert.equal(third.status, 200);
  const [{ last_activity_at: activity }] = await db.sessions();
  assert.equal(activity.toISOString(), '2027-01-01T09:20:00.000Z');

  api.setTime('2027-01-01T09:50:00Z');
  const ended = [api.refresh(refreshOf(third)), api.me(third.body.accessToken)];
  assert.deepEqual(await statuses(...ended), [401, 401]);
});

test('AT-76: an active admin is still signed out after 8 hours', options, async (t) => {
  const api = await setup(t, { email: ADMIN, role: 'ADMIN' });
  const { refresh } = await api.open(ADMIN);
  await setActivity('2027-01-01T16:55:00Z');
  api.setTime('2027-01-01T16:59:00Z');
  const last = await api.refresh(refresh);
  assert.equal(last.body.accessExpiresAt, '2027-01-01T17:00:00.000Z');
  api.setTime('2027-01-01T17:00:00Z');
  const ended = [api.refresh(refreshOf(last)), api.me(last.body.accessToken)];
  assert.deepEqual(await statuses(...ended), [401, 401]);
});

test('AT-77: reusing R1 ends its session and leaves the other one', options, async (t) => {
  const api = await setup(t);
  const first = await api.open(CUSTOMER);
  const other = await api.open(CUSTOMER);
  const second = await api.refresh(first.refresh);
  const replay = await api.refresh(first.refresh);
  assert.deepEqual([replay.status, replay.body], [401, UNAUTHENTICATED]);
  assert.equal(replay.headers.get('set-cookie'), null);
  const ended = [
    api.refresh(refreshOf(second)),
    api.me(first.access),
    api.me(second.body.accessToken),
  ];
  assert.deepEqual(await statuses(...ended), [401, 401, 401]);
  assert.deepEqual(await statuses(api.me(other.access), api.refresh(other.refresh)), [200, 200]);
});

test('two simultaneous refreshes give one success and end the session', options, async (t) => {
  const api = await setup(t);
  const { refresh } = await api.open(CUSTOMER);
  const results = await statuses(api.refresh(refresh), api.refresh(refresh));
  assert.deepEqual(results.sort(), [200, 401]);
  const [session] = await db.sessions();
  assert.notEqual(session.revoked_at, null);
});

test('a failed rotation does not use up the token', options, async (t) => {
  const api = await setup(t);
  const { refresh } = await api.open(CUSTOMER);
  const original = await db.tokens();
  await db.query(
    'ALTER TABLE refresh_tokens ADD CONSTRAINT broken CHECK (session_id < 0) NOT VALID',
  );
  const failed = await api.refresh(refresh);
  await db.query('ALTER TABLE refresh_tokens DROP CONSTRAINT broken');
  assert.equal(failed.status, 503);
  assert.deepEqual(await db.tokens(), original);
  assert.equal((await api.refresh(refresh)).status, 200);
});

test(
  'AT-26, AT-73: logout ends one device at once, even with an expired JWT',
  options,
  async (t) => {
    const api = await setup(t);
    const phone = await api.open(CUSTOMER);
    api.setTime('2027-01-01T09:05:00Z');
    const computer = await api.open(CUSTOMER);
    const laptop = await api.open(CUSTOMER);

    const { status, body, headers } = await api.logout(phone.refresh);
    assert.deepEqual([status, body], [204, '']);
    assert.equal(headers.get('cache-control'), 'no-store');
    assert.equal(
      headers.get('set-cookie'),
      '__Host-nt_refresh=; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    );
    const ended = [api.me(phone.access), api.refresh(phone.refresh), api.logout(phone.refresh)];
    assert.deepEqual(await statuses(...ended), [401, 401, 401]);
    assert.equal((await api.me(computer.access)).status, 200);

    api.setTime('2027-01-01T10:00:00Z');
    assert.equal((await api.me(laptop.access)).status, 401);
    assert.equal((await api.logout(laptop.refresh)).status, 204);
  },
);

test('AT-77: no credential survives a refresh that races with logout', options, async (t) => {
  const api = await setup(t);
  for (const logoutFirst of [true, false]) {
    const { access, refresh } = await api.open(CUSTOMER);
    const calls = [() => api.logout(refresh), () => api.refresh(refresh)];
    if (!logoutFirst) calls.reverse();
    const results = await Promise.all(calls.map((call) => call()));
    const tokens = results.map(refreshOf).filter(Boolean);
    const jwts = [access, ...results.map(({ body }) => body.accessToken).filter(Boolean)];
    for (const jwt of jwts) assert.equal((await api.me(jwt)).status, 401);
    for (const token of tokens) assert.equal((await api.refresh(token)).status, 401);
  }
});

test('IDN-Q13: logging out with an already rotated token ends the session', options, async (t) => {
  const api = await setup(t);
  const { refresh } = await api.open(CUSTOMER);
  const second = await api.refresh(refresh);
  assert.equal((await api.logout(refresh)).status, 401);
  assert.equal((await api.me(second.body.accessToken)).status, 401);
});

test('unknown tokens and untrusted requests end no session', options, async (t) => {
  const api = await setup(t);
  const { access, refresh } = await api.open(CUSTOMER);
  const untrusted = { headers: { origin: 'https://evil.example' } };
  const refused = [
    api.refresh('x'.repeat(43)),
    api.logout('x'.repeat(43)),
    api.refresh(undefined),
    api.logout(undefined),
    api.refresh(refresh, untrusted),
    api.logout(refresh, untrusted),
  ];
  assert.deepEqual(await statuses(...refused), [401, 401, 401, 401, 403, 403]);
  assert.equal((await api.me(access)).status, 200);
});

test('a lost database answers 503 and does not clear the cookie', options, async (t) => {
  const api = await setup(t);
  const { access, refresh } = await api.open(CUSTOMER);
  await db.query('ALTER TABLE sessions RENAME TO sessions_hidden');
  const results = [await api.logout(refresh), await api.refresh(refresh), await api.me(access)];
  await db.query('ALTER TABLE sessions_hidden RENAME TO sessions');
  for (const { status, body, headers } of results) {
    assert.deepEqual([status, body], [503, { code: 'TEMPORARILY_UNAVAILABLE' }]);
    assert.equal(headers.get('set-cookie'), null);
  }
  assert.equal((await api.me(access)).status, 200);
});
